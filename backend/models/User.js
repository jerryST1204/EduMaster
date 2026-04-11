const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'instructor', 'admin'], default: 'student' },
  purchased_courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
