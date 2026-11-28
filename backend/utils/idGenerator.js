const crypto = require('crypto');

const generateCode = (prefix) => {
  const year = new Date().getFullYear();
  const rand = crypto.randomInt(10000, 99999);
  const timePart = Date.now().toString(36).toUpperCase().slice(-4);
  return `${prefix}-${year}-${timePart}${rand}`;
};

module.exports = { generateCode };
