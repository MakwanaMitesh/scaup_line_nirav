let app;
let initError = null;

try {
  app = require('../backend/src/app');
} catch (err) {
  initError = err;
}

module.exports = (req, res) => {
  if (initError) {
    console.error('Vercel function startup error:', initError);
    return res.status(500).json({
      success: false,
      stage: 'module_init',
      error: initError.message,
      code: initError.code || null
    });
  }
  return app(req, res);
};
