function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = error.status || 500;
  if (error.name === "ValidationError" || error.name === "CastError") status = 400;
  if (error.code === 11000) status = 409;
  if (error.name === "MulterError") status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  const message = status >= 500 ? "Internal server error" : error.message;

  if (status >= 500) {
    console.error(error);
  }

  return res.status(status).json({ message });
}

module.exports = errorHandler;