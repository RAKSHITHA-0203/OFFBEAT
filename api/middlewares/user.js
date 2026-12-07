const jwt = require('jsonwebtoken');
const User = require('../models/UserMySQL');

// Checks user is logged in based on passed token and set the user in request
exports.isLoggedIn = async (req, res, next) => {
    // token could be found in request cookies or in request headers
    const authHeader = req.header('Authorization');
    const headerToken = authHeader?.startsWith('Bearer ')
        ? authHeader.replace('Bearer ', '')
        : null;
    const token = req.cookies?.token || headerToken;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Login first to access this page',
        });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (typeof jwtSecret !== 'string' || !jwtSecret.trim()) {
        return res.status(503).json({
            success: false,
            message: 'Authentication is temporarily unavailable',
        });
    }

    try {
        const decoded = jwt.verify(token, jwtSecret);
        if (!decoded || !['string', 'number'].includes(typeof decoded.id) ||
            (typeof decoded.id === 'string' && !decoded.id.trim()) ||
            (typeof decoded.id === 'number' && !Number.isSafeInteger(decoded.id))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token',
            });
        }
        req.user = await User.findByPk(decoded.id);

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'User no longer exists',
            });
        }

        next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token',
            });
        }
        return next(error);
    }
};
