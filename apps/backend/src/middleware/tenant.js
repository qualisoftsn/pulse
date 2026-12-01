const db = require('../config/database');

/**
 * Middleware multi-tenant
 * Extrait le tenantId du token JWT et l'ajoute à req.tenantId
 * Pour le super_admin, permet d'accéder à tous les tenants
 */
const extractTenant = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false, 
      message: 'Non authentifié' 
    });
  }

  // Super admin peut accéder à tous les tenants
  if (req.user.role === 'super_admin') {
    req.tenantId = req.headers['x-tenant-id'] || null;
    return next();
  }

  // Autres rôles : tenantId obligatoire depuis le token
  req.tenantId = req.user.tenantId;
  
  if (!req.tenantId) {
    return res.status(400).json({ 
      success: false, 
      message: 'Tenant ID manquant' 
    });
  }

  next();
};

/**
 * Middleware de vérification du statut du tenant
 * Vérifie que le tenant est actif
 */
const checkTenantStatus = async (req, res, next) => {
  try {
    if (!req.tenantId) {
      return next();
    }

    const result = await db.query(
      'SELECT status FROM tenants WHERE id = $1',
      [req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Tenant non trouvé' 
      });
    }

    const tenant = result.rows[0];
    
    if (tenant.status !== 'active' && tenant.status !== 'trial') {
      return res.status(403).json({ 
        success: false, 
        message: `Tenant ${tenant.status} : accès refusé` 
      });
    }

    next();
  } catch (error) {
    console.error('Error checking tenant status:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Erreur serveur' 
    });
  }
};

module.exports = {
  extractTenant,
  checkTenantStatus,
};
