function notFoundHandler(_req, res) {
  return res.status(404).json({
    success: false,
    message: 'Requested API endpoint not found.',
  });
}

/**
 * Centralized error handler. Avoids leaking stack traces or internal secrets
 * to clients while returning clear HTTP status codes for expected errors.
 */
function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    Object.keys(err.errors).forEach((field) => {
      errors[field] = err.errors[field].message;
    });
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format.',
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A duplicate record already exists. Please try again.',
    });
  }

  if (err.message === 'Origin not allowed by CORS policy') {
    return res.status(403).json({
      success: false,
      message: 'Cross-origin request denied.',
    });
  }

  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    console.error('[API Error]', err.message);
  }

  const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
