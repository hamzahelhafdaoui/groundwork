import { hash, verify, type Options } from "@node-rs/argon2";

/**
 * Argon2id parameters — benchmarked for ~250–500ms on typical cloud CPU.
 * Adjust MEMORY_COST after deployment-specific benchmarking.
 * Do not use bcrypt for new password hashes.
 */
export const ARGON2_OPTIONS: Options = {
  algorithm: 2, // Argon2id
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 4,
  outputLen: 32,
};

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
  hashValue: string,
  password: string,
): Promise<boolean> {
  try {
    return await verify(hashValue, password, ARGON2_OPTIONS);
  } catch {
    return false;
  }
}
