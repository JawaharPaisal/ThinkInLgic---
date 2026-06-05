const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Course = require('./models/Course');
const Topic = require('./models/Topic');
const TopicProgress = require('./models/TopicProgress');
const RLRecommendation = require('./models/RLRecommendation');
const rlService = require('./services/rlService');
const connectDB = require('./config/database');

dotenv.config();

const seedRLScenario = async () => {
    try {
        await connectDB();
        console.log('Connected to MongoDB');

        // 1. Create Test User
        const email = `rl_test_${Date.now()}@example.com`;
        const user = await User.create({
            userId: `U${Date.now()}`,
            name: 'RL Test Student',
            email: email,
            passwordHash: 'password123', // Dummy
            role: 'student',
            enrolledCourses: ['C_PROGRAMMING'], // Assuming course exists or will be created
            status: 'active'
        });
        console.log(`Created User: ${user.email} (${user.userId})`);

        // 2. Ensure Course Exists
        let course = await Course.findOne({ courseId: 'C_PROGRAMMING' });
        if (!course) {
            course = await Course.create({
                courseId: 'C_PROGRAMMING',
                courseName: 'C Programming Masterclass',
                description: 'Complete C Programming Course',
                topics: ['INTRO_C', 'VARIABLES', 'LOOPS', 'ARRAYS', 'FUNCTIONS'],
                status: 'active'
            });
            console.log('Created Course: C_PROGRAMMING');
        }

        // 3. Ensure Topics Exist
        const topicsData = [
            { id: 'INTRO_C', name: 'Introduction to C', order: 1 },
            { id: 'VARIABLES', name: 'Variables & Data Types', order: 2 },
            { id: 'LOOPS', name: 'Control Flow & Loops', order: 3 },
            { id: 'ARRAYS', name: 'Arrays', order: 4 },
            { id: 'FUNCTIONS', name: 'Functions', order: 5 }
        ];

        for (const t of topicsData) {
            await Topic.findOneAndUpdate(
                { topicId: t.id },
                {
                    topicId: t.id,
                    topicName: t.name,
                    courseId: 'C_PROGRAMMING',
                    order: t.order,
                    isActive: true
                },
                { upsert: true }
            );
        }
        console.log('Ensured Topics exist');

        // 4. Create History (Simulate completed topics)
        // Complete INTRO_C and VARIABLES with high scores
        await TopicProgress.create({
            userId: user.userId,
            topicId: 'INTRO_C',
            courseId: 'C_PROGRAMMING',
            currentScore: 0.95,
            completed: true
        });
        await TopicProgress.create({
            userId: user.userId,
            topicId: 'VARIABLES',
            courseId: 'C_PROGRAMMING',
            currentScore: 0.88,
            completed: true
        });
        console.log('Created historical progress for INTRO_C and VARIABLES');

        // 5. Generate Recommendation
        console.log('Requesting Recommendation from RL Engine...');
        const recommendation = await rlService.getRecommendation(user.userId, 'C_PROGRAMMING');

        console.log('Recommendation received:', recommendation);

        // 6. Save Recommendation to DB (Simulating what the system should do)
        if (recommendation.recommendedTopicId) {
            await RLRecommendation.create({
                userId: user.userId,
                courseId: 'C_PROGRAMMING',
                stateVector: recommendation.stateVector,
                recommendedTopic: recommendation.recommendedTopicId,
                reason: recommendation.reason,
                qValue: recommendation.qValue,
                confidence: recommendation.confidence,
                isAccepted: false
            });
            console.log('Saved Recommendation to DB');
        } else {
            console.log('No recommendation returned to save.');
        }

        console.log('Setup Complete. Login with:', email);
        process.exit(0);

    } catch (error) {
        console.error('Error in seed script:', error);
        process.exit(1);
    }
};

seedRLScenario();
