import jwt from "jsonwebtoken";
import { createHash } from "crypto";
import RefreshToken from "../models/RefreshToken.js";

async function logoutUser(refreshToken) {
  // Logging out without a cookie is already complete; keep logout idempotent.
  if (typeof refreshToken !== "string" || refreshToken.trim() === "") return;
  let verifyRefreshToken;
  try {
    verifyRefreshToken = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET,
    );
    if (!verifyRefreshToken.userId || !verifyRefreshToken.sessionId) {
      const error = new Error("Invalid refresh token or token expired");
      error.statusCode = 401;
      throw error;
    }
  } catch (error) {
    const authError = new Error("Invalid refresh token or token expired");
    authError.statusCode = 401;
    throw authError;
  }

  const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
  const storedSession = await RefreshToken.findOne({
    userId: verifyRefreshToken.userId,
    sessionId: verifyRefreshToken.sessionId,
    tokenHash: tokenHash,
  });
  if (storedSession && !storedSession.revokedAt) {
    storedSession.revokedAt = new Date();
    await storedSession.save();
  }
}

export default logoutUser;
