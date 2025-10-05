// src/services/AuthService.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import userRepository from '../repositories/UserRepository.js';
import roleRepository from '../repositories/RoleRepository.js'; // (lo sigues usando en signUp)
// Read runtime config lazily to fail-fast with helpful errors
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1h';

function getJwtSecret() {
  const s = process.env.JWT_SECRET;
  if (!s) {
    const e = new Error('JWT_SECRET no está configurada en el entorno');
    e.status = 500;
    throw e;
  }
  return s;
}

class AuthService {
  // misma regla que estaba en el schema: al validar aquí usamos la contraseña en claro
  static strongPassword = /^(?=.*[A-Z])(?=.*\d)(?=.*[#$%&*@])[A-Za-z\d#$%&*@]{8,}$/;

  async signUp(payload) {
    const { email, password, name, lastName, phoneNumber, birthdate, url_profile, address } = payload;

    const existing = await userRepository.findByEmail(email);
    if (existing) { const e = new Error('El email ya está en uso'); e.status = 400; throw e; }

    // validar formato de password en texto plano antes de hashear
    if (!AuthService.strongPassword.test(password || '')) {
      const e = new Error('Password débil: min 8, 1 mayúscula, 1 dígito y 1 especial (#$%&*@).');
      e.status = 400;
      throw e;
    }

    const hashed = await bcrypt.hash(password, parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10));

    // role(s) por nombre → IDs (usando seedRoles)
    const input = Array.isArray(payload.roles ?? payload.role)
      ? (payload.roles ?? payload.role)
      : [payload.role ?? 'user'];

    const roleIds = [];
    for (const rName of input) {
      const r = await roleRepository.findByName(rName);
      if (!r) { const e = new Error(`Rol no encontrado: ${rName}`); e.status = 400; throw e; }
      roleIds.push(r._id);
    }

    const user = await userRepository.create({
      email, password: hashed, name, lastName, phoneNumber,
      birthdate, url_profile, address, roles: roleIds
    });

    return { id: user._id, email: user.email, name: user.name };
  }

  async signIn({ email, password }) {
    // ✅ ahora sí trae password + roles poblados
        try {
          // ahora sí trae password + roles poblados
          const user = await userRepository.findByEmailForAuth(email);
          if (!user) { const e = new Error('Credenciales inválidas'); e.status = 401; throw e; }

          const ok = await bcrypt.compare(password, user.password || '');
          if (!ok) { const e = new Error('Credenciales inválidas'); e.status = 401; throw e; }

          const roles = (user.roles || []).map(r => r?.name ?? r);

          // Ensure we have a JWT secret at the time of signing
          const secret = getJwtSecret();
          const token = jwt.sign({ sub: String(user._id), roles }, secret, { expiresIn: jwtExpiresIn });

          return { token };
        } catch (err) {
          // If the error already has a status, rethrow it. Otherwise, wrap as 500.
          if (err && err.status) throw err;
          console.error('AuthService.signIn unexpected error:', err);
          const e = new Error('Error interno al iniciar sesión');
          e.status = 500;
          throw e;
        }
  }
}

export default new AuthService();
