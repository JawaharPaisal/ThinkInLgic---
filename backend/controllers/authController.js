const User = require('../models/User');
const Organization = require('../models/Organization');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const fs = require('fs'); // Added for debug logging
const ActivityLog = require('../models/ActivityLog');
const { Issuer, generators } = require('openid-client');

const oidcStateStore = new Map();

const getOidcClient = async (organization) => {
  const issuer = await Issuer.discover(organization.oidcIssuerUrl);
  const redirectUri = `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/auth/oidc/callback`;
  return new issuer.Client({
    client_id: organization.oidcClientId,
    client_secret: organization.oidcClientSecret,
    redirect_uris: [redirectUri],
    response_types: ['code']
  });
};

const getOidcScope = (organization) => {
  if (organization.oidcScopes && organization.oidcScopes.length) {
    return organization.oidcScopes.join(' ');
  }
  return 'openid email profile';
};

// Configure Google OAuth Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback'
  },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
          user = await User.findOne({ email: profile.emails[0].value });
          if (user) {
            user.googleId = profile.id;
            user.authProvider = 'google';
            await user.save();
          } else {
            const emailValue = profile.emails[0].value;
            const domain = emailValue.split('@')[1]?.toLowerCase();
            let organizationId;
            if (domain) {
              const org = await Organization.findOne({ domains: domain, status: 'active' });
              organizationId = org?.organizationId;
            }

            user = await User.create({
              googleId: profile.id,
              email: emailValue,
              name: profile.displayName,
              role: 'student',
              authProvider: 'google',
              organizationId
            });
          }
        }

        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    }));
}

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

