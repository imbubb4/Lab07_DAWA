import mongoose from 'mongoose';

const strongPassword = /^(?=.*[A-Z])(?=.*\d)(?=.*[#$%&*@])[A-Za-z\d#$%&*@]{8,}$/;

const UserSchema = new mongoose.Schema({
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
  // Almacenamos el hash aquí; validación de fuerza se ejecuta en AuthService.signUp
  password: { type: String, required: true },
  roles:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'Role' }],
  name:     { type: String },
  // NUEVOS (TAREA)
  lastName:   { type: String, required: true },
  phoneNumber:{ type: String, required: true },
  birthdate:  { type: Date,   required: true },
  url_profile:{ type: String },
  address:    { type: String }
}, { timestamps: true });

UserSchema.virtual('age').get(function(){
  if(!this.birthdate) return null;
  const diff = Date.now() - this.birthdate.getTime();
  const ageDt = new Date(diff);
  return Math.abs(ageDt.getUTCFullYear() - 1970);
});

export default mongoose.model('User', UserSchema);
