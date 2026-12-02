const express = require('express');
const router = express.Router();
const Joi = require('joi');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// PUT /api/auth/change-password
router.put('/change-password', authenticate, async (req, res) => {
  try {
    const schema = Joi.object({
      current_password: Joi.string().required(),
      new_password: Joi.string().min(8).required()
        .pattern(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, 'strong password'),
    });
    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    // 1. Récupérer l'utilisateur avec son hash actuel
    const userResult = await db.query(
      'SELECT id, password_hash FROM users WHERE id = $1',
      [req.user.userId]
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }
    const user = userResult.rows[0];

    // 2. Vérifier l'ancien mot de passe
    const valid = await bcrypt.compare(value.current_password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Mot de passe actuel incorrect' });
    }

    // 3. Vérifier que le nouveau n'est pas identique à l'ancien
    const sameAsOld = await bcrypt.compare(value.new_password, user.password_hash);
    if (sameAsOld) {
      return res.status(400).json({ success: false, message: 'Le nouveau mot de passe doit être différent' });
    }

    // 4. Hasher et sauvegarder
    const newHash = await bcrypt.hash(value.new_password, 10);
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newHash, req.user.userId]
    );

    res.json({ success: true, message: 'Mot de passe modifié avec succès' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
