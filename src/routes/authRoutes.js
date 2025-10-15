// ==================== authRoutes.js ====================
const express = require('express');
const router = express.Router();

const { register, login, checkAdminExists } = require('../controllers/authController');

// Rutas de autenticación
router.post('/register', register);       // Registro
router.post('/login', login);             // Login
router.get('/admin-exists', checkAdminExists); // Verificar si ya hay admin

module.exports = router;
