import jwt from 'jsonwebtoken';
import userRepository from '../repositories/UserRepository.js';

export default async function authenticate(req, res, next) {
    try {
        const header = req.headers.authorization;
        if (!header || !header.startsWith('Bearer '))
            return res.status(401).json({ message: 'No autorizado' });

        const token = header.split(' ')[1];
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            console.error('authenticate: JWT_SECRET no configurada');
            return res.status(500).json({ message: 'Server misconfigured' });
        }

        const payload = jwt.verify(token, secret);

        // Cargar el usuario desde la base para adjuntarlo a req.user
        const user = await userRepository.findById(payload.sub);
        if (!user) return res.status(401).json({ message: 'No autorizado' });

        req.user = user;
        req.userId = String(user._id);
        req.userRoles = (user.roles || []).map(r => r.name || r);
        next();
    } catch (err) {
        console.error('authenticate error:', err);
        return res.status(401).json({ message: 'Token no válido o caducado' });
    }
}
