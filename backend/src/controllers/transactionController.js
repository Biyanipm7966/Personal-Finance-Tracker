const db = require('../db');

exports.list = async (req, res) => {
  const { month, year, type, category_id, limit = 50, offset = 0 } = req.query;
  const conditions = ['t.user_id = $1'];
  const params = [req.user.id];
  let idx = 2;

  if (month && year) {
    conditions.push(`EXTRACT(MONTH FROM t.date) = $${idx++} AND EXTRACT(YEAR FROM t.date) = $${idx++}`);
    params.push(month, year);
  }
  if (type)        { conditions.push(`t.type = $${idx++}`);        params.push(type); }
  if (category_id) { conditions.push(`t.category_id = $${idx++}`); params.push(category_id); }

  try {
    const { rows } = await db.query(
      `SELECT t.*, c.name as category_name, c.color as category_color
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY t.date DESC, t.created_at DESC
       LIMIT $${idx++} OFFSET $${idx}`,
      [...params, limit, offset]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.create = async (req, res) => {
  const { amount, type, description, date, category_id } = req.body;
  if (!amount || !type || !date)
    return res.status(400).json({ message: 'amount, type and date required' });

  try {
    const { rows } = await db.query(
      `INSERT INTO transactions (user_id, amount, type, description, date, category_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.user.id, amount, type, description, date, category_id || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!rowCount) return res.status(404).json({ message: 'Not found' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.summary = async (req, res) => {
  const { month, year } = req.query;
  try {
    const totals = await db.query(
      `SELECT type, SUM(amount) as total
       FROM transactions
       WHERE user_id = $1
         AND EXTRACT(MONTH FROM date) = $2
         AND EXTRACT(YEAR FROM date) = $3
       GROUP BY type`,
      [req.user.id, month, year]
    );

    const byCategory = await db.query(
      `SELECT c.name, c.color, t.type, SUM(t.amount) as total
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = $1
         AND EXTRACT(MONTH FROM t.date) = $2
         AND EXTRACT(YEAR FROM t.date) = $3
       GROUP BY c.name, c.color, t.type
       ORDER BY total DESC`,
      [req.user.id, month, year]
    );

    const monthly = await db.query(
      `SELECT EXTRACT(MONTH FROM date) as month, EXTRACT(YEAR FROM date) as year,
              type, SUM(amount) as total
       FROM transactions
       WHERE user_id = $1 AND EXTRACT(YEAR FROM date) = $2
       GROUP BY month, year, type
       ORDER BY year, month`,
      [req.user.id, year]
    );

    res.json({ totals: totals.rows, byCategory: byCategory.rows, monthly: monthly.rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
