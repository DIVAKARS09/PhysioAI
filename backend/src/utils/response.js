const sendSuccess = (res, data, status = 200, meta = undefined) => {
  const body = { ok: true, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
};

const sendError = (res, message, status = 500, details = undefined) => {
  const body = { ok: false, error: message };
  if (details) body.details = details;
  return res.status(status).json(body);
};

class AppError extends Error {
  constructor(message, statusCode = 400, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = { sendSuccess, sendError, AppError };
