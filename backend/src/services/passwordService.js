import bcrypt from "bcrypt";
import RefreshToken from "../models/RefreshToken.js";
import User from "../models/User.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function changeOwnPassword(userId, businessId, currentPassword, newPassword) {
  if (typeof currentPassword !== "string" || !currentPassword) {
    throw createError("Current password is required");
  }
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    throw createError("New password must be at least 8 characters long");
  }
  if (Buffer.byteLength(newPassword, "utf8") > 72) {
    throw createError("New password cannot exceed 72 bytes");
  }

  const user = await User.findOne({ _id: userId, businessId }).select("+password");
  if (!user) {
    throw createError("User not found", 404);
  }

  const matches = await bcrypt.compare(currentPassword, user.password);
  if (!matches) {
    throw createError("Current password is incorrect", 401);
  }
  if (currentPassword === newPassword) {
    throw createError("New password must be different from the current password");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  // Revoke refresh sessions on every device; the caller must sign in again.
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  return { userId: user._id };
}

export { changeOwnPassword };
