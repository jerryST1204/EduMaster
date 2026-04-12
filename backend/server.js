const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Register all models globally
require('./models/User');
require('./models/Category');
require('./models/Course');
require('./models/Review');
require('./models/Instructor');

const app = express();
app.use(express.json());
app.use(cors());

// Login API
app.post('/api/login', async (req, res) => {
  try {
    const User = require('./models/User');
    const { email, password } = req.body;
    const user = await User.findOne({ email, password });
    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: 'Sai tài khoản hoặc mật khẩu' });
    }
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// Register API
app.post('/api/register', async (req, res) => {
  try {
    const User = require('./models/User');
    const { name, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email này đã được đăng ký' });
    }
    const user = await User.create({ name, email, password, role: 'student' });
    res.status(201).json(user);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Categories
app.get('/api/categories', async (req, res) => {
  try {
    const Category = require('./models/Category');
    const categories = await Category.find();
    res.json(categories);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// Populatable courses with rating
app.get('/api/courses', async (req, res) => {
  try {
    const Course = mongoose.model('Course');
    const Review = mongoose.model('Review');
    
      let courses = await Course.find()
        .populate('category_id', 'name slug')
        .populate('instructor_id', 'name email avatar bio expertise rating students_count')
        .lean();
      
    // Fetch average review for courses
    for (let course of courses) {
      const reviews = await Review.find({ course_id: course._id });
      if (reviews.length > 0) {
        const sum = reviews.reduce((a, b) => a + b.rating, 0);
        course.rating = +(sum / reviews.length).toFixed(1);
        course.reviewCount = reviews.length;
      } else {
        course.rating = +(Math.random() * (5 - 3.5) + 3.5).toFixed(1); 
        course.reviewCount = Math.floor(Math.random() * 200) + 10;
      }
    }
    
    res.json(courses);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// Get reviews for a course
app.get('/api/reviews/:courseId', async (req, res) => {
  try {
    const Review = mongoose.model('Review');
    const reviews = await Review.find({ course_id: req.params.courseId })
      .populate('user_id', 'name')
      .sort({ created_at: -1 });
    res.json(reviews);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a review
app.post('/api/reviews', async (req, res) => {
  try {
    const Review = mongoose.model('Review');
    const { course_id, user_id, rating, comment } = req.body;
    
    // Allow users to submit multiple reviews
    // const existing = await Review.findOne({ course_id, user_id });
    // if(existing) return res.status(400).json({ error: 'Bạn đã đánh giá khóa học này rồi!' });

    const review = await Review.create({ course_id, user_id, rating, comment });
    await review.populate('user_id', 'name');
    res.status(201).json(review);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// Checkout Cart
app.post('/api/checkout', async (req, res) => {
  try {
    const User = mongoose.model('User');
    const { user_id, course_ids } = req.body;
    await User.findByIdAndUpdate(user_id, {
      $addToSet: { purchased_courses: { $each: course_ids } }
    });
    res.json({ message: 'Thanh toán thành công' });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// Get My Courses
app.get('/api/my-courses/:userId', async (req, res) => {
  try {
    const User = mongoose.model('User');
    const Course = mongoose.model('Course'); // Make sure Course is registered
    const user = await User.findById(req.params.userId).populate({
      path: 'purchased_courses',
      populate: { path: 'instructor_id', select: 'name email avatar bio expertise rating students_count' }
    });
    res.json(user.purchased_courses || []);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/elearning_db';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB elearning_db');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => console.error('MongoDB connection error:', err));
