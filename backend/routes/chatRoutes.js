// routes/chatRoutes.js
const express = require('express');
const router = express.Router();
const { sendMessage, getChatHistory, getSessionHistory } = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

// All chat routes are protected — user must be logged in
router.use(protect);

router.post('/message', sendMessage);
router.get('/history', getChatHistory);
router.get('/history/:sessionId', getSessionHistory);

module.exports = router;
