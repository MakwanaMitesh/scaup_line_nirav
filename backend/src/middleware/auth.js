const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const requireAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'nirav_secret');

    const admin = await prisma.adminUser.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, name: true, role: true, avatar: true, isActive: true }
    });

    if (!admin || !admin.isActive) {
      return res.status(403).json({ success: false, message: 'Access denied or account inactive.' });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const allowed = roles.flat();
    if (!allowed.includes(req.admin.role) && req.admin.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Requires one of [${allowed.join(', ')}] permissions`
      });
    }
    next();
  };
};

module.exports = { requireAdmin, requireRole };
