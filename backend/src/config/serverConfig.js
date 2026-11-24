const DEVELOPMENT_CLIENT_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

function getClientOrigins(env = process.env) {
  const configuredOrigins = (env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const origins = configuredOrigins.length
    ? configuredOrigins
    : env.NODE_ENV === "production"
      ? []
      : DEVELOPMENT_CLIENT_ORIGINS;

  for (const origin of origins) {
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error("CLIENT_URL must contain comma-separated origin URLs");
    }

    if (parsedOrigin.origin !== origin || parsedOrigin.username || parsedOrigin.password) {
      throw new Error("CLIENT_URL entries must be exact origins without paths or credentials");
    }
  }

  return origins;
}

function validateServerEnvironment(env = process.env) {
  if (env.NODE_ENV !== "production") return;

  const required = [
    "MONGODB_URI",
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
    "JWT_ACCESS_EXPIRES_IN",
    "JWT_REFRESH_EXPIRES_IN",
    "CLIENT_URL",
  ];
  const missing = required.filter((key) => !env[key]?.trim());

  if (missing.length) {
    throw new Error(`Missing production environment variables: ${missing.join(", ")}`);
  }

  if (!/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI)) {
    throw new Error("MONGODB_URI must be a MongoDB connection URI");
  }

  for (const secretName of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"]) {
    if (Buffer.byteLength(env[secretName], "utf8") < 32) {
      throw new Error(`${secretName} must be at least 32 bytes in production`);
    }
  }

  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
  }

  const clientOrigins = getClientOrigins(env);
  if (clientOrigins.length === 0) {
    throw new Error("CLIENT_URL must include at least one production frontend origin");
  }
  if (clientOrigins.some((origin) => new URL(origin).protocol !== "https:")) {
    throw new Error("Production CLIENT_URL origins must use HTTPS");
  }
}

export { getClientOrigins, validateServerEnvironment };
