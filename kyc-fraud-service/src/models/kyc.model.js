import { query } from '../config/database.js';

export const createKYC = async (userId, data) => {
  const result = await query(
    `INSERT INTO kyc_processes (user_id, document_type, country, status)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId, data.documentType, data.country, 'pending']
  );
  return result.rows[0];
};

export const findKYCByUserId = async (userId) => {
  const result = await query(
    'SELECT * FROM kyc_processes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
    [userId]
  );
  return result.rows[0];
};

export const addDocument = async (kycId, userId, documentData) => {
  const result = await query(
    `INSERT INTO kyc_documents (kyc_id, user_id, filename, file_path, file_size, mime_type, document_side)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, filename, file_size, mime_type, document_side, created_at`,
    [
      kycId,
      userId,
      documentData.filename,
      documentData.filePath,
      documentData.fileSize,
      documentData.mimeType,
      documentData.documentSide
    ]
  );

  // Update KYC process documents array
  await query(
    `UPDATE kyc_processes 
     SET documents = documents || $2::jsonb
     WHERE id = $1`,
    [kycId, JSON.stringify(result.rows[0])]
  );

  return result.rows[0];
};

export const getPendingKYC = async (page, limit) => {
  const offset = (page - 1) * limit;
  const result = await query(
    `SELECT k.*, 
            COUNT(d.id) as document_count
     FROM kyc_processes k
     LEFT JOIN kyc_documents d ON k.id = d.kyc_id
     WHERE k.status = 'pending'
     GROUP BY k.id
     ORDER BY k.created_at ASC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  const total = await query('SELECT COUNT(*) FROM kyc_processes WHERE status = $1', ['pending']);

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total: parseInt(total.rows[0].count),
      pages: Math.ceil(parseInt(total.rows[0].count) / limit)
    }
  };
};

export const updateKYCStatus = async (id, status, reviewedBy, remarks) => {
  const result = await query(
    `UPDATE kyc_processes 
     SET status = $1, reviewed_by = $2, remarks = $3, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = $4
     RETURNING *`,
    [status, reviewedBy, remarks, id]
  );
  return result.rows[0];
};