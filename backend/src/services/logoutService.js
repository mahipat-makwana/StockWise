import jwt from "jsonwebtoken";
import { createHash } from "crypto";
import RefreshToken from "../models/RefreshToken.js";

async function logoutUser(refreshToken) {
  if (typeof refreshToken !== "string") {
    throw new Error("Invalid refresh token");
  }
  if (refreshToken.trim() === "") {
    throw new Error("Missing refresh token");
  }
  let verifyRefreshToken;
  try {
    verifyRefreshToken = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET,
    );
    if (!verifyRefreshToken.userId || !verifyRefreshToken.sessionId) {
      throw new Error("Invalid refresh token or token expired");
    }
  } catch (error) {
    throw new Error("Invalid refresh token or token expired");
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
