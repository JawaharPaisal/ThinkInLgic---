const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const connectDB = require('./config/database');

// Load env vars
dotenv.config();

const seedUsers = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        const usersToSeed = [
            {
                name: 'Admin User',
                email: 'admin@thinkinlogic.com',
                passwordHash: 'admin123', // Will be hashed by pre-save hook
                role: 'admin',
                college: 'ThinkInLogic HQ',
                department: 'Administration',
                year: 1,
                authProvider: 'local',
                status: 'active'
            },
            {
                name: 'Mentor User',
                email: 'mentor@thinkinlogic.com',
                passwordHash: 'mentor123', // Will be hashed by pre-save hook
                role: 'mentor',
                college: 'ThinkInLogic HQ',
                department: 'Mentorship',
                year: 1,
                authProvider: 'local',
                status: 'active'
            }
        ];

        for (const userData of usersToSeed) {
            const userExists = await User.findOne({ email: userData.email });

            if (userExists) {
                console.log(`User ${userData.email} already exists`);
                continue;
            }

            // Note: We are passing passwordHash (plain text) which our modified model/controller logic 
            // usually expects as 'password' in the controller, but here we are interacting directly with the model.
            // Wait, the model pre-save hook checks: if (this.isModified('passwordHash') && this.passwordHash && !this.passwordHash.startsWith('$2a$'))
            // So passing plain text to passwordHash field works perfectly as long as we save it.

            await User.create(userData);
            console.log(`Created user: ${userData.email} (${userData.role})`);
        }

        console.log('Seeding completed');
        process.exit(0);

    } catch (error) {
        console.error(`Error seeding users: ${error.message}`);
        process.exit(1);
    }
};

seedUsers();
