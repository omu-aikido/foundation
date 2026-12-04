import type { Plugin } from "vite";
import type { Release } from "virtual:release-notes";

const moduleId = "virtual:release-notes";
const resolvedModuleId = `\0${moduleId}`;
const releasesUrl = "https://api.github.com/repos/omu-aikido/foundation/releases";
const pageSize = 100;
const jstOffsetMs = 9 * 60 * 60 * 1000;

export interface GitHubRelease {
  tag_name: string;
  name: string | null;
  body: string | null;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
}

/** Serves published GitHub Releases as `virtual:release-notes`, newest first. */
export function releaseNotesPlugin(): Plugin {
  let isBuild = false;

  return {
    name: "release-notes",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    resolveId(id) {
      if (id === moduleId) return resolvedModuleId;
    },
    async load(id) {
      if (id !== resolvedModuleId) return;

      let releases: readonly Release[];
      try {
        releases = toReleaseNotes(await fetchGitHubReleases());
      } catch (error) {
        // 本番では空のノートを出さないよう失敗させる。開発ではオフラインでも起動できるようにする。
        if (isBuild) throw error;
        this.warn(`Release notes are empty: ${String(error)}`);
        releases = [];
      }
      return `export const releases = ${JSON.stringify(releases)};`;
    },
  };
}

export function toReleaseNotes(releases: readonly GitHubRelease[]): Release[] {
  return releases
    .filter(
      (release): release is GitHubRelease & { published_at: string } =>
        !release.draft && !release.prerelease && release.published_at !== null,
    )
    .sort((left, right) => right.published_at.localeCompare(left.published_at))
    .map((release) => ({
      date: toJstDate(release.published_at),
      title: release.name?.trim() || release.tag_name,
      changes: userFacingChanges(release.body ?? ""),
    }))
    .filter((release) => release.changes.length > 0);
}

/** List items before the first heading; the rest (e.g. generated PR lists) is for developers. */
function userFacingChanges(body: string): string[] {
  const changes: string[] = [];
  for (const line of body.split(/\r?\n/)) {
    if (line.startsWith("#")) break;
    const change = /^[-*]\s+(.+?)\s*$/.exec(line)?.[1];
    if (change !== undefined) changes.push(change);
  }
  return changes;
}

function toJstDate(timestamp: string): string {
  return new Date(Date.parse(timestamp) + jstOffsetMs).toISOString().slice(0, 10);
}

async function fetchGitHubReleases(): Promise<GitHubRelease[]> {
  const token = process.env.GITHUB_TOKEN;
  const releases: GitHubRelease[] = [];
  for (let page = 1; ; page++) {
    const response = await fetch(`${releasesUrl}?per_page=${pageSize}&page=${page}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "release-notes-build",
        // 共有 IP からの認証なしの取得は上限に当たりやすい。token があるとき（Actions）だけ使う。
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) {
      throw new Error(`GitHub Releases API returned ${response.status}: ${await response.text()}`);
    }
    const batch = (await response.json()) as GitHubRelease[];
    releases.push(...batch);
    if (batch.length < pageSize) return releases;
  }
}
