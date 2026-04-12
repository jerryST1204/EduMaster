const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  duration: { type: Number },
  video_url: { type: String },
  order: { type: Number }
});

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true },
  category_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  instructor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Instructor', required: true },
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  lessons: [lessonSchema],
  created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Course', courseSchema);
