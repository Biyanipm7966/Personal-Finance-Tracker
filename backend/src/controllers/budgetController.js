const db = require('../db');

exports.list = async (req, res) => {
  const { month, year } = req.query;
  try {
    const { rows } = await db.query(
      `SELECT b.*, c.name as category_name, c.color as category_color,
              COALESCE((
                SELECT SUM(t.amount) FROM transactions t
                WHERE t.user_id = b.user_id
                  AND t.category_id = b.category_id
                  AND EXTRACT(MONTH FROM t.date) = b.month
                  AND EXTRACT(YEAR FROM t.date) = b.year
                  AND t.type = 'expense'
              ), 0) as spent
       FROM budgets b
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE b.user_id = $1 AND b.month = $2 AND b.year = $3
       ORDER BY c.name`,
      [req.user.id, month, year]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.upsert = async (req, res) => {
  const { category_id, amount, month, year } = req.body;
  if (!category_id || !amount || !month || !year)
    return res.status(400).json({ message: 'All fields required' });

  try {
    const { rows } = await db.query(
      `INSERT INTO budgets (user_id, category_id, amount, month, year)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, category_id, month, year)
       DO UPDATE SET amount = EXCLUDED.amount
       RETURNING *`,
      [req.user.id, category_id, amount, month, year]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM budgets WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!rowCount) return res.status(404).json({ message: 'Not found' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
