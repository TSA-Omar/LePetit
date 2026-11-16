// ====================================================================
// LEPETIT - MIDDLEWARE DE CONTROL DE ACCESOS Y AUTENTICACIÓN (RBAC)
// Niveles de acceso: 1 = Cliente, 2 = Vendedor / Encargado, 3 = Admin
// ====================================================================

const SECRET_KEY = process.env.JWT_SECRET || 'lepetit_secret_key_2026_utp';

// Generador de Token de Sesión seguro
function generateToken(user) {
    const payload = {
        id: user.id,
        nombre: user.nombre,
        correo: user.correo,
        rol: user.rol,
        nivel_acceso: user.nivel_acceso,
        sucursal_asignada_id: user.sucursal_asignada_id,
        exp: Date.now() + (24 * 60 * 60 * 1000) // 24 horas
    };
    return Buffer.from(JSON.stringify(payload)).toString('base64');
}

// Validador de Token
function verifyToken(token) {
    try {
        if (!token) return null;
        const decoded = JSON.parse(Buffer.from(token, 'base64').toString('utf-8'));
        if (decoded.exp && decoded.exp < Date.now()) {
            return null; // Token expirado
        }
        return decoded;
    } catch (e) {
        return null;
    }
}

// Middleware para verificar autenticación y nivel de acceso
function requireAuth(minLevel = 1, allowedRoles = []) {
    return (req, res, next) => {
        const authHeader = req.headers['authorization'];
        let token = null;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.substring(7);
        } else if (req.query.token) {
            token = req.query.token;
        }

        const user = verifyToken(token);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'No autenticado. Por favor inicie sesión para acceder a esta función.',
                code: 'UNAUTHORIZED'
            });
        }

        // Validar nivel de acceso
        if (user.nivel_acceso < minLevel) {
            return res.status(403).json({
                success: false,
                message: 'Acceso denegado: Su rol no cuenta con los privilegios suficientes para este recurso.',
                code: 'FORBIDDEN',
                required_level: minLevel,
                user_level: user.nivel_acceso
            });
        }

        // Validar roles específicos si se definieron
        if (allowedRoles.length > 0 && !allowedRoles.includes(user.rol)) {
            return res.status(403).json({
                success: false,
                message: `Acceso restringido a los roles: ${allowedRoles.join(', ')}`,
                code: 'ROLE_NOT_ALLOWED'
            });
        }

        req.user = user;
        next();
    };
}

module.exports = {
    generateToken,
    verifyToken,
    requireAuth
};
