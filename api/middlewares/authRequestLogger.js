const AUTH_PATHS = new Set([
  '/register',
  '/login',
  '/google-login',
  '/logout',
  '/update-user',
]);

const authRequestLogger = (req, res, next) => {
  if (AUTH_PATHS.has(req.path)) {
    console.log(`[AUTH] ${req.method} ${req.path}`);
  }
  next();
};

module.exports = authRequestLogger;
