import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { normalizeBarcode, isRetailBarcode } from "../../src/utils/barcode.js";
import { guessUnit } from "../../src/services/barcodeLookupService.js";

describe("Barcode helpers", () => {
  it("trims a valid barcode", () => {
    assert.equal(normalizeBarcode("  8901234567890 "), "8901234567890");
  });

  it("treats empty or missing barcodes as unset", () => {
    assert.equal(normalizeBarcode(undefined), undefined);
    assert.equal(normalizeBarcode(null), undefined);
    assert.equal(normalizeBarcode("   "), undefined);
  });

  it("rejects non-string and badly shaped barcodes", () => {
    assert.throws(() => normalizeBarcode(12345678), { statusCode: 400 });
    assert.throws(() => normalizeBarcode("12"), { statusCode: 400 });
    assert.throws(() => normalizeBarcode("abc def"), { statusCode: 400 });
    assert.throws(() => normalizeBarcode("../../etc/passwd"), {
      statusCode: 400,
    });
  });

  it("recognises retail barcodes (8-14 digits) only", () => {
    assert.equal(isRetailBarcode("8901234567890"), true);
    assert.equal(isRetailBarcode("12345678"), true);
    assert.equal(isRetailBarcode("1234567"), false);
    assert.equal(isRetailBarcode("ABC-12345"), false);
  });
});

describe("guessUnit", () => {
  it("maps pack sizes to units", () => {
    assert.equal(guessUnit("500 g"), "g");
    assert.equal(guessUnit("1 kg"), "kg");
    assert.equal(guessUnit("1 L"), "liter");
    assert.equal(guessUnit("250ml"), "ml");
    assert.equal(guessUnit("6 pcs"), "piece");
  });

  it("returns an empty string when it cannot tell", () => {
    assert.equal(guessUnit(""), "");
    assert.equal(guessUnit(undefined), "");
    assert.equal(guessUnit("1 bundle"), "");
  });
});
