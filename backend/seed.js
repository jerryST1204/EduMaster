const mongoose = require('mongoose');
const User = require('./models/User');
const Category = require('./models/Category');
const Course = require('./models/Course');
const Review = require('./models/Review');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/elearning_db';

const seedData = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding data...');

    await User.deleteMany({});
    await Category.deleteMany({});
    await Course.deleteMany({});
    await Review.deleteMany({});

    // Create categories
    const categoriesData = [
      { name: 'Web Development', slug: 'web-development', description: 'Lập trình web với các công nghệ mới nhất' },
      { name: 'Data Science', slug: 'data-science', description: 'Khoa học dữ liệu và AI' },
      { name: 'Mobile App', slug: 'mobile-app', description: 'Phát triển ứng dụng di động iOS/Android' },
      { name: 'Cloud Computing', slug: 'cloud-computing', description: 'Hệ thống điện toán đám mây' }
    ];
    const categories = await Category.insertMany(categoriesData);

    // Create instructors
    const instructorsData = [
      { name: 'Nguyễn Văn A', email: 'nva@example.com', password: 'hash', role: 'instructor' },
      { name: 'Trần Thị B', email: 'ttb@example.com', password: 'hash', role: 'instructor' },
      { name: 'Lê Hoàng C', email: 'lhc@example.com', password: 'hash', role: 'instructor' }
    ];
    const instructors = await User.insertMany(instructorsData);

    // Generate ~20 courses
    const coursesToCreate = [];
    for (let i = 1; i <= 21; i++) {
      const category = categories[i % categories.length];
      const instructor = instructors[i % instructors.length];
      
      coursesToCreate.push({
        title: `Khóa học ${category.name} toàn tập - Tập ${i}`,
        price: Math.floor(Math.random() * 50) + 19.99,
        category_id: category._id,
        instructor_id: instructor._id,
        status: Math.random() > 0.1 ? 'published' : 'draft', // 90% published
        lessons: [
          { title: 'Giới thiệu tổng quan', duration: 10 + (i % 5), order: 1 },
          { title: 'Cài đặt môi trường', duration: 20 + (i % 5), order: 2 },
          { title: 'Thực hành dự án thực tế', duration: 45 + (i % 5), order: 3 },
          { title: 'Tổng kết khóa học', duration: 15, order: 4 }
        ]
      });
    }

    await Course.insertMany(coursesToCreate);
    console.log('Successfully seeded 21 courses!');

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedData();
