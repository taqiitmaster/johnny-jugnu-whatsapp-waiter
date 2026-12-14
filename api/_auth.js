// Shared by the API routes (files starting with "_" are not public routes on Vercel).
const crypto = require('crypto');

const DEFAULTS = { kitchen: 'kitchen123', manager: 'manager123', owner: 'owner123' };
const ROLES = Object.keys(DEFAULTS);
const ENV = { kitchen: 'KITCHEN_PASSWORD', manager: 'MANAGER_PASSWORD', owner: 'OWNER_PASSWORD' };

function passwordFor(role) {
  const v = process.env[ENV[role]];
  return v && v.trim() ? v.trim() : DEFAULTS[role];
}
// Changing a password signs everyone out, because the secret changes with it.
function secret() {
  return process.env.SESSION_SECRET || 'orda|' + ROLES.map(passwordFor).join('|') + '|' + (process.env.GROQ_API_KEY || '');
}
function sign(text) {
  return crypto.createHmac('sha256', secret()).update(text).digest('base64url');
}
function same(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
function makeToken(role, days) {
  const exp = String(Date.now() + days * 86400000);
  return role + '.' + exp + '.' + sign(role + '.' + exp);
}
// Returns the role ("kitchen", "manager", "owner") for a valid token, or null.
function roleOf(token) {
  const [role, exp, sig] = String(token || '').split('.');
  return ROLES.includes(role) && Number(exp) > Date.now() && sig && same(sig, sign(role + '.' + exp)) ? role : null;
}

module.exports = { ROLES, passwordFor, same, makeToken, roleOf };
