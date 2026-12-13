const router = require('express').Router();
const pool = require('../db');
const { requireLogin } = require('../middleware/auth');

async function change(res, sql, params) {
  try {
    const result = await pool.query(sql, params);
    if (!result.rowCount) return res.status(403).json({ error: 'not allowed' });
    res.json({ message: 'done' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
}


router.put('/:id', requireLogin, (req, res) => {
  const content = req.body?.content;
  if (typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'write a comment' });
  }
  change(res, 'UPDATE comments SET content=$1, updated_at=NOW() WHERE id=$2 AND user_id=$3',
    [content.trim(), parseInt(req.params.id, 10) || 0, req.session.userId]);
});


router.delete('/:id', requireLogin, (req, res) => change(res,
  'DELETE FROM comments WHERE id=$1 AND (user_id=$2 OR $3::boolean)',
  [parseInt(req.params.id, 10) || 0, req.session.userId, req.session.role === 'admin']));

module.exports = router;