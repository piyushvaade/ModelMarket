const express = require('express');
const router = express.Router();
const earningController = require('../controllers/earningController');

router.get('/:address', earningController.getEarningsByAddress);

module.exports = router;
