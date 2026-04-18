const express = require('express');
const router = express.Router();
const modelController = require('../controllers/modelController');

router.get('/', modelController.getAllModels);
router.get('/:id', modelController.getModelById);
router.post('/:id/rate', modelController.rateModel);

module.exports = router;
