import bcrypt from 'bcrypt';
import roleRepository from '../repositories/RoleRepository.js';
import userRepository from '../repositories/UserRepository.js';

export default async function seedUsers() {
  const adminEmail = 'admin@lab.com';
  const existing = await userRepository.findByEmail(adminEmail);
  if (existing) return;

  const adminRole = await roleRepository.findByName('admin') || await roleRepository.create({ name:'admin' });
  const hashed = await bcrypt.hash('Admin123*', parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '10', 10));

  await userRepository.create({
    email: adminEmail,
    password: hashed,
    roles: [adminRole._id],
    name: 'Admin', lastName: 'Seed',
    phoneNumber: '999999999',
    birthdate: new Date('1990-01-01'),
    url_profile: '', address: 'Lima'
  });

  console.log('Seeded admin:', adminEmail);
}
