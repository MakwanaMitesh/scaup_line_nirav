// Request validation middleware
const validate = (schema) => (req, res, next) => {
  const errors = [];
  
  if (schema.body) {
    for (const [field, rules] of Object.entries(schema.body)) {
      const val = req.body[field];
      if (rules.required && (val === undefined || val === null || val === '')) {
        errors.push(`${field} is required`);
      }
      if (val && rules.type && typeof val !== rules.type) {
        errors.push(`${field} must be of type ${rules.type}`);
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
};

module.exports = validate;
