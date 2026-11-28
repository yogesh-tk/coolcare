// Strips MongoDB query operator keys (starting with $ or containing .) recursively to prevent NoSQL injection
const sanitizeObject = (input) => {
  if (Array.isArray(input)) {
    return input.map(sanitizeObject);
  }
  if (input && typeof input === 'object' && !(input instanceof Date)) {
    const clean = {};
    for (const [key, value] of Object.entries(input)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      clean[key] = sanitizeObject(value);
    }
    return clean;
  }
  return input;
};

const mongoSanitizeMiddleware = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
};

const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val || '').trim());
const isValidMobile = (val) => /^[6-9]\d{9}$/.test(String(val || '').trim());

module.exports = {
  sanitizeObject,
  mongoSanitizeMiddleware,
  isValidEmail,
  isValidMobile
};
