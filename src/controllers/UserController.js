import userRepository from '../repositories/UserRepository.js';

class UserController {
  async getAll(req, res, next) {
    try {
      const users = await userRepository.getAll();
      res.json(users);
    } catch (err) { next(err); }
  }

  async getMe(req, res, next) {
    try {
      // si tu authenticate ya setea req.user, úsalo; si no, vuelve a consultar por id
      const user = req.user;
      if (!user) return res.status(401).json({ message: 'No autorizado' });

      const roles = (user.roles || []).map(r => (typeof r === 'string' ? r : r.name));
      res.json({
        id: String(user._id),
        email: user.email,
        name: user.name,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        birthdate: user.birthdate,
        url_profile: user.url_profile,
        address: user.address,
        roles
      });
    } catch (err) { next(err); }
  }
}

export default new UserController();
