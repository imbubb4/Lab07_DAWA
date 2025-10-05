// src/repositories/UserRepository.js
import User from '../models/User.js';

class UserRepository {
  async create(userData) {
    const user = new User(userData);
    return user.save();
  }

  async findByEmail(email) {
    return User.findOne({ email }).populate('roles').exec();
  }

  // 👇 NUEVO: incluye +password (por si en el schema está select:false)
  async findByEmailForAuth(email) {
    return User.findOne({ email })
      .select('+password')          // clave para que bcrypt.compare no reciba undefined
      .populate('roles', 'name')    // trae solo el name del rol (suficiente para el JWT)
      .exec();
  }

  async findById(id) {
    return User.findById(id).populate('roles').exec();
  }

  async updatePassword(id, hashedPassword) {
    return User.findByIdAndUpdate(id, { password: hashedPassword }, { new: true }).exec();
  }

  async getAll() {
    return User.find().populate('roles').exec();
  }
}

export default new UserRepository();