exports.register = async (req, res) => {
  try {
    const { email, password, name, role, college, department, year, organizationId } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create user
    // Note: We pass 'password' to the passwordHash field. 
    // The User model pre-save hook will hash it.
    let resolvedOrganizationId = organizationId ? organizationId.toUpperCase() : undefined;
    if (!resolvedOrganizationId && email) {
      const domain = email.split('@')[1]?.toLowerCase();
      if (domain) {
        const org = await Organization.findOne({ domains: domain, status: 'active' });
        if (org) {
          resolvedOrganizationId = org.organizationId;
        }
      }
    }

    const user = await User.create({
      email,
      passwordHash: password,
      name,
      role: role || 'student',
      college,
      department,
      year,
      organizationId: resolvedOrganizationId,
      authProvider: 'local',
      status: 'active'
    });

    const token = generateToken(user.userId || user._id.toString());

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        college: user.college,
        department: user.department,
        year: user.year,
        organizationId: user.organizationId
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.login = async (req, res) => {
  const log = (msg) => fs.appendFileSync('login.log', `${new Date().toISOString()} - ${msg}\n`);
  try {
    const { email, password } = req.body;
    log(`Login attempt: ${email}`);
    log(`Body keys: ${Object.keys(req.body).join(', ')}`);

    // Find user
    const user = await User.findOne({ email, status: 'active' });
    if (!user) {
      log('User not found or not active');
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    log(`User found: ${user.email}, Role: ${user.role}, AuthProvider: ${user.authProvider}`);

    // Check password
    if (user.authProvider === 'google') {
      log('Fail: User is Google auth');
      return res.status(401).json({ message: 'Please use Google OAuth to login' });
    }

    if (!user.passwordHash) {
      log('Fail: Password hash missing');
      return res.status(401).json({ message: 'Password not set. Please use Google OAuth or reset password.' });
    }

    const isMatch = await user.comparePassword(password);
    log(`Password match result: ${isMatch}`);

    if (!isMatch) {
      log('Fail: Password mismatch');
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user.userId || user._id.toString());
    log('Login successful');

    await ActivityLog.create({
      userId: user.userId,
      action: 'LOGIN',
      resourceType: 'system',
      organizationId: user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        college: user.college,
        department: user.department,
        year: user.year,
        organizationId: user.organizationId,
        groups: user.groups,
        enrolledCourses: user.enrolledCourses,
        mustChangePassword: user.mustChangePassword
      }
    });
  } catch (error) {
    log(`Login error: ${error.message}`);
    console.error('[DEBUG] Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.googleCallback = async (req, res) => {
  try {
    const user = req.user;
    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user.userId || user._id.toString());

    await ActivityLog.create({
      userId: user.userId,
      action: 'LOGIN',
      resourceType: 'system',
      organizationId: user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    // Redirect to frontend with token
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback?token=${token}`);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findOne({ userId: req.user.userId || req.user._id.toString() })
      .select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        college: user.college,
        department: user.department,
        year: user.year,
        organizationId: user.organizationId,
        groups: user.groups,
        enrolledCourses: user.enrolledCourses,
        status: user.status,
        lastLogin: user.lastLogin,
        mustChangePassword: user.mustChangePassword
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    const user = req.user;
    if (user.authProvider !== 'local') {
      return res.status(400).json({ message: 'Password change is only available for local accounts' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.passwordHash = newPassword;
    user.mustChangePassword = false;
    await user.save();

    res.json({
      message: 'Password updated successfully',
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        mustChangePassword: user.mustChangePassword
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.logout = async (req, res) => {
  try {
    await ActivityLog.create({
      userId: req.user.userId,
      action: 'LOGOUT',
      resourceType: 'system',
      organizationId: req.user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    res.json({ message: 'Logged out' });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.oidcStart = async (req, res) => {
  try {
    const { organizationId } = req.query;
    if (!organizationId) {
      return res.status(400).json({ message: 'organizationId is required' });
    }

    const organization = await Organization.findOne({
      organizationId: organizationId.toUpperCase(),
      status: 'active',
      oidcEnabled: true
    });
    if (!organization || !organization.oidcIssuerUrl || !organization.oidcClientId) {
      return res.status(404).json({ message: 'OIDC not configured for organization' });
    }

    const client = await getOidcClient(organization);
    const codeVerifier = generators.codeVerifier();
    const codeChallenge = generators.codeChallenge(codeVerifier);
    const state = generators.state();
    const nonce = generators.nonce();

    oidcStateStore.set(state, {
      organizationId: organization.organizationId,
      codeVerifier,
      nonce,
      createdAt: Date.now()
    });

    const authorizationUrl = client.authorizationUrl({
      scope: getOidcScope(organization),
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    });

    res.redirect(authorizationUrl);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.oidcCallback = async (req, res) => {
  try {
    const { state } = req.query;
    const stored = oidcStateStore.get(state);
    if (!stored) {
      return res.status(400).json({ message: 'Invalid OIDC state' });
    }
    oidcStateStore.delete(state);

    const organization = await Organization.findOne({
      organizationId: stored.organizationId,
      status: 'active',
      oidcEnabled: true
    });
    if (!organization) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    const redirectUri = `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/auth/oidc/callback`;
    const client = await getOidcClient(organization);
    const tokenSet = await client.callback(redirectUri, req.query, {
      code_verifier: stored.codeVerifier,
      nonce: stored.nonce
    });

    const claims = tokenSet.claims();
    const email = claims.email || claims.preferred_username;
    const name = claims.name
      || [claims.given_name, claims.family_name].filter(Boolean).join(' ')
      || email;

    if (!email || !claims.sub) {
      return res.status(400).json({ message: 'OIDC profile missing required claims' });
    }

    let user = await User.findOne({
      oidcIssuer: organization.oidcIssuerUrl,
      oidcSubject: claims.sub
    });

    if (!user) {
      user = await User.findOne({ email });
    }

    if (!user) {
      user = await User.create({
        email,
        name,
        role: 'student',
        authProvider: 'oidc',
        oidcIssuer: organization.oidcIssuerUrl,
        oidcSubject: claims.sub,
        organizationId: organization.organizationId,
        status: 'active'
      });
    } else {
      user.oidcIssuer = organization.oidcIssuerUrl;
      user.oidcSubject = claims.sub;
      user.authProvider = user.authProvider === 'local' ? 'oidc' : user.authProvider;
      if (!user.organizationId) {
        user.organizationId = organization.organizationId;
      }
      await user.save();
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user.userId || user._id.toString());

    await ActivityLog.create({
      userId: user.userId,
      action: 'LOGIN',
      resourceType: 'system',
      organizationId: user.organizationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback?token=${token}`);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};
