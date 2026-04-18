const express = require('express');
const router = express.Router();
const inferenceController = require('../controllers/inferenceController');

router.post('/', inferenceController.submitInference);
router.post('/trial', inferenceController.submitTrial);
router.get('/user/:wallet', inferenceController.getUserHistory);
router.get('/:requestId', inferenceController.getInferenceStatus);

module.exports = router;
