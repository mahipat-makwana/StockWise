function errorHandler(error, req, res, next) {
  console.error(error);

  // Handle MongoDB duplicate key error
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];

    return res.status(409).json({
      success: false,
      message: field
        ? `${field} already exists`
        : "A record with this value already exists",
    });
  }

  // Handle other errors
  const statusCode = error.statusCode || error.status || 500;

  return res.status(statusCode).json({
    success: false,
    message: error.message || "Internal server error",
  });
}

export default errorHandler;
