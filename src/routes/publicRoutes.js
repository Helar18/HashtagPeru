// ==================== src/routes/publicRoutes.js ====================
const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

// Ruta pública: obtener planes
router.get('/plans', publicController.getPlans);

module.exports = router;
