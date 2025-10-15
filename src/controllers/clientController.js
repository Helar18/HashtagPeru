    // src/controllers/clientController.js
    const pool = require('../../models/bd'); // Conexión a la base de datos
    require('dotenv').config();

    // ==================== PERFIL ====================
    const getProfile = async (req, res) => {
        try {
            const userId = req.user.id;
            const result = await pool.query(
                `SELECT id, nombre, apellidos, email, numero, rol, plan, plan_expira 
                FROM users WHERE id=$1`,
                [userId]
            );
            if (result.rows.length === 0) {
                return res.status(404).json({ message: 'Usuario no encontrado' });
            }
            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al obtener perfil' });
        }
    };

    const updateProfile = async (req, res) => {
        try {
            const userId = req.user.id;
            const { nombre, apellidos, numero } = req.body;
            const result = await pool.query(
                `UPDATE users 
                SET nombre=$1, apellidos=$2, numero=$3 
                WHERE id=$4 
                RETURNING id, nombre, apellidos, email, numero, rol, plan, plan_expira`,
                [nombre, apellidos, numero, userId]
            );
            res.status(200).json({ message: 'Perfil actualizado ✅', user: result.rows[0] });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al actualizar perfil' });
        }
    };

    // ==================== PLANES ====================
    const getMyPlan = async (req, res) => {
        try {
            const userId = req.user.id;
            const result = await pool.query(
                `SELECT u.plan, u.plan_expira, p.id, p.tipo, p.nombre, p.descripcion, 
                        p.beneficios, p.precio, p.max_paquetes
                FROM users u
                JOIN plans p ON p.tipo = u.plan
                WHERE u.id=$1`,
                [userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ message: 'Usuario no encontrado' });
            }

            const userPlan = result.rows[0];
            let dias_restantes = null;

            if (userPlan.plan_expira) {
                const hoy = new Date();
                const expira = new Date(userPlan.plan_expira);
                expira.setHours(23, 59, 59, 999);
                const diffMs = expira - hoy;
                dias_restantes = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                if (dias_restantes < 0) dias_restantes = 0;
            }

            res.status(200).json({ ...userPlan, dias_restantes });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al obtener plan' });
        }
    };

    const getAllPlans = async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT id, tipo, nombre, descripcion, beneficios, precio, max_paquetes 
                FROM plans ORDER BY precio ASC`
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al obtener planes' });
        }
    };

    // ==================== USO DEL PLAN ====================
    const getPlanUsage = async (req, res) => {
        try {
            const userId = req.user.id;
            const user = await pool.query('SELECT plan FROM users WHERE id=$1', [userId]);
            const plan = user.rows[0].plan;

            const planInfo = await pool.query('SELECT max_paquetes FROM plans WHERE tipo=$1', [plan]);
            const maxPaquetes = planInfo.rows[0].max_paquetes;

            const paqueteCount = await pool.query('SELECT COUNT(*) FROM video_packages WHERE usuario_id=$1', [userId]);
            const usados = parseInt(paqueteCount.rows[0].count);

            res.status(200).json({
                plan,
                usados,
                restantes: Math.max(0, maxPaquetes - usados),
                total: maxPaquetes
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al obtener el uso del plan' });
        }
    };

    // ==================== PAQUETES DE VIDEO ====================
    const createVideoPackage = async (req, res) => {
        try {
            const userId = req.user.id;
            const { titulo, mensaje_texto } = req.body;

            const user = await pool.query('SELECT plan FROM users WHERE id=$1', [userId]);
            const plan = user.rows[0].plan;

            const planInfo = await pool.query('SELECT max_paquetes FROM plans WHERE tipo=$1', [plan]);
            const maxPaquetes = planInfo.rows[0].max_paquetes;

            const paqueteCount = await pool.query('SELECT COUNT(*) FROM video_packages WHERE usuario_id=$1', [userId]);
            if (parseInt(paqueteCount.rows[0].count) >= maxPaquetes) {
                return res.status(400).json({ message: 'Has alcanzado el límite de paquetes para tu plan' });
            }

            const logo = req.files?.logo?.[0]?.path || null;
            const videos = req.files?.videos || [];
            const audio = req.files?.audio?.[0]?.path || null;

            const paqueteResult = await pool.query(
                `INSERT INTO video_packages (usuario_id, titulo, logo, mensaje_texto, mensaje_audio, videos_subidos)
                VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
                [userId, titulo, logo, mensaje_texto, audio, videos.length]
            );

            const paqueteId = paqueteResult.rows[0].id;

            for (const video of videos) {
                await pool.query('INSERT INTO uploaded_videos (paquete_id, ruta_video) VALUES ($1,$2)', [paqueteId, video.path]);
            }

            res.status(201).json({
                message: 'Paquete de video creado ✅',
                paquete: paqueteResult.rows[0],
                videos: videos.map(v => v.path)
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al crear paquete de video' });
        }
    };

    const getMyVideoPackages = async (req, res) => {
        try {
            const userId = req.user.id;
            const result = await pool.query(
                'SELECT * FROM video_packages WHERE usuario_id=$1 ORDER BY fecha_creacion DESC',
                [userId]
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al obtener paquetes de video' });
        }
    };

    const getVideoPackageById = async (req, res) => {
        try {
            const userId = req.user.id;
            const paqueteId = req.params.id;

            const result = await pool.query(
                'SELECT * FROM video_packages WHERE id=$1 AND usuario_id=$2',
                [paqueteId, userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ message: 'Paquete no encontrado' });
            }

            const videos = await pool.query('SELECT * FROM uploaded_videos WHERE paquete_id=$1', [paqueteId]);

            res.status(200).json({
                paquete: result.rows[0],
                videos: videos.rows
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al obtener paquete de video' });
        }
    };

    // ==================== MENSAJES ====================
    const sendMessage = async (req, res) => {
        try {
            const userId = req.user.id;
            const { paquete_id, mensaje_texto } = req.body;
            const mensaje_audio = req.files?.audio?.[0]?.path || null;

            const result = await pool.query(
                `INSERT INTO messages (paquete_id, usuario_id, rol, mensaje_texto, mensaje_audio)
                VALUES ($1,$2,'cliente',$3,$4) RETURNING *`,
                [paquete_id, userId, mensaje_texto, mensaje_audio]
            );

            res.status(201).json({ message: 'Mensaje enviado ✅', mensaje: result.rows[0] });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al enviar mensaje' });
        }
    };

    const getMessagesByPackage = async (req, res) => {
        try {
            const userId = req.user.id;
            const paqueteId = req.params.paquete_id;

            const result = await pool.query(
                `SELECT * FROM messages 
                WHERE paquete_id=$1 AND usuario_id=$2 
                ORDER BY fecha_envio ASC`,
                [paqueteId, userId]
            );

            res.status(200).json(result.rows);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al obtener mensajes' });
        }
    };

        // ==================== VIDEO FINAL ====================
        const getFinalVideo = async (req, res) => {
        try {
            const paqueteId = req.params.paquete_id;
            const userId = req.user.id;

            // Video final
            const videoResult = await pool.query(
                `SELECT ruta_video FROM final_videos fv
                JOIN video_packages vp ON vp.id = fv.paquete_id
                WHERE fv.paquete_id=$1 AND vp.usuario_id=$2`,
                [paqueteId, userId]
            );
            const finalVideo = videoResult.rows[0]?.ruta_video || null;

            // Mensajes asociados al paquete
            const messagesResult = await pool.query(
            `SELECT mensaje_texto, mensaje_audio, fecha_envio, rol
            FROM messages
            WHERE paquete_id=$1
            ORDER BY fecha_envio ASC`,
            [paqueteId]
            );


            res.status(200).json({
                final_video_url: finalVideo,
                messages: messagesResult.rows
            });
        } catch (error) {
            console.error("getFinalVideo:", error);
            res.status(500).json({ message: "Error al obtener video final" });
        }
    };



    module.exports = {
        getProfile,
        updateProfile,
        getMyPlan,
        getAllPlans,
        getPlanUsage,
        createVideoPackage,
        getMyVideoPackages,
        getVideoPackageById,
        sendMessage,
        getMessagesByPackage,
        getFinalVideo
    };
