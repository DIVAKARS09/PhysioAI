const logger = require('../config/logger');
const { sendError } = require('../utils/response');

function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  const status = err.statusCode || 500;
  if (status >= 500) {
    logger.error('Unhandled server error', {
      method: req.method,
      path: req.originalUrl,
      message: err.message,
    });
  }
  const message = status >= 500 ? 'Internal server error.' : err.message;
  return sendError(res, message, status, err.details);
}

module.exports = { notFoundHandler, errorHandler };
