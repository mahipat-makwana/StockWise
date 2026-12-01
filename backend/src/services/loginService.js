import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID, createHash } from "crypto";
import RefreshToken from "../models/RefreshToken.js";

async function loginUser(email, password) {
  const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });
  const unauthorized = (message) => Object.assign(new Error(message), { statusCode: 401 });
  if (typeof email !== "string" || email.trim() === "") {
    throw badRequest("Email is required");
  }
  if (typeof password !== "string" || password === "") {
    throw badRequest("Password is required");
  }

  const userEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: userEmail })
    .select("+password")
    .populate("businessId", "name");
  if (!user || user.isActive === false) {
    throw unauthorized("Invalid email or password");
  }
  const credentials = await bcrypt.compare(password, user.password);
  if (!credentials) {
    throw unauthorized("Invalid email or password");
  }

  if (!user.businessId?._id || !user.businessId.name) {
    throw unauthorized("Business account is unavailable");
  }

  // Generate unique session ID
  const sessionId = randomUUID();

  // Access token payload
  const accessPayload = {
    userId: user._id,
    businessId: user.businessId._id,
    role: user.role,
    tokenVersion: user.tokenVersion || 0,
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
      businessId: user.businessId._id,
      name: user.name,
      email: user.email,
      role: user.role,
      warehouseId: user.warehouseId || null,
      businessName: user.businessId.name,
    },
  };
}

export default loginUser;
