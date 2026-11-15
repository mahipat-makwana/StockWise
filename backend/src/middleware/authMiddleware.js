import jwt from "jsonwebtoken";

function protect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== "string") {
    return res.status(401).json({
      success: false,
      message: "Authorization header missing",
    });
  }
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return res.status(401).json({
      success: false,
      message: "Invalid authorization header",
    });
  }

  const token = parts[1];

  try {
    if (!process.env.JWT_ACCESS_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error",
      });
    }
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    if (
      !decoded.userId ||
      !decoded.businessId ||
      !decoded.role ||
      !["owner", "staff"].includes(decoded.role)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload",
      });
    }
    req.user = {
      userId: decoded.userId,
      businessId: decoded.businessId,
      role: decoded.role,
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
      });
    }
    return next();
  };
}

export { protect, authorizeRoles };
