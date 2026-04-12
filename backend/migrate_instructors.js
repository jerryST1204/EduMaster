require('dotenv').config();
const mongoose = require('mongoose');
require('./models/User');
require('./models/Course');
require('./models/Instructor');

async function migrate() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/elearning_db';
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const User = mongoose.model('User');
  const Course = mongoose.model('Course');
  const Instructor = mongoose.model('Instructor');

  const courses = await Course.find();
  let updatedCount = 0;

  for (let course of courses) {
    // Current instructor_id could be a User ObjectId or already an Instructor ObjectId
    // Try to find the user
    const user = await User.findById(course.instructor_id);
    if (user) {
      // Find if an instructor with this email already exists
      let instructor = await Instructor.findOne({ email: user.email });
      if (!instructor) {
        instructor = await Instructor.create({
          name: user.name,
          email: user.email,
          bio: `Xin chào, tôi là ${user.name}. Tôi luôn hy vọng mang đến những bài giảng chất lượng và dễ hiểu nhất.`,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random&size=128`,
          expertise: 'Giảng viên cấp cao'
        });
        console.log(`Created new Instructor: ${instructor.name}`);
      }
      
      // Update course's instructor_id to point to the new Instructor document
      course.instructor_id = instructor._id;
      await course.save();
      updatedCount++;
    } else {
      // If user not found, maybe it's already an Instructor?
      const instructorCheck = await Instructor.findById(course.instructor_id);
      if (!instructorCheck) {
        console.log(`Warning: Course ${course.title} has invalid instructor_id`);
      }
    }
  }

  console.log(`Migration complete. Updated ${updatedCount} courses.`);
  process.exit(0);
}

migrate().catch(console.error);
