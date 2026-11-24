import test from "node:test";
import assert from "node:assert/strict";
import { getClientOrigins, validateServerEnvironment } from "../../src/config/serverConfig.js";

const validProductionEnv = {
  NODE_ENV: "production",
  MONGODB_URI: "mongodb+srv://example.invalid/stockwise",
  JWT_ACCESS_SECRET: "a".repeat(40),
  JWT_REFRESH_SECRET: "b".repeat(40),
  JWT_ACCESS_EXPIRES_IN: "15m",
  JWT_REFRESH_EXPIRES_IN: "7d",
  CLIENT_URL: "https://app.example.com",
};

test("getClientOrigins parses comma-separated exact origins", () => {
  assert.deepEqual(
    getClientOrigins({
      NODE_ENV: "production",
      CLIENT_URL: "https://app.example.com, https://admin.example.com",
    }),
    ["https://app.example.com", "https://admin.example.com"],
  );
});

test("getClientOrigins defaults to local Vite origins in development", () => {
  assert.deepEqual(getClientOrigins({ NODE_ENV: "development" }), [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);
});

test("production config accepts distinct strong secrets and HTTPS origins", () => {
  assert.doesNotThrow(() => validateServerEnvironment(validProductionEnv));
});

test("production config rejects missing required values", () => {
  assert.throws(
    () => validateServerEnvironment({ NODE_ENV: "production" }),
    /Missing production environment variables/,
  );
});

test("production config rejects short or reused JWT secrets", () => {
  assert.throws(
    () => validateServerEnvironment({
      ...validProductionEnv,
      JWT_ACCESS_SECRET: "too-short",
    }),
    /JWT_ACCESS_SECRET must be at least 32 bytes/,
  );
  assert.throws(
    () => validateServerEnvironment({
      ...validProductionEnv,
      JWT_REFRESH_SECRET: validProductionEnv.JWT_ACCESS_SECRET,
    }),
    /must be different/,
  );
});

test("production config rejects non-HTTPS and non-origin client URLs", () => {
  assert.throws(
    () => validateServerEnvironment({
      ...validProductionEnv,
      CLIENT_URL: "http://app.example.com",
    }),
    /must use HTTPS/,
  );
  assert.throws(
    () => getClientOrigins({
      NODE_ENV: "production",
      CLIENT_URL: "https://app.example.com/dashboard",
    }),
    /exact origins/,
  );
});
