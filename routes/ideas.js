const router = require('express').Router();
const pool = require('../db');
const { requireLogin } = require('../middleware/auth');

const categories = ['project', 'event', 'improvement'];

router.post('/', requireLogin, async (req, res) => {
  const { title, description, category } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 150
      || typeof description !== 'string' || !description.trim()
      || !categories.includes(category)) {
    return res.status(400).json({ error: 'invalid input' });
  }
  try {

    await pool.query(
      `INSERT INTO ideas (user_id, title, description, category)
       VALUES ($1, $2, $3, $4)`,
      [req.session.userId, title.trim(), description.trim(), category]);
    res.status(201).json({ message: 'idea sent' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});


router.get('/mine', requireLogin, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT i.*,
         (SELECT COUNT(*) FROM votes v WHERE v.idea_id = i.id) AS votes,
         (SELECT COUNT(*) FROM comments c WHERE c.idea_id = i.id) AS comments
       FROM ideas i WHERE i.user_id = $1 ORDER BY i.created_at DESC`,
      [req.session.userId]);
    res.json(rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});


router.put('/:id', requireLogin, async (req, res) => {
  const { title, description, category } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 150
      || typeof description !== 'string' || !description.trim()
      || !categories.includes(category)) {
    return res.status(400).json({ error: 'invalid input' });
  }
  try {
    const result = await pool.query(
      `UPDATE ideas SET title=$1, description=$2, category=$3, status='pending',
         is_featured=FALSE, rejection_reason=NULL, published_at=NULL, updated_at=NOW()
       WHERE id=$4 AND user_id=$5 AND status <> 'archived'`,
      [title.trim(), description.trim(), category, Number(req.params.id) || 0, req.session.userId]);
    if (!result.rowCount) return res.status(404).json({ error: 'not found' });
    res.json({ message: 'saved' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});


router.delete('/:id', requireLogin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM ideas WHERE id=$1 AND user_id=$2',
      [Number(req.params.id) || 0, req.session.userId]);
    if (!result.rowCount) return res.status(404).json({ error: 'not found' });
    res.json({ message: 'deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.get('/', async (req, res) => {
  const { search = '', category = '', sort = 'recent' } = req.query;
  try {
    const { rows } = await pool.query(
      `SELECT i.id, i.title, i.category, i.is_featured,
         (SELECT COUNT(*) FROM votes v WHERE v.idea_id = i.id) AS votes,
         (SELECT COUNT(*) FROM comments c WHERE c.idea_id = i.id) AS comments
       FROM ideas i
       WHERE i.status = 'approved'
         AND (i.title ILIKE '%' || $1::text || '%' OR i.description ILIKE '%' || $1::text || '%')
         AND ($2::text = '' OR i.category = $2::text)
       ORDER BY i.is_featured DESC,
         CASE WHEN $3::text = 'popular'
           THEN (SELECT COUNT(*) FROM votes v WHERE v.idea_id = i.id) END DESC,
         i.published_at DESC`,
      [String(search), String(category), String(sort)]);
    res.json(rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});


router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10) || 0;
  try {
    const idea = await pool.query(
      `SELECT i.id, i.title, i.description, i.published_at, u.username AS author,
         (SELECT COUNT(*) FROM votes v WHERE v.idea_id = i.id) AS votes,
         EXISTS (SELECT 1 FROM votes v WHERE v.idea_id = i.id AND v.user_id = $2) AS voted
       FROM ideas i JOIN users u ON u.id = i.user_id
       WHERE i.id = $1 AND i.status = 'approved'`,
      [id, req.session.userId || 0]);
    if (!idea.rows.length) return res.status(404).json({ error: 'idea not found' });
    const comments = await pool.query(
      `SELECT c.id, c.user_id, c.content, u.username FROM comments c
       JOIN users u ON u.id = c.user_id WHERE c.idea_id = $1 ORDER BY c.created_at`, [id]);
    res.json({ ...idea.rows[0], comments: comments.rows });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});


async function addToIdea(res, sql, params) {
  try {
    const found = await pool.query(
      "SELECT 1 FROM ideas WHERE id=$1 AND status='approved'", [params[1]]);
    if (!found.rowCount) return res.status(404).json({ error: 'idea not found' });
    await pool.query(sql, params);
    res.json({ message: 'done' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
}


router.post('/:id/vote', requireLogin, (req, res) => addToIdea(res,
  'INSERT INTO votes (user_id, idea_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
  [req.session.userId, parseInt(req.params.id, 10) || 0]));


router.delete('/:id/vote', requireLogin, async (req, res) => {
  try {
    await pool.query(
      `DELETE FROM votes WHERE user_id=$1 AND idea_id=$2
       AND EXISTS (SELECT 1 FROM ideas WHERE id=$2 AND status='approved')`,
      [req.session.userId, parseInt(req.params.id, 10) || 0]);
    res.json({ message: 'done' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.post('/:id/comments', requireLogin, (req, res) => {
  const content = req.body?.content;
  if (typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'write a comment' });
  }
  addToIdea(res, 'INSERT INTO comments (user_id, idea_id, content) VALUES ($1, $2, $3)',
    [req.session.userId, parseInt(req.params.id, 10) || 0, content.trim()]);
});

module.exports = router;