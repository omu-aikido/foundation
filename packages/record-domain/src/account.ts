import { Role } from "./role";
import { type } from "arktype";

export const AccountMetadata = type({
  role: Role.type,
  grade: "((string.numeric.parse |> -5 <= number.integer <= 5) | -5 <= number.integer <= 5) | null",
  getGradeAt: "/^\\d{4}-\\d{2}-\\d{2}$/ | null | ''",
  joinedAt:
    "((string.numeric.parse |> 2020 <= number.integer <= 9999) | 2020 <= number.integer <= 9999) | null",
  year: '/^(b[1-4]|m[1-2]|d[1-2])$/ | null | ""',
  birthday: "/^\\d{4}-\\d{2}-\\d{2}$/ | null | ''",
  "+": "delete",
});

export const AccountInfo = type({
  firstName: "(string | undefined)?",
  lastName: "(string | undefined)?",
  username: "(string | undefined)?",
  profileImage: "(unknown)?",
});

export type AccountMetadataType = typeof AccountMetadata.infer;
