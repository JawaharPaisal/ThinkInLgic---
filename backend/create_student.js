const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const connectDB = require('./config/database');

dotenv.config();

const createStudent = async () => {
    try {
        await connectDB();

        const studentData = {
            name: 'Test Student',
            email: `student_${Date.now()}@test.com`,
            passwordHash: 'student123',
            role: 'student',
            college: 'Test College',
            department: 'CS',
            year: 2,
            authProvider: 'local',
            status: 'active'
        };

        const student = await User.create(studentData);
        console.log(`Created student: ${student.email} (userId: ${student.userId}, _id: ${student._id})`);

        process.exit(0);
    } catch (error) {
        console.error('Error creating student:', error.message);
        process.exit(1);
    }
};

createStudent();
