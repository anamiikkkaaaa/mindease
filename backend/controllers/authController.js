// controllers/authController.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper: sign a JWT and return it
const signToken = (userId) => {
  return jwt.sign(
    { id: userId },           // payload — keep minimal
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Helper: send token in response
const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken(user._id);

  // Remove password from output even though select:false already handles it
  user.password = undefined;

  res.status(statusCode).json({
    success: true,
    token,           // client stores this in localStorage/memory
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
};

// POST /api/auth/signup
const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered. Please log in.',
      });
    }

    // Create user — password gets hashed by the pre-save hook in User.js
    const newUser = await User.create({ name, email, password });

    sendTokenResponse(newUser, 201, res);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Basic validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    // Fetch user WITH password (select: false means we must ask explicitly)
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Compare passwords using bcrypt
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    sendTokenResponse(user, 200, res);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/auth/me  (protected route — requires valid JWT)
const getMe = async (req, res) => {
  // req.user is attached by the protect middleware
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
    },
  });
};

module.exports = { signup, login, getMe };
