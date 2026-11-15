function parseNonNegativeInteger(value, fieldName, defaultValue = 30) {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    const error = new Error(`${fieldName} must be a non-negative integer`);
    error.statusCode = 400;
    throw error;
  }

  const parsedValue = Number(value);
  if (!Number.isSafeInteger(parsedValue)) {
    const error = new Error(`${fieldName} must be a non-negative integer`);
    error.statusCode = 400;
    throw error;
  }

  return parsedValue;
}

export { parseNonNegativeInteger };
