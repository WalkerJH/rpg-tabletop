const DEFAULT_MAX_DEPTH = 10;

/**
 * Compares two values for deep equality, recursing into arrays and plain objects.
 * Throws when nesting exceeds `maxDepth` to avoid runaway recursion on cyclic or deeply nested data.
 */
export const deepEqual = (
  a: unknown,
  b: unknown,
  maxDepth = DEFAULT_MAX_DEPTH,
): boolean => {
  return compare(a, b, 0, maxDepth);
};

const compare = (
  a: unknown,
  b: unknown,
  depth: number,
  maxDepth: number,
): boolean => {
  if (depth > maxDepth) {
    throw new Error(`deepEqual exceeded max recursion depth of ${maxDepth}`);
  }

  if (Object.is(a, b)) {
    return true;
  }

  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null
  ) {
    return false;
  }

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    return a.every((item, index) =>
      compare(item, b[index], depth + 1, maxDepth),
    );
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  return keysA.every(
    (key) =>
      Object.hasOwn(b, key) &&
      compare(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
        depth + 1,
        maxDepth,
      ),
  );
};
