import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID, createHash } from "crypto";
import RefreshToken from "../models/RefreshToken.js";

async function loginUser(email, password) {
  if (typeof email !== "string" || email.trim() === "") {
    throw new Error("Invalid email");
  }
  if (typeof password !== "string" || password === "") {
    throw new Error("Invalid password");
  }

  const userEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: userEmail }).select("+password");
  if (!user) {
    throw new Error("Invalid email or password");
  }
  const credentials = await bcrypt.compare(password, user.password);
  if (!credentials) {
    throw new Error("Invalid email or password");
  }

  // Generate unique session ID
  const sessionId = randomUUID();

  // Access token payload
  const accessPayload = {
    userId: user._id,
    businessId: user.businessId,
    role: user.role,
  };

  // Refresh token payload
  const refreshPayload = {
    userId: user._id,
    sessionId: sessionId,
  };

  // Generate access token
  const accessToken = jwt.sign(accessPayload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
  });

  // Generate refresh token
  const refreshToken = jwt.sign(
    refreshPayload,
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN },
  );

  const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
  const durationInMilliseconds = 7 * 24 * 60 * 60 * 1000;
  const refreshExpiresAt = new Date(Date.now() + durationInMilliseconds);

  await RefreshToken.create({
    userId: user._id,
    sessionId: sessionId,
    tokenHash: tokenHash,
    expiresAt: refreshExpiresAt,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      userId: user._id,
      businessId: user.businessId,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export default loginUser;
