/**
 * Throws if the env variable is unset.
 */
export const requireEnv = (name: string) => {
  // @ts-ignore
  const value = process.env[name];

  if (value === undefined) {
    throw new Error(`Missing environment variable \`${name}\``);
  }

  return value;
};

/**
 * Optional env variable.
 */
export const optionalEnv = (name: string): string | null => {
  // @ts-ignore
  const value = process.env[name];

  return value === undefined || value === "" ? null : value;
};

/**
 * Reads CONVEX_ENV; defaults to development.
 */
export const getEnvironment = () => {
  // @ts-ignore
  return (process.env.CONVEX_ENV as string | undefined) || "development";
};

export const isDevelopment = () => getEnvironment() === "development";
export const isProduction = () => getEnvironment() === "production";
