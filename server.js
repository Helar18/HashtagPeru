// ==================== server.js ====================
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const os = require('os');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// ==================== MIDDLEWARES ====================
app.use(cors());           // Habilita CORS para que el frontend pueda consumir la API
app.use(express.json());   // Permite parsear JSON en requests

// ==================== SERVIR ARCHIVOS ESTÁTICOS ====================
// Esto hace que la carpeta "uploads" sea accesible públicamente
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ==================== RUTAS ====================
// Rutas de autenticación (registro, login)
const authRoutes = require('./src/routes/authRoutes');
app.use('/api/auth', authRoutes);

// Rutas del cliente (perfil, planes, paquetes de video, mensajes)
const clientRoutes = require('./src/routes/clientRoutes');
app.use('/api/client', clientRoutes);

// Rutas del administrador (usuarios, planes, paquetes, mensajes, pagos, dashboard)
const adminRoutes = require('./src/routes/adminRoutes');
app.use('/api/admin', adminRoutes);

// Rutas públicas (planes, etc.)
const publicRoutes = require('./src/routes/publicRoutes');
app.use('/api/public', publicRoutes);

// ==================== RUTA DE PRUEBA ====================
app.get('/', (req, res) => {
    res.send('Servidor EditFlow funcionando correctamente ✅');
});

// ==================== MANEJO DE RUTAS NO ENCONTRADAS ====================
app.use((req, res, next) => {
    res.status(404).json({ message: 'Ruta no encontrada' });
});

// ==================== MANEJO GLOBAL DE ERRORES ====================
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).json({ message: 'Ocurrió un error en el servidor', error: err.message });
});

// ==================== OBTENER IP LOCAL ====================
const networkInterfaces = os.networkInterfaces();
let localIp = 'localhost';

for (const name of Object.keys(networkInterfaces)) {
    for (const net of networkInterfaces[name]) {
        if (net.family === 'IPv4' && !net.internal) {
            localIp = net.address;
        }
    }
}

// ==================== INICIAR SERVIDOR ====================
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor corriendo en http://${localIp}:${PORT}`);
});
