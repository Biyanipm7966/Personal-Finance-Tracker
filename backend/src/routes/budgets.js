const router = require('express').Router();
const auth = require('../middleware/auth');
const { list, upsert, remove } = require('../controllers/budgetController');

router.use(auth);
router.get('/', list);
router.post('/', upsert);
router.delete('/:id', remove);

module.exports = router;
