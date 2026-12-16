const jwt = require('jsonwebtoken');

function auth(requiredRoles = null) {
    return (req, res, next) => {
        const [scheme, token] = (req.headers.authorization || '').split(' ');
        if (scheme !== 'Bearer' || !token) {
            return res.status(401).json({ message: 'Accès refusé. Connectez-vous.' });
        }

        try {
            const user = jwt.verify(token, process.env.JWT_SECRET);
            if (requiredRoles && !requiredRoles.includes(user.role)) {
                return res.status(403).json({ message: 'Accès interdit pour ce rôle.' });
            }
            req.user = user;
            next();
        } catch (error) {
            return res.status(401).json({ message: 'Token invalide ou expiré.' });
        }
    };
}

module.exports = { auth };
