const { pool, query } = require('../config/database');

const SAFE_COLUMNS = `id, tenant_id, email, full_name, role, is_active, last_login_at, created_at`;

const User = {
  async findByEmail(email) {
    const rows = await query(
      `SELECT id, tenant_id, email, password_hash, full_name, role, is_active, last_login_at, created_at
         FROM whats_up_users WHERE email = ? LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async findByIdScoped(id, tenantId) {
    const rows = await query(
      `SELECT ${SAFE_COLUMNS} FROM whats_up_users
        WHERE id = ? AND tenant_id = ? LIMIT 1`,
      [id, tenantId]
    );
    return rows[0] || null;
  },

  async create(conn, { tenantId, email, passwordHash, fullName, role = 'agent' }) {
    const executor = conn || pool;
    const [result] = await executor.execute(
      `INSERT INTO whats_up_users (tenant_id, email, password_hash, full_name, role, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [tenantId, email, passwordHash, fullName, role]
    );
    return result.insertId;
  },

  async touchLastLogin(id) {
    await query(
      `UPDATE whats_up_users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
  }
};

module.exports = User;
