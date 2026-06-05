const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const passport = require('passport');
const { auth } = require('../middleware/auth');

// Email/Password Authentication
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/change-password', auth, authController.changePassword);
router.get('/oidc/start', authController.oidcStart);
router.get('/oidc/callback', authController.oidcCallback);

// Google OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/google/callback', 
  passport.authenticate('google', { session: false }),
  authController.googleCallback
);

// Get current user (protected route)
router.get('/me', auth, authController.getMe);
router.post('/logout', auth, authController.logout);

module.exports = router;

