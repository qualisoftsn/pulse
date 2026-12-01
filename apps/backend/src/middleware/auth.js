const { verifyToken } = require('../utils/jwt');

/**
 * Middleware d'authentification JWT
 * Vérifie que le token est valide et ajoute l'utilisateur à req.user
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token manquant ou invalide' 
      });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Token invalide ou expiré' 
    });
  }
};

/**
 * Middleware de vérification des rôles
 * @param {Array<string>} roles - Rôles autorisés
 */
const authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Non authentifié' 
      });
    }

    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: 'Accès refusé : rôle insuffisant' 
      });
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorize,
};
