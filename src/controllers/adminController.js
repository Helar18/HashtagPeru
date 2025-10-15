    const pool = require("../../models/bd");
    const fs = require("fs");
    const path = require("path");
    const archiver = require("archiver");

    // ==================== USUARIOS ====================
    const getAllUsers = async (req, res) => {
        try {
            const result = await pool.query(
                "SELECT id, nombre, apellidos, email, numero, rol, plan, plan_expira, fecha_creacion FROM users ORDER BY fecha_creacion DESC"
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("getAllUsers:", error);
            res.status(500).json({ message: "Error al obtener usuarios" });
        }
    };

    const getUserById = async (req, res) => {
        try {
            const { id } = req.params;
            const result = await pool.query(
                "SELECT id, nombre, apellidos, email, numero, rol, plan, plan_expira, fecha_creacion FROM users WHERE id=$1",
                [id]
            );
            if (result.rows.length === 0)
                return res.status(404).json({ message: "Usuario no encontrado" });

            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error("getUserById:", error);
            res.status(500).json({ message: "Error al obtener usuario" });
        }
    };

    const updateUser = async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, apellidos, numero, plan, plan_expira } = req.body;
            const result = await pool.query(
                `UPDATE users 
                SET nombre=$1, apellidos=$2, numero=$3, plan=$4, plan_expira=$5 
                WHERE id=$6 RETURNING id, nombre, apellidos, email, numero, rol, plan, plan_expira`,
                [nombre, apellidos, numero, plan, plan_expira, id]
            );
            res.status(200).json({
                message: "Usuario actualizado ✅",
                user: result.rows[0],
            });
        } catch (error) {
            console.error("updateUser:", error);
            res.status(500).json({ message: "Error al actualizar usuario" });
        }
    };

    const deleteUser = async (req, res) => {
        try {
            const { id } = req.params;
            await pool.query("DELETE FROM users WHERE id=$1", [id]);
            res.status(200).json({ message: "Usuario eliminado ✅" });
        } catch (error) {
            console.error("deleteUser:", error);
            res.status(500).json({ message: "Error al eliminar usuario" });
        }
    };

    const getUserStats = async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT plan, COUNT(*) as total 
                FROM users 
                GROUP BY plan`
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("getUserStats:", error);
            res.status(500).json({ message: "Error al obtener estadísticas de usuarios" });
        }
    };

    // ==================== PLANES ====================
    const getAllPlans = async (req, res) => {
        try {
            const result = await pool.query("SELECT * FROM plans ORDER BY id ASC");
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("getAllPlans:", error);
            res.status(500).json({ message: "Error al obtener planes" });
        }
    };

    const createPlan = async (req, res) => {
        try {
            const { nombre, descripcion, precio, max_paquetes } = req.body;
            const result = await pool.query(
                "INSERT INTO plans (nombre, descripcion, precio, max_paquetes) VALUES ($1,$2,$3,$4) RETURNING *",
                [nombre, descripcion, precio, max_paquetes]
            );
            res.status(201).json({ message: "Plan creado ✅", plan: result.rows[0] });
        } catch (error) {
            console.error("createPlan:", error);
            res.status(500).json({ message: "Error al crear plan" });
        }
    };

    const updatePlan = async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, descripcion, precio, max_paquetes } = req.body;
            const result = await pool.query(
                `UPDATE plans 
                SET nombre=$1, descripcion=$2, precio=$3, max_paquetes=$4 
                WHERE id=$5 RETURNING *`,
                [nombre, descripcion, precio, max_paquetes, id]
            );
            res.status(200).json({ message: "Plan actualizado ✅", plan: result.rows[0] });
        } catch (error) {
            console.error("updatePlan:", error);
            res.status(500).json({ message: "Error al actualizar plan" });
        }
    };

    const deletePlan = async (req, res) => {
        try {
            const { id } = req.params;
            await pool.query("DELETE FROM plans WHERE id=$1", [id]);
            res.status(200).json({ message: "Plan eliminado ✅" });
        } catch (error) {
            console.error("deletePlan:", error);
            res.status(500).json({ message: "Error al eliminar plan" });
        }
    };

    const assignPlanToUser = async (req, res) => {
        try {
            const { userId, plan } = req.body;

            // Asignar fecha de expiración (30 días si es PRO)
            let planExpira = null;
            if (plan === "pro") {
                const expira = new Date();
                expira.setDate(expira.getDate() + 30);
                planExpira = expira.toISOString();
            }

            const result = await pool.query(
                "UPDATE users SET plan=$1, plan_expira=$2 WHERE id=$3 RETURNING id, nombre, apellidos, email, plan, plan_expira",
                [plan, planExpira, userId]
            );
            res.status(200).json({ message: "Plan asignado ✅", user: result.rows[0] });
        } catch (error) {
            console.error("assignPlanToUser:", error);
            res.status(500).json({ message: "Error al asignar plan" });
        }
    };

    // ==================== PAQUETES DE VIDEO ====================
    const getAllVideoPackages = async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT vp.*, u.nombre, u.apellidos, u.email 
                FROM video_packages vp 
                JOIN users u ON vp.usuario_id = u.id 
                ORDER BY vp.fecha_creacion DESC`
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("getAllVideoPackages:", error);
            res.status(500).json({ message: "Error al obtener paquetes" });
        }
    };

    const getVideoPackageById = async (req, res) => {
        try {
            const { id } = req.params;
            const paquete = await pool.query(
                `SELECT vp.*, u.nombre, u.apellidos, u.email 
                FROM video_packages vp 
                JOIN users u ON vp.usuario_id = u.id 
                WHERE vp.id=$1`,
                [id]
            );
            if (paquete.rows.length === 0)
                return res.status(404).json({ message: "Paquete no encontrado" });

            const videos = await pool.query(
                "SELECT * FROM uploaded_videos WHERE paquete_id=$1",
                [id]
            );

            const paqueteData = paquete.rows[0];
            paqueteData.logo = paqueteData.logo || "";
            paqueteData.mensaje_audio = paqueteData.mensaje_audio || "";
            paqueteData.mensaje_texto = paqueteData.mensaje_texto || "";

            res.status(200).json({
                paquete: paqueteData,
                videos: videos.rows || [],
                es_final: false
            });
        } catch (error) {
            console.error("getVideoPackageById:", error);
            res.status(500).json({ message: "Error al obtener paquete" });
        }
    };

    const updateVideoPackageStatus = async (req, res) => {
        try {
            const { id } = req.params;
            const { estado } = req.body;
            const result = await pool.query(
                "UPDATE video_packages SET estado=$1 WHERE id=$2 RETURNING *",
                [estado, id]
            );
            res.status(200).json({
                message: "Estado actualizado ✅",
                paquete: result.rows[0],
            });
        } catch (error) {
            console.error("updateVideoPackageStatus:", error);
            res.status(500).json({ message: "Error al actualizar estado del paquete" });
        }
    };

    const uploadFinalVideo = async (req, res) => {
        try {
            const { id } = req.params; // paquete_id
            const video = req.files?.video?.[0];
            const audio = req.files?.audio?.[0];
            const message = req.body.message;

            if (!video && !audio && !message) {
                return res.status(400).json({ message: "Debes enviar video, audio o mensaje de texto" });
            }

            let videoResult = null;
            let audioResult = null;
            let messageResult = null;

            if (video) {
                const checkVideo = await pool.query(
                    "SELECT id FROM final_videos WHERE paquete_id=$1",
                    [id]
                );
                if (checkVideo.rows.length > 0) {
                    return res.status(400).json({ message: "Este paquete ya tiene un video final ❌" });
                }
                videoResult = await pool.query(
                    "INSERT INTO final_videos (paquete_id, ruta_video) VALUES ($1,$2) RETURNING *",
                    [id, video.path]
                );
                await pool.query("UPDATE video_packages SET estado=$1 WHERE id=$2", ["completado", id]);
            }

            if (audio) {
                audioResult = await pool.query(
                    "INSERT INTO messages (paquete_id, usuario_id, rol, mensaje_audio) VALUES ($1,$2,'admin',$3) RETURNING *",
                    [id, req.user.id, audio.path]
                );
            }

            if (message) {
                messageResult = await pool.query(
                    "INSERT INTO messages (paquete_id, usuario_id, rol, mensaje_texto) VALUES ($1,$2,'admin',$3) RETURNING *",
                    [id, req.user.id, message]
                );
            }

            res.status(201).json({
                message: "Video final, audio o mensaje de texto enviados ✅",
                video: videoResult?.rows[0] || null,
                audio: audioResult?.rows[0] || null,
                message: messageResult?.rows[0] || null,
            });
        } catch (error) {
            console.error("uploadFinalVideo:", error);
            res.status(500).json({ message: "Error al subir video, audio o mensaje de texto" });
        }
    };

    const deleteVideoPackage = async (req, res) => {
        try {
            const { id } = req.params;
            await pool.query("DELETE FROM video_packages WHERE id=$1", [id]);
            res.status(200).json({ message: "Paquete eliminado ✅" });
        } catch (error) {
            console.error("deleteVideoPackage:", error);
            res.status(500).json({ message: "Error al eliminar paquete" });
        }
    };

    // ==================== DESCARGAR PAQUETE ====================
    const downloadVideoPackage = async (req, res) => {
        try {
            const { id } = req.params;
            const paquete = await pool.query("SELECT * FROM video_packages WHERE id=$1", [id]);
            if (paquete.rows.length === 0) {
                return res.status(404).json({ message: "Paquete no encontrado" });
            }

            await pool.query("UPDATE video_packages SET estado=$1 WHERE id=$2", ["en_proceso", id]);

            const { logo, mensaje_audio } = paquete.rows[0];
            const videos = await pool.query("SELECT ruta_video FROM uploaded_videos WHERE paquete_id=$1", [id]);
            const finales = await pool.query("SELECT ruta_video FROM final_videos WHERE paquete_id=$1", [id]);

            res.setHeader("Content-Disposition", `attachment; filename=paquete_${id}.zip`);
            res.setHeader("Content-Type", "application/zip");

            const archive = archiver("zip", { zlib: { level: 9 } });
            archive.pipe(res);

            let filesAdded = 0;
            const addFile = (filePath, name) => {
                const absolutePath = path.join(__dirname, "../../", filePath);
                if (fs.existsSync(absolutePath)) {
                    archive.file(absolutePath, { name });
                    filesAdded++;
                }
            };

            if (logo) addFile(logo, `logo${path.extname(logo)}`);
            if (mensaje_audio) addFile(mensaje_audio, `mensaje_audio${path.extname(mensaje_audio)}`);

            videos.rows.forEach((video, i) => {
                addFile(video.ruta_video, `video_subido_${i + 1}${path.extname(video.ruta_video)}`);
            });

            finales.rows.forEach((video, i) => {
                addFile(video.ruta_video, `video_final_${i + 1}${path.extname(video.ruta_video)}`);
            });

            if (filesAdded === 0) {
                res.status(404).json({ message: "No se encontraron archivos para este paquete" });
                return archive.destroy();
            }

            archive.finalize();
        } catch (error) {
            console.error("downloadVideoPackage:", error);
            if (!res.headersSent) {
                res.status(500).json({ message: "Error al descargar paquete" });
            }
        }
    };

    // ==================== MENSAJES ====================
    const getMessagesByPackage = async (req, res) => {
        try {
            const { paqueteId } = req.params;
            const result = await pool.query(
                `SELECT m.*, u.nombre, u.apellidos, u.rol 
                FROM messages m 
                JOIN users u ON m.usuario_id = u.id 
                WHERE paquete_id=$1 ORDER BY fecha_envio ASC`,
                [paqueteId]
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("getMessagesByPackage:", error);
            res.status(500).json({ message: "Error al obtener mensajes" });
        }
    };

    const sendMessageToClient = async (req, res) => {
        try {
            const { paquete_id, mensaje_texto, mensaje_audio } = req.body;
            const adminId = req.user.id;
            const result = await pool.query(
                `INSERT INTO messages (paquete_id, usuario_id, rol, mensaje_texto, mensaje_audio)
                VALUES ($1,$2,'admin',$3,$4) RETURNING *`,
                [paquete_id, adminId, mensaje_texto, mensaje_audio]
            );
            res.status(201).json({ message: "Mensaje enviado ✅", mensaje: result.rows[0] });
        } catch (error) {
            console.error("sendMessageToClient:", error);
            res.status(500).json({ message: "Error al enviar mensaje" });
        }
    };

    // ==================== PAGOS ====================
    const getAllPayments = async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT p.*, u.nombre, u.apellidos, u.email 
                FROM payments p 
                JOIN users u ON p.usuario_id = u.id 
                ORDER BY fecha_pago DESC`
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("getAllPayments:", error);
            res.status(500).json({ message: "Error al obtener pagos" });
        }
    };

    const updatePaymentStatus = async (req, res) => {
        try {
            const { id } = req.params;
            const { estado } = req.body;
            const result = await pool.query(
                "UPDATE payments SET estado=$1 WHERE id=$2 RETURNING *",
                [estado, id]
            );
            res.status(200).json({ message: "Estado de pago actualizado ✅", pago: result.rows[0] });
        } catch (error) {
            console.error("updatePaymentStatus:", error);
            res.status(500).json({ message: "Error al actualizar estado del pago" });
        }
    };

    const getUserPayments = async (req, res) => {
        try {
            const { userId } = req.params;
            const result = await pool.query(
                "SELECT * FROM payments WHERE usuario_id=$1 ORDER BY fecha_pago DESC",
                [userId]
            );
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("getUserPayments:", error);
            res.status(500).json({ message: "Error al obtener pagos del usuario" });
        }
    };

    // ==================== DASHBOARD ====================
    const getDashboardStats = async (req, res) => {
        try {
            const usuarios = await pool.query("SELECT COUNT(*)::int AS total FROM users");

            const planesQuery = await pool.query(
                `SELECT plan, COUNT(*)::int AS total 
                FROM users 
                GROUP BY plan`
            );

            const planes = [
                { plan: "gratis", total: 0 },
                { plan: "pro", total: 0 },
            ];
            planesQuery.rows.forEach(p => {
                const index = planes.findIndex(pl => pl.plan === p.plan);
                if (index !== -1) planes[index].total = p.total;
            });

            const paquetes = await pool.query(
                "SELECT estado, COUNT(*)::int AS total FROM video_packages GROUP BY estado"
            );

            const pagos = await pool.query(
                "SELECT estado, COUNT(*)::int AS total FROM payments GROUP BY estado"
            );

            const ingresos = await pool.query(
                "SELECT COALESCE(SUM(monto),0)::float AS total FROM payments WHERE estado=$1",
                ["completado"]
            );

            res.status(200).json({
                usuarios: usuarios.rows[0].total,
                planes,
                paquetes: paquetes.rows,
                pagos: pagos.rows,
                ingresos: ingresos.rows[0].total,
            });
        } catch (error) {
            console.error("getDashboardStats:", error);
            res.status(500).json({ message: "Error al obtener estadísticas" });
        }
    };

   // ==================== OBTENER VIDEO FINAL ====================
    const getFinalVideo = async (req, res) => {
    try {
        const { id } = req.params; // paquete_id

        const result = await pool.query(
        `SELECT 
            fv.ruta_video,
            vp.mensaje_texto,
            vp.mensaje_audio
        FROM final_videos fv
        LEFT JOIN video_packages vp ON vp.id = fv.paquete_id
        WHERE fv.paquete_id = $1`,
        [id]
        );

        if (result.rows.length === 0) {
        return res.status(200).json({
            final_video_url: null,
            mensaje_texto: null,
            mensaje_audio: null,
        });
        }

        res.status(200).json({
        final_video_url: result.rows[0].ruta_video,
        mensaje_texto: result.rows[0].mensaje_texto,
        mensaje_audio: result.rows[0].mensaje_audio,
        });
    } catch (error) {
        console.error("Admin getFinalVideo:", error);
        res.status(500).json({ message: "Error al obtener video final" });
    }
    };



    module.exports = {
        // USUARIOS
        getAllUsers,
        getUserById,
        updateUser,
        deleteUser,
        getUserStats,

        // PLANES
        getAllPlans,
        createPlan,
        updatePlan,
        deletePlan,
        assignPlanToUser,

        // PAQUETES
        getAllVideoPackages,
        getVideoPackageById,
        updateVideoPackageStatus,
        uploadFinalVideo,
        deleteVideoPackage,
        downloadVideoPackage,

        // MENSAJES
        getMessagesByPackage,
        sendMessageToClient,

        // PAGOS
        getAllPayments,
        updatePaymentStatus,
        getUserPayments,

        // DASHBOARD
        getDashboardStats,

        // VIDEO FINAL
        getFinalVideo
    };
