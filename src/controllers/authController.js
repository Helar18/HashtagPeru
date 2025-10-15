// ==================== authController.js ====================

const pool = require('../../models/bd'); // conexión a PostgreSQL
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

// ==================== Registro ====================
const register = async (req, res) => {
    try {
        const { nombre, apellidos, email, numero, password, rol } = req.body;

        // Revisar si el email ya existe
        const usuarioExistente = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (usuarioExistente.rows.length > 0) {
            return res.status(400).json({ message: 'El email ya está registrado' });
        }

        // Encriptar contraseña
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Asignar rol y plan
        let rolAsignado = rol === 'admin' ? 'admin' : 'cliente';
        let planAsignado = rolAsignado === 'cliente' ? 'gratis' : null; // admin no recibe plan por defecto

        // Insertar usuario
        const nuevoUsuario = await pool.query(
            `INSERT INTO users (nombre, apellidos, email, numero, password, rol, plan)
             VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, nombre, apellidos, email, numero, plan, rol`,
            [nombre, apellidos, email, numero, passwordHash, rolAsignado, planAsignado]
        );

        const user = nuevoUsuario.rows[0];

        // Generar token
        const token = jwt.sign(
            { id: user.id, email: user.email, rol: user.rol, plan: user.plan },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: rolAsignado === 'cliente'
                ? 'Registro exitoso, plan gratis activado ✅'
                : 'Registro de admin exitoso ✅',
            user,
            token
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en el registro' });
    }
};

// ==================== Login ====================
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const usuario = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (usuario.rows.length === 0) {
            return res.status(400).json({ message: 'Email o contraseña incorrectos' });
        }

        const user = usuario.rows[0];

        // Comparar contraseña
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Email o contraseña incorrectos' });
        }

        // Generar token
        const token = jwt.sign(
            { id: user.id, email: user.email, rol: user.rol, plan: user.plan },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(200).json({
            message: 'Login exitoso ✅',
            user: {
                id: user.id,
                nombre: user.nombre,
                apellidos: user.apellidos,
                email: user.email,
                numero: user.numero,
                rol: user.rol,
                plan: user.plan
            },
            token
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en el login' });
    }
};

// ==================== Verificar si ya existe admin ====================
const checkAdminExists = async (req, res) => {
    try {
        const result = await pool.query("SELECT COUNT(*) FROM users WHERE rol = 'admin'");
        const count = parseInt(result.rows[0].count, 10);
        res.json({ exists: count > 0 });
    } catch (error) {
        console.error("Error al verificar admin:", error);
        res.status(500).json({ message: 'Error en el servidor' });
    }
};

module.exports = { register, login, checkAdminExists };
