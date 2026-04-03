// routes/predictRoutes.js
const express = require('express');
const router = express.Router();
const { predictFromText, predictFromQuestionnaire } = require('../controllers/predictController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.post('/text', predictFromText);
router.post('/questionnaire', predictFromQuestionnaire);

module.exports = router;
