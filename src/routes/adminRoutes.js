    // routes/adminRoutes.js
    const express = require("express");
    const router = express.Router();

    const verifyToken = require("../middleware/authMiddleware");
    const uploadFinal = require("../middleware/uploadFinalMiddleware");
    const adminController = require("../controllers/adminController");

    // Middleware: solo admin
    const isAdmin = (req, res, next) => {
        if (!req.user || req.user.rol !== "admin") {
            return res.status(403).json({ message: "Acceso denegado" });
        }
        next();
    };

    // ==================== USUARIOS ====================
    router.get("/users", verifyToken, isAdmin, adminController.getAllUsers);
    router.get("/users/:id", verifyToken, isAdmin, adminController.getUserById);
    router.put("/users/:id", verifyToken, isAdmin, adminController.updateUser);
    router.delete("/users/:id", verifyToken, isAdmin, adminController.deleteUser);
    router.get("/users-stats", verifyToken, isAdmin, adminController.getUserStats);

    // ==================== PLANES ====================
    router.get("/plans", verifyToken, isAdmin, adminController.getAllPlans);
    router.post("/plans", verifyToken, isAdmin, adminController.createPlan);
    router.put("/plans/:id", verifyToken, isAdmin, adminController.updatePlan);
    router.delete("/plans/:id", verifyToken, isAdmin, adminController.deletePlan);
    router.post("/assign-plan", verifyToken, isAdmin, adminController.assignPlanToUser);

    // ==================== PAQUETES ====================
    router.get("/video-packages", verifyToken, isAdmin, adminController.getAllVideoPackages);
    router.get("/video-packages/:id", verifyToken, isAdmin, adminController.getVideoPackageById);
    router.put("/video-packages/:id/status", verifyToken, isAdmin, adminController.updateVideoPackageStatus);

    router.post(
        "/video-packages/:id/final-video",
        verifyToken,
        isAdmin,
        uploadFinal.fields([
            { name: "video", maxCount: 1 },
            { name: "audio", maxCount: 1 },
        ]),
        adminController.uploadFinalVideo
    );

    router.delete("/video-packages/:id", verifyToken, isAdmin, adminController.deleteVideoPackage);
    router.get("/video-packages/:id/download", verifyToken, isAdmin, adminController.downloadVideoPackage);

    // ==================== MENSAJES ====================
    router.get("/messages/:paqueteId", verifyToken, isAdmin, adminController.getMessagesByPackage);
    router.post("/messages", verifyToken, isAdmin, adminController.sendMessageToClient);

    // ==================== PAGOS ====================
    router.get("/payments", verifyToken, isAdmin, adminController.getAllPayments);
    router.put("/payments/:id", verifyToken, isAdmin, adminController.updatePaymentStatus);
    router.get("/payments/user/:userId", verifyToken, isAdmin, adminController.getUserPayments);

    // ==================== DASHBOARD ====================
    router.get("/dashboard", verifyToken, isAdmin, adminController.getDashboardStats);

    // ==================== VIDEO FINAL ====================
    // 🔹 Ruta exclusiva para admin: puede ver el video final de cualquier paquete
    router.get("/video-packages/:id/final-video", verifyToken, isAdmin, adminController.getFinalVideo);

    module.exports = router;
