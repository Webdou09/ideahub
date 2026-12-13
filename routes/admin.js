const router = require('express').Router();
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin);

router.get('/ideas', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM ideas ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});


const actions = {
  approve: ["status='approved', published_at=NOW(), rejection_reason=NULL", 'pending'],
  reject:  ["status='rejected', rejection_reason=$2", 'pending'],
  pin:     ['is_featured=TRUE', 'approved'],
  unpin:   ['is_featured=FALSE', 'approved'],
  archive: ["status='archived', is_featured=FALSE", 'approved'],
};

router.patch('/ideas/:id', async (req, res) => {
  const { action, reason } = req.body || {};
  if (!Object.hasOwn(actions, action)) return res.status(400).json({ error: 'invalid action' });
  const params = [Number(req.params.id) || 0];
  if (action === 'reject') {
    if (typeof reason !== 'string' || !reason.trim()) { // BR12
      return res.status(400).json({ error: 'reason is required' });
    }
    params.push(reason.trim());
  }
  const [change, required] = actions[action];
  try {
    const result = await pool.query(
      `UPDATE ideas SET ${change} WHERE id=$1 AND status='${required}'`, params);
    if (!result.rowCount) return res.status(409).json({ error: 'action not allowed' });
    res.json({ message: 'done' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;