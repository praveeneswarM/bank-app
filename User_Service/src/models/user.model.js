import db from '../config/database.js';
import logger from '../config/logger.js';
import { KYC_STATUS } from '../config/constants.js';

export class UserModel {
  static async create(userData) {
    const {
      auth_id,
      email,
      full_name,
      phone = null,
      date_of_birth = null,
      address = {},
      kyc_status = KYC_STATUS.PENDING,
      avatar_url = null,
      preferences = {},
      is_active = true
    } = userData;

    const query = `
      INSERT INTO users (
        auth_id, email, full_name, phone, date_of_birth, 
        address, kyc_status, avatar_url, preferences, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      auth_id, email, full_name, phone, date_of_birth,
      JSON.stringify(address), kyc_status, avatar_url,
      JSON.stringify(preferences), is_active
    ];

    try {
      const result = await db.query(query, values);
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating user', { error: error.message, auth_id });
      throw error;
    }
  }

  static async findByAuthId(authId) {
    const query = 'SELECT * FROM users WHERE auth_id = $1';
    try {
      const result = await db.query(query, [authId]);
      return result.rows[0];
    } catch (error) {
      logger.error('Error finding user by auth_id', { error: error.message, authId });
      throw error;
    }
  }

  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = $1';
    try {
      const result = await db.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      logger.error('Error finding user by id', { error: error.message, id });
      throw error;
    }
  }

  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    try {
      const result = await db.query(query, [email]);
      return result.rows[0];
    } catch (error) {
      logger.error('Error finding user by email', { error: error.message, email });
      throw error;
    }
  }

  static async update(authId, updates) {
    const allowedUpdates = [
      'full_name', 'phone', 'date_of_birth', 'address', 
      'preferences', 'avatar_url'
    ];
    
    const filteredUpdates = Object.keys(updates)
      .filter(key => allowedUpdates.includes(key))
      .reduce((obj, key) => {
        obj[key] = updates[key];
        return obj;
      }, {});

    if (Object.keys(filteredUpdates).length === 0) {
      return null;
    }

    const setClause = Object.keys(filteredUpdates)
      .map((key, index) => {
        if (key === 'address' || key === 'preferences') {
          return `${key} = $${index + 2}::jsonb`;
        }
        return `${key} = $${index + 2}`;
      })
      .join(', ');

    const values = Object.values(filteredUpdates);
    const query = `
      UPDATE users 
      SET ${setClause}, updated_at = NOW()
      WHERE auth_id = $1
      RETURNING *
    `;

    try {
      const result = await db.query(query, [authId, ...values]);
      return result.rows[0];
    } catch (error) {
      logger.error('Error updating user', { error: error.message, authId });
      throw error;
    }
  }

  static async updateKycStatus(authId, status) {
    const query = `
      UPDATE users 
      SET kyc_status = $2, updated_at = NOW()
      WHERE auth_id = $1
      RETURNING *
    `;

    try {
      const result = await db.query(query, [authId, status]);
      return result.rows[0];
    } catch (error) {
      logger.error('Error updating KYC status', { error: error.message, authId, status });
      throw error;
    }
  }

  static async updateStatus(id, isActive) {
    const query = `
      UPDATE users 
      SET is_active = $2, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    try {
      const result = await db.query(query, [id, isActive]);
      return result.rows[0];
    } catch (error) {
      logger.error('Error updating user status', { error: error.message, id, isActive });
      throw error;
    }
  }

  static async findAll({ page = 1, limit = 20, kycStatus = null }) {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM users';
    const values = [];
    let paramIndex = 1;

    if (kycStatus) {
      query += ` WHERE kyc_status = $${paramIndex}`;
      values.push(kycStatus);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    values.push(limit, offset);

    try {
      const result = await db.query(query, values);
      
      const countQuery = kycStatus 
        ? 'SELECT COUNT(*) FROM users WHERE kyc_status = $1'
        : 'SELECT COUNT(*) FROM users';
      
      const countResult = await db.query(countQuery, kycStatus ? [kycStatus] : []);
      
      return {
        users: result.rows,
        total: parseInt(countResult.rows[0].count),
        page,
        limit,
        totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
      };
    } catch (error) {
      logger.error('Error finding all users', { error: error.message, page, limit, kycStatus });
      throw error;
    }
  }

  static async updateAvatar(authId, avatarUrl) {
    const query = `
      UPDATE users 
      SET avatar_url = $2, updated_at = NOW()
      WHERE auth_id = $1
      RETURNING *
    `;

    try {
      const result = await db.query(query, [authId, avatarUrl]);
      return result.rows[0];
    } catch (error) {
      logger.error('Error updating avatar', { error: error.message, authId });
      throw error;
    }
  }
}

export default UserModel;