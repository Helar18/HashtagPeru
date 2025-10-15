    const multer = require("multer");
    const path = require("path");
    const fs = require("fs");

    // Crear carpeta si no existe
    const ensureDirectoryExists = (dir) => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    };

    // Configuración de almacenamiento
    const storage = multer.diskStorage({
        destination: (req, file, cb) => {
            let folder = "uploads/otros";
            if (file.mimetype.startsWith("video/")) folder = "uploads/videos";
            else if (file.mimetype.startsWith("audio/")) folder = "uploads/audios";
            else if (file.mimetype.startsWith("image/")) folder = "uploads/imagenes";

            ensureDirectoryExists(folder);
            cb(null, folder);
        },
        filename: (req, file, cb) => {
            const timestamp = Date.now();
            const random = Math.floor(Math.random() * 1e9);
            const cleanName = file.originalname
                .replace(/\s+/g, "_")
                .replace(/[^a-zA-Z0-9_\-\.]/g, "");
            cb(null, `${file.fieldname}-${timestamp}-${random}-${cleanName}`);
        },
    });

    // Filtro más flexible
    const fileFilter = (req, file, cb) => {
        const allowedTypes = [
            "video/mp4",
            "video/mkv",
            "video/avi",
            "video/mov",
            "audio/webm",
            "audio/ogg",
            "audio/mpeg", // ✅ MP3 permitido
            "image/png",
            "image/jpeg"
        ];
        if (allowedTypes.includes(file.mimetype)) cb(null, true);
        else cb(new Error(`Tipo de archivo no permitido (${file.mimetype}).`), false);
    };

    const uploadFinal = multer({
        storage,
        fileFilter,
        limits: { fileSize: 1024 * 1024 * 500 }, // 500MB
    });

    module.exports = uploadFinal;
