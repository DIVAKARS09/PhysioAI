const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidEmail = (email) => typeof email === 'string' && EMAIL_RE.test(email.trim()) && email.length <= 190;

const validatePasswordStrength = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
};

const sanitizeString = (value, maxLen = 500) =>
  typeof value === 'string' ? value.trim().slice(0, maxLen) : '';

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const offset = (page - 1) * limit;
  const search = sanitizeString(query.search || '', 120);
  return { page, limit, offset, search };
};

module.exports = { isValidEmail, validatePasswordStrength, sanitizeString, parsePagination };
