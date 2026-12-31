const { verifyAccessToken } = require('../utils/tokens');
const { AppError } = require('../utils/response');

function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new AppError('Authentication required.', 401));
  }
  const token = header.slice(7).trim();
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: Number(payload.sub),
      role: payload.role,
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    return next(new AppError('Invalid or expired session token.', 401));
  }
}

module.exports = { authenticate };
