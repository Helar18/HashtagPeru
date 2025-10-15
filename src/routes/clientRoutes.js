// src/routes/clientRoutes.js
const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const clientController = require('../controllers/clientController');

// ==================== PERFIL ====================
router.get('/profile', verifyToken, clientController.getProfile);
router.put('/profile', verifyToken, clientController.updateProfile);

// ==================== PLANES ====================
router.get('/my-plan', verifyToken, clientController.getMyPlan);
router.get('/plans', verifyToken, clientController.getAllPlans);
router.get('/plan-usage', verifyToken, clientController.getPlanUsage);

// ==================== PAQUETES DE VIDEO ====================
router.post(
    '/video-packages',
    verifyToken,
    upload.fields([
        { name: 'videos', maxCount: 10 },
        { name: 'logo', maxCount: 1 },
        { name: 'audio', maxCount: 1 }
    ]),
    clientController.createVideoPackage
);

router.get('/video-packages', verifyToken, clientController.getMyVideoPackages);
router.get('/video-packages/:id', verifyToken, clientController.getVideoPackageById);

// ==================== MENSAJES ====================
router.post(
    '/messages',
    verifyToken,
    upload.fields([{ name: 'audio', maxCount: 1 }]),
    clientController.sendMessage
);
router.get('/messages/:paquete_id', verifyToken, clientController.getMessagesByPackage);

// ==================== VIDEO FINAL ====================
router.get('/final-video/:paquete_id', verifyToken, clientController.getFinalVideo);

module.exports = router;
