const { query } = require('../config/database');

const Tenant = {
  async findById(id) {
    const rows = await query(
      `SELECT id, business_name, wa_phone_number_id, wa_business_account_id,
              subscription_plan, created_at, updated_at
         FROM whats_up_tenants WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async create(conn, { businessName, subscriptionPlan = 'free' }) {
    const [result] = await conn.execute(
      `INSERT INTO whats_up_tenants (business_name, subscription_plan)
       VALUES (?, ?)`,
      [businessName, subscriptionPlan]
    );
    return result.insertId;
  }
};

module.exports = Tenant;
