const BARCODE_PATTERN = /^[A-Za-z0-9._-]{4,64}$/;
const RETAIL_BARCODE_PATTERN = /^\d{8,14}$/;

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Trims a barcode and validates its shape.
 * Returns undefined for empty input so callers can leave the field unset.
 */
function normalizeBarcode(value) {
  if (value === undefined || value === null) return undefined;

  if (typeof value !== "string") {
    throw createError("Barcode must be text");
  }

  const barcode = value.trim();
  if (!barcode) return undefined;

  if (!BARCODE_PATTERN.test(barcode)) {
    throw createError(
      "Barcode must be 4-64 characters using letters, numbers, dot, dash or underscore",
    );
  }

  return barcode;
}

/** EAN-8, UPC-A, EAN-13 and ITF-14 are all 8-14 digits; only these exist in public product databases. */
function isRetailBarcode(barcode) {
  return RETAIL_BARCODE_PATTERN.test(barcode);
}

export { normalizeBarcode, isRetailBarcode };
