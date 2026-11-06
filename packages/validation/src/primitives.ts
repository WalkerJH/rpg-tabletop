/**
 * Runtime coercion helpers for untrusted data (e.g. values received over the
 * network). Every helper accepts `unknown` and returns a guaranteed-valid
 * value, falling back to a safe default instead of throwing.
 */

/** Coerce untrusted numeric input into a finite number, or the fallback. */
export const sanitizeFiniteNumber = (
  value: unknown,
  fallback: number,
): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/**
 * Coerce untrusted numeric input into an integer clamped to the inclusive
 * range [min, max]. Non-numeric values fall back to `min`.
 */
export const sanitizeClampedInteger = (
  value: unknown,
  min: number,
  max: number,
): number => {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed)) return min;
  return Math.min(max, Math.max(min, parsed));
};

/** Return the value when it is a non-empty string; null otherwise. */
export const asNonEmptyString = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

/** Return the value when it is one of `allowed`; the fallback otherwise. */
export const sanitizeEnum = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T => (allowed.includes(value as T) ? (value as T) : fallback);
