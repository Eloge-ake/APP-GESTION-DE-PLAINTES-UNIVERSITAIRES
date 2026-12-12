const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Accès refusé. Connectez-vous.' });
    }

    try {
        req.user = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Token invalide ou expiré.' });
    }
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Vous n’avez pas les droits nécessaires.' });
        }
        next();
    };
}

module.exports = { requireAuth, requireRole };
