// ==================== src/controllers/publicController.js ====================

const pool = require("../../models/bd");
// Obtener todos los planes disponibles
exports.getPlans = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM plans ORDER BY id ASC');
        res.json(result.rows);
    } catch (err) {
        console.error("Error al obtener los planes:", err);
        res.status(500).json({ message: "Error al obtener los planes" });
    }
};
