import jwt from "jsonwebtoken";
import { createHash } from "crypto";
import RefreshToken from "../models/RefreshToken.js";
import User from "../models/User.js";

function authError(message) {
  const error = new Error(message);
  error.statusCode = 401;
  return error;
}

async function refreshAccessToken(refreshToken) {
  if (typeof refreshToken !== "string") {
    throw authError("Invalid refresh token");
  }
  if (refreshToken.trim() === "") {
    throw authError("Missing refresh token");
  }
  let verifyRefreshToken;
  try {
    verifyRefreshToken = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET,
    );
    if (!verifyRefreshToken.userId || !verifyRefreshToken.sessionId) {
      throw authError("Invalid refresh token or token expired");
    }
  } catch (error) {
    throw authError("Invalid refresh token or token expired");
  }
  const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
  const storedSession = await RefreshToken.findOne({
    userId: verifyRefreshToken.userId,
    sessionId: verifyRefreshToken.sessionId,
    tokenHash: tokenHash,
  });
  if (
    !storedSession ||
    storedSession.revokedAt ||
    storedSession.expiresAt <= new Date()
  ) {
    const error = new Error("Refresh token is invalid or revoked");
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(verifyRefreshToken.userId);
  if (!user || user.isActive === false) {
    throw authError("Refresh token user is no longer available");
  }

  const accessPayload = {
    userId: user._id,
    businessId: user.businessId,
    role: user.role,
    tokenVersion: user.tokenVersion || 0,
  };
  const accessToken = jwt.sign(accessPayload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
  });

  return accessToken;
}

export default refreshAccessToken;
