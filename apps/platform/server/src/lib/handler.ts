import { createFactory } from "hono/factory";
import type { StandardSchema } from "hono/handler";

export const { defineHandler } = createFactory<{ Bindings: Env }>();

/**
 * arktype types are callable, so `defineHandler` would infer them as validation functions
 * and type the validated value as `Out | ArkErrors`. Viewing them only as a Standard Schema
 * types it as `Out`.
 */
export const schema = <In, Out>(type: StandardSchema<In, Out>): StandardSchema<In, Out> => type;
