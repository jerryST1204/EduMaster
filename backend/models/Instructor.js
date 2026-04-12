const mongoose = require('mongoose');

const instructorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  bio: { type: String, default: "Chào các bạn, tôi là một giảng viên đam mê truyền đạt kiến thức giúp học viên khai phá tiềm năng bản thân." },
  expertise: { type: String, default: "Chuyên gia đào tạo" },
  avatar: { type: String },
  rating: { type: Number, default: 4.8 },
  students_count: { type: Number, default: 1205 },
  created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Instructor', instructorSchema);
