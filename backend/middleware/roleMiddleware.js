const { sendError } = require('../utils/responseHelper');

/**
 * Middleware: Role-based access control
 * Roles: 'user', 'admin', 'responder' (from Use-Case diagram actors)
 * Usage: authorize('admin') or authorize('admin', 'responder')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'Not authenticated');
    }
    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}`
      );
    }
    next();
  };
};

module.exports = { authorize };
