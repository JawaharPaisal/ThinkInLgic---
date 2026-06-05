const mongoose = require('mongoose');
const User = require('./models/User');
const connectDB = require('./config/database');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const resetUser = async () => {
    try {
        await connectDB();

        // Find the seeded user (or any text user)
        let user = await User.findOne({ email: /^rl_test_/ }).sort({ createdAt: -1 });

        if (!user) {
            console.log('Test user not found, looking for one to hijack...');
            // Fallback: create one if not found
            user = await User.create({
                userId: `U${Date.now()}`,
                name: 'RL Test Student',
                email: 'test@example.com',
                passwordHash: 'password123',
                role: 'student',
                enrolledCourses: ['C_PROGRAMMING'],
                status: 'active'
            });
            console.log('Created new user test@example.com');
        } else {
            console.log(`Found test user: ${user.email}`);

            // Update email to simple one
            user.email = 'test@example.com';
            user.passwordHash = 'password123'; // Pre-save will hash this

            // Explicitly mark modified for pre-save hook to catch it? 
            // Setting property usually handles it, but let's be safe
            user.markModified('passwordHash');

            await user.save();
            console.log('Updated user to email: test@example.com');
        }

        console.log('Use credentials:');
        console.log('Email: test@example.com');
        console.log('Password: password123');

        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

resetUser();
