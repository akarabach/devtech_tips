import { createEnv } from "@t3-oss/env-core";
import { clientSchema, serverSchema } from "../env.schema";

const viteEnv = import.meta.env;

const runtimeEnv =
  typeof window === "undefined"
    ? {
        ...(globalThis.process?.env ?? {}),
        ...(viteEnv ?? {}),
      }
    : (viteEnv ?? {});

export { clientSchema, serverSchema };

export const env = createEnv({
  clientPrefix: "VITE_",
  client: clientSchema,
  server: serverSchema,
  emptyStringAsUndefined: true,
  runtimeEnv,
});
