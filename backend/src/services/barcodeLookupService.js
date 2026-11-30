import Product from "../models/Product.js";
import { normalizeBarcode, isRetailBarcode } from "../utils/barcode.js";

const OPEN_FOOD_FACTS_URL = "https://world.openfoodfacts.org/api/v2/product";
const LOOKUP_TIMEOUT_MS = 4000;
const USER_AGENT = "StockWise/1.0 (inventory app)";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/** Maps a pack-size string such as "500 g" or "1 L" to one of our unit names. */
function guessUnit(quantityText) {
  if (typeof quantityText !== "string") return "";

  const match = quantityText.toLowerCase().match(/[a-z]+\s*$/);
  const token = match ? match[0].trim() : "";

  const units = {
    kg: "kg",
    g: "g",
    gm: "g",
    gram: "g",
    grams: "g",
    l: "liter",
    ltr: "liter",
    litre: "liter",
    liter: "liter",
    ml: "ml",
    pcs: "piece",
    pc: "piece",
    piece: "piece",
    pieces: "piece",
  };

  return units[token] || "";
}

/**
 * Looks the barcode up in Open Food Facts. Never throws: any network problem,
 * timeout or unexpected response simply means "no suggestion".
 */
async function lookupExternal(barcode) {
  if (!isRetailBarcode(barcode)) return null;

  const url = `${OPEN_FOOD_FACTS_URL}/${encodeURIComponent(barcode)}.json?fields=product_name,brands,quantity,generic_name`;

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const body = await response.json();
    if (body?.status !== 1 || !body.product) return null;

    const { product_name: productName, brands, quantity, generic_name } =
      body.product;

    const name = [brands?.split(",")[0]?.trim(), productName?.trim()]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (!name) return null;

    return {
      name,
      description: (generic_name || "").trim(),
      unit: guessUnit(quantity),
      packSize: (quantity || "").trim(),
    };
  } catch {
    return null;
  }
}

/**
 * Resolves a scanned barcode to one of:
 *  - { source: "catalog", product }        already in this business
 *  - { source: "external", suggestion }    found online, not yet in catalog
 *  - { source: "none" }                    unknown, user fills in everything
 */
async function lookupBarcode(rawBarcode, businessId) {
  const barcode = normalizeBarcode(rawBarcode);

  if (!barcode) {
    throw createError("Barcode is required");
  }

  // Match either the dedicated barcode field or a SKU that equals the code,
  // so products created before this feature can still be found by scanning.
  const product = await Product.findOne({
    businessId,
    $or: [{ barcode }, { sku: barcode.toUpperCase() }],
  }).populate("categoryId", "name");

  if (product) {
    return { barcode, source: "catalog", product };
  }

  const suggestion = await lookupExternal(barcode);

  if (suggestion) {
    return { barcode, source: "external", suggestion };
  }

  return { barcode, source: "none" };
}

export { lookupBarcode, guessUnit };
