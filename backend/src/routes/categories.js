const router = require('express').Router();
const auth = require('../middleware/auth');
const { list, create } = require('../controllers/categoryController');

router.use(auth);
router.get('/', list);
router.post('/', create);

module.exports = router;
