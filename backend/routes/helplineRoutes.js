// routes/helplineRoutes.js
const express = require('express');
const router = express.Router();
const { getHelplines, getCountries } = require('../controllers/helplineController');

// Helplines are PUBLIC — no auth needed
router.get('/', getHelplines);
router.get('/countries', getCountries);

module.exports = router;
