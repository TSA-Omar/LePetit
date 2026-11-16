const db = require('../config/db');
const { generateToken, verifyToken } = require('../middlewares/authMiddleware');

// Autenticación de usuarios por correo y contraseña
exports.login = async (req, res) => {
    try {
        const { correo, password } = req.body;

        if (!correo || !password) {
            return res.status(400).json({ success: false, message: 'Correo y contraseña requeridos' });
        }

        if (db.isPgConnected()) {
            const result = await db.query(
                'SELECT id, nombre, correo, rol, dni, telefono, direccion, turno, sucursal_asignada_id, nivel_acceso FROM sys_usuarios WHERE LOWER(correo) = LOWER($1) AND password = $2 AND activo = TRUE',
                [correo.trim(), password]
            );

            if (result.rows.length === 0) {
                return res.status(401).json({ success: false, message: 'Credenciales inválidas. Verifique correo y contraseña.' });
            }

            const usuario = result.rows[0];
            const token = generateToken(usuario);

            return res.json({ 
                success: true, 
                message: `Bienvenido(a) ${usuario.nombre}`,
                usuario,
                token,
                source: 'postgresql'
            });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        const user = mock.usuarios.find(u => u.correo.toLowerCase() === correo.toLowerCase().trim() && u.password === password);

        if (!user) {
            return res.status(401).json({ success: false, message: 'Credenciales inválidas. Verifique correo y contraseña.' });
        }

        const { password: _, ...usuarioSinPass } = user;
        const token = generateToken(usuarioSinPass);

        return res.json({
            success: true,
            message: `Bienvenido(a) ${usuarioSinPass.nombre}`,
            usuario: usuarioSinPass,
            token,
            source: 'memory'
        });
    } catch (err) {
        console.error('Error en login:', err);
        return res.status(500).json({ success: false, message: 'Error interno de autenticación' });
    }
};

// Verificar sesión activa
exports.me = async (req, res) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    const token = authHeader.substring(7);
    const user = verifyToken(token);

    if (!user) {
        return res.status(401).json({ success: false, message: 'Sesión inválida o expirada' });
    }

    return res.json({ success: true, usuario: user });
};

// Obtener lista de usuarios para demostración o cambio rápido de rol
exports.getUsuarios = async (req, res) => {
    try {
        if (db.isPgConnected()) {
            const result = await db.query('SELECT id, nombre, correo, rol, turno, sucursal_asignada_id, nivel_acceso FROM sys_usuarios ORDER BY nivel_acceso DESC');
            return res.json({ success: true, data: result.rows });
        }
        const mock = db.getMockDB();
        const data = mock.usuarios.map(({ password, ...u }) => u);
        return res.json({ success: true, data });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error al obtener usuarios' });
    }
};
