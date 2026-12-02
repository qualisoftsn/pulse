const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

/**
 * Hash un mot de passe
 * @param {string} password - Mot de passe en clair
 * @returns {Promise<string>} Hash bcrypt
 */
const hashPassword = async (password) => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

/**
 * Compare un mot de passe avec un hash
 * @param {string} password - Mot de passe en clair
 * @param {string} hash - Hash bcrypt
 * @returns {Promise<boolean>} True si match
 */
const comparePassword = async (password, hash) => {
  return bcrypt.compare(password, hash);
};

module.exports = {
  hashPassword,
  comparePassword,
};
