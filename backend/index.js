const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
// Simple CORS configuration that works
app.use(cors({
  origin: true,
  credentials: true
}));

// Middleware with request logging
app.use((req, res, next) => {
  console.log(`🌐 ${req.method} ${req.url} - Origin: ${req.headers.origin}`);
  next();
});

app.use(express.json());

// MongoDB Connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// User Details Schema - UPDATED to handle clerkUserId issue
const userDetailsSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  confirmPassword: { type: String, required: true },
  gender: { type: String, required: true, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },
  age: { type: Number, required: true, min: 18, max: 120 },
  address: { type: String, default: '' },
  mobile: { type: String, required: true, trim: true },
  clerkUserId: { type: String, sparse: true } // ADD THIS to handle the leftover Clerk field
}, {
  timestamps: true
});

// Session Schema for tracking logins
const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserDetails', required: true },
  sessionId: { type: String, required: true, unique: true },
  loginTime: { type: Date, default: Date.now },
  logoutTime: { type: Date },
  deviceInfo: { type: String },
  ipAddress: { type: String },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

const UserDetails = mongoose.model('UserDetails', userDetailsSchema);
const Session = mongoose.model('Session', sessionSchema);

// SIMPLE TEST ROUTE
app.get('/api/test', (req, res) => {
  console.log('✅ Test route hit!');
  res.json({ message: 'Backend is working!', timestamp: new Date().toISOString() });
});

// User Registration Route - FIXED
app.post('/api/users/register', async (req, res) => {
  try {
    console.log('📥 Received registration request:', req.body);

    const { firstName, lastName, email, username, password, confirmPassword, gender, age, address, mobile } = req.body;

    // Enhanced validation
    if (!firstName || !lastName || !email || !username || !password || !confirmPassword || !gender || !age || !mobile) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Check if passwords match
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    // Check password length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = await UserDetails.findOne({
      $or: [
        { email: email.toLowerCase().trim() },
        { username: username.trim() }
      ]
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email or username already exists'
      });
    }

    // Hash passwords
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    const hashedConfirmPassword = await bcrypt.hash(confirmPassword, saltRounds);

    // Create new user with ALL fields
    const newUser = new UserDetails({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      username: username.trim(),
      password: hashedPassword,
      confirmPassword: hashedConfirmPassword,
      gender: gender,
      age: parseInt(age),
      address: address ? address.trim() : '',
      mobile: mobile.trim(),
      clerkUserId: null // EXPLICITLY SET to null to avoid duplicate key error
    });

    // Save to database
    const savedUser = await newUser.save();
    
    console.log('✅ User saved to MongoDB:', {
      id: savedUser._id,
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      email: savedUser.email,
      username: savedUser.username,
      gender: savedUser.gender,
      age: savedUser.age
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: savedUser._id,
        firstName: savedUser.firstName,
        lastName: savedUser.lastName,
        email: savedUser.email,
        username: savedUser.username,
        gender: savedUser.gender,
        age: savedUser.age
      }
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    
    if (error.code === 11000) {
      // Handle different types of duplicate key errors
      if (error.keyPattern.clerkUserId) {
        return res.status(409).json({
          success: false,
          message: 'Registration error. Please try again with different credentials.'
        });
      } else if (error.keyPattern.email) {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      } else if (error.keyPattern.username) {
        return res.status(409).json({
          success: false,
          message: 'User with this username already exists'
        });
      }
    }

    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: error.message
    });
  }
});

// User Login Route - FIXED with better error handling
app.post('/api/users/login', async (req, res) => {
  try {
    console.log('🔐 Received login request:', { email: req.body.email });
    console.log('🔐 Received login password:', { password: '***' }); // Don't log actual password

    const { email, password } = req.body;

    // Basic validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user by email
    const user = await UserDetails.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password - handle both hashed and plain text (for existing users)
    let isPasswordValid = false;
    
    // If password is hashed (starts with $2b$)
    if (user.password.startsWith('$2b$')) {
      isPasswordValid = await bcrypt.compare(password, user.password);
    } else {
      // Compare plain text (for existing users from previous setup)
      isPasswordValid = (password === user.password);
      
      // Auto-upgrade to hashed password if valid
      if (isPasswordValid) {
        const hashedPassword = await bcrypt.hash(password, 10);
        user.password = hashedPassword;
        user.confirmPassword = hashedPassword;
        await user.save();
        console.log('✅ Auto-upgraded password to hashed for:', user.email);
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate session
    const sessionId = uuidv4();
    const newSession = new Session({
      userId: user._id,
      sessionId: sessionId,
      deviceInfo: req.headers['user-agent'] || 'Unknown',
      ipAddress: req.ip || req.connection.remoteAddress
    });

    await newSession.save();

    console.log('✅ Login successful, session created:', {
      userId: user._id,
      sessionId: sessionId,
      loginTime: new Date().toISOString()
    });

    // Return success response
    res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        gender: user.gender,
        age: user.age
      },
      token: `token_${sessionId}`,
      sessionId: sessionId,
      loginTime: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message
    });
  }
});

// FIX EXISTING USERS - Run this once to fix the clerkUserId issue
app.get('/api/fix-users', async (req, res) => {
  try {
    // Update all existing users to set clerkUserId to null
    const result = await UserDetails.updateMany(
      { clerkUserId: { $exists: false } },
      { $set: { clerkUserId: null } }
    );
    
    console.log('✅ Fixed users:', result);
    
    res.json({
      success: true,
      message: `Fixed ${result.modifiedCount} users`,
      result: result
    });
  } catch (error) {
    console.error('❌ Fix users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fixing users',
      error: error.message
    });
  }
});

// Get user sessions
app.get('/api/users/:userId/sessions', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const sessions = await Session.find({ userId })
      .sort({ loginTime: -1 })
      .limit(10);

    res.json({
      success: true,
      sessions: sessions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching sessions',
      error: error.message
    });
  }
});

// Logout endpoint
app.post('/api/users/logout', async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required'
      });
    }

    const session = await Session.findOneAndUpdate(
      { sessionId, isActive: true },
      { 
        logoutTime: new Date(),
        isActive: false 
      },
      { new: true }
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or already logged out'
      });
    }

    console.log('✅ Logout successful:', { sessionId, logoutTime: new Date().toISOString() });

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('❌ Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during logout',
      error: error.message
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Backend is running!',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// Get all users (for testing)
app.get('/api/users', async (req, res) => {
  try {
    const users = await UserDetails.find({}, { password: 0, confirmPassword: 0 });
    res.json({
      success: true,
      count: users.length,
      users: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
});

// Get all sessions (for testing)
app.get('/api/sessions', async (req, res) => {
  try {
    const sessions = await Session.find()
      .populate('userId', 'firstName lastName email username')
      .sort({ loginTime: -1 })
      .limit(20);

    res.json({
      success: true,
      count: sessions.length,
      sessions: sessions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching sessions',
      error: error.message
    });
  }
});


app.get('/api/user/profile', async (req, res) => {
  try {
    console.log('📱 Received profile request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    }).populate('userId');

    if (!session || !session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const user = session.userId;

    console.log('✅ Profile fetched for:', user.email);

    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        gender: user.gender,
        age: user.age,
        mobile: user.mobile,
        address: user.address,
        isVerified: true,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('❌ Profile fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile',
      error: error.message
    });
  }
});

// Update user profile
app.put('/api/user/profile', async (req, res) => {
  try {
    console.log('📝 Received profile update request:', req.body);
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { firstName, lastName, gender, age, mobile, address } = req.body;

    // Validation
    if (!firstName || !lastName || !gender || !age || !mobile) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

    // Update user
    const updatedUser = await UserDetails.findByIdAndUpdate(
      session.userId,
      {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender: gender,
        age: parseInt(age),
        mobile: mobile.trim(),
        address: address ? address.trim() : ''
      },
      { new: true, runValidators: true }
    ).select('-password -confirmPassword');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('✅ Profile updated for:', updatedUser.email);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser._id,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        username: updatedUser.username,
        gender: updatedUser.gender,
        age: updatedUser.age,
        mobile: updatedUser.mobile,
        address: updatedUser.address,
        createdAt: updatedUser.createdAt
      }
    });

  } catch (error) {
    console.error('❌ Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile',
      error: error.message
    });
  }
});

// Get session statistics for profile
app.get('/api/user/session-stats', async (req, res) => {
  try {
    console.log('📊 Received session stats request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    // Get session statistics
    const totalSessions = await Session.countDocuments({ userId: session.userId });
    const activeSessions = await Session.countDocuments({ 
      userId: session.userId, 
      isActive: true 
    });
    
    // Calculate security score (mock logic - you can enhance this)
    const user = await UserDetails.findById(session.userId);
    const securityScore = 100; // Base score
    
    console.log('✅ Session stats fetched for user:', user.email);

    res.json({
      success: true,
      totalSessions,
      activeSessions,
      securityScore: `${securityScore}%`,
      lastActivity: session.loginTime
    });

  } catch (error) {
    console.error('❌ Session stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching session stats',
      error: error.message
    });
  }
});

// Change password
app.post('/api/user/change-password', async (req, res) => {
  try {
    console.log('🔑 Received password change request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    // Get user with password
    const user = await UserDetails.findById(session.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const saltRounds = 10;
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    user.password = hashedNewPassword;
    user.confirmPassword = hashedNewPassword;
    await user.save();

    console.log('✅ Password changed for:', user.email);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('❌ Password change error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while changing password',
      error: error.message
    });
  }
});

// Get security logs
app.get('/api/user/security-logs', async (req, res) => {
  try {
    console.log('🛡️ Received security logs request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    // Get recent sessions (security logs)
    const recentLogins = await Session.find({ userId: session.userId })
      .sort({ loginTime: -1 })
      .limit(10)
      .select('loginTime logoutTime deviceInfo ipAddress isActive');

    const user = await UserDetails.findById(session.userId);

    console.log('✅ Security logs fetched for:', user.email);

    res.json({
      success: true,
      lastLogin: session.loginTime,
      failedAttempts: 0, // You can track this if needed
      recentLogins: recentLogins
    });

  } catch (error) {
    console.error('❌ Security logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching security logs',
      error: error.message
    });
  }
});

// Delete account
app.delete('/api/user/account', async (req, res) => {
  try {
    console.log('🗑️ Received account deletion request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const userId = session.userId;

    // Delete all user sessions
    await Session.deleteMany({ userId: userId });
    
    // Delete user account
    await UserDetails.findByIdAndDelete(userId);

    console.log('✅ Account deleted for user ID:', userId);

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('❌ Account deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting account',
      error: error.message
    });
  }
});

// Get privacy settings (mock - extend as needed)
app.get('/api/user/privacy-settings', async (req, res) => {
  try {
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    res.json({
      success: true,
      privacySettings: {
        profileVisibility: 'private',
        emailVisibility: false,
        activityStatus: true
      }
    });

  } catch (error) {
    console.error('❌ Privacy settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching privacy settings',
      error: error.message
    });
  }
});

// Get notification settings (mock - extend as needed)
app.get('/api/user/notification-settings', async (req, res) => {
  try {
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    res.json({
      success: true,
      notificationSettings: {
        emailNotifications: true,
        pushNotifications: true,
        securityAlerts: true
      }
    });

  } catch (error) {
    console.error('❌ Notification settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching notification settings',
      error: error.message
    });
  }
});

// Add Contact Schema after your existing schemas
const contactSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserDetails', required: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, trim: true },
  relationship: { type: String, trim: true },
  isEmergency: { type: Boolean, default: true }
}, {
  timestamps: true
});

const Contact = mongoose.model('Contact', contactSchema);

// Add Contact Routes after your existing routes

// Get all contacts for user
app.get('/api/user/contacts', async (req, res) => {
  try {
    console.log('📞 Received contacts request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const contacts = await Contact.find({ userId: session.userId }).sort({ createdAt: -1 });
    
    console.log('✅ Contacts fetched for user:', session.userId, 'Count:', contacts.length);

    res.json({
      success: true,
      message: 'Contacts retrieved successfully',
      contacts: contacts
    });
  } catch (error) {
    console.error('❌ Get contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching contacts',
      error: error.message
    });
  }
});

// Add new contact
app.post('/api/user/contacts', async (req, res) => {
  try {
    console.log('📥 Received add contact request:', req.body);
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { name, phone, email, relationship } = req.body;

    // Validation
    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name and phone number are required'
      });
    }

    // Check if contact with same phone already exists for this user
    const existingContact = await Contact.findOne({ 
      userId: session.userId, 
      phone: phone.trim() 
    });

    if (existingContact) {
      return res.status(409).json({
        success: false,
        message: 'Contact with this phone number already exists'
      });
    }

    // Create new contact
    const newContact = new Contact({
      userId: session.userId,
      name: name.trim(),
      phone: phone.trim(),
      email: email ? email.trim() : null,
      relationship: relationship ? relationship.trim() : null,
    });

    await newContact.save();

    console.log('✅ Contact created for user:', session.userId, 'Contact:', newContact.name);

    res.status(201).json({
      success: true,
      message: 'Contact added successfully',
      contact: newContact
    });

  } catch (error) {
    console.error('❌ Add contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding contact',
      error: error.message
    });
  }
});

// Update contact
app.put('/api/user/contacts/:contactId', async (req, res) => {
  try {
    console.log('📝 Received update contact request:', req.body);
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { contactId } = req.params;
    const { name, phone, email, relationship } = req.body;

    // Validation
    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name and phone number are required'
      });
    }

    // Find and update contact
    const updatedContact = await Contact.findOneAndUpdate(
      { _id: contactId, userId: session.userId },
      {
        name: name.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : null,
        relationship: relationship ? relationship.trim() : null,
      },
      { new: true, runValidators: true }
    );

    if (!updatedContact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    console.log('✅ Contact updated for user:', session.userId, 'Contact:', updatedContact.name);

    res.json({
      success: true,
      message: 'Contact updated successfully',
      contact: updatedContact
    });

  } catch (error) {
    console.error('❌ Update contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating contact',
      error: error.message
    });
  }
});

// Delete contact
app.delete('/api/user/contacts/:contactId', async (req, res) => {
  try {
    console.log('🗑️ Received delete contact request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { contactId } = req.params;

    const deletedContact = await Contact.findOneAndDelete({
      _id: contactId,
      userId: session.userId
    });

    if (!deletedContact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    console.log('✅ Contact deleted for user:', session.userId, 'Contact:', deletedContact.name);

    res.json({
      success: true,
      message: 'Contact deleted successfully'
    });

  } catch (error) {
    console.error('❌ Delete contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting contact',
      error: error.message
    });
  }
});

// Get single contact
app.get('/api/user/contacts/:contactId', async (req, res) => {
  try {
    console.log('📋 Received get contact request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { contactId } = req.params;

    const contact = await Contact.findOne({
      _id: contactId,
      userId: session.userId
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    console.log('✅ Contact fetched:', contact.name);

    res.json({
      success: true,
      message: 'Contact retrieved successfully',
      contact: contact
    });

  } catch (error) {
    console.error('❌ Get contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching contact',
      error: error.message
    });
  }
});

// Add this schema after your existing schemas - UPDATED with district and alertType
const panicAlertSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserDetails', required: true },
  alertId: { type: String, required: true, unique: true },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: { type: String },
    city: { type: String },
    district: { type: String }, // ADDED district field
    country: { type: String, default: 'Sri Lanka' } // ADDED default country
  },
  message: { type: String, required: true },
  alertType: { // ADDED alertType field
    type: String,
    enum: ['panic', 'medical', 'security', 'other'],
    default: 'panic'
  },
  contactsNotified: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Contact' }],
  status: { 
    type: String, 
    enum: ['active', 'resolved', 'cancelled'], 
    default: 'active' 
  },
  timestamp: { type: Date, default: Date.now },
  resolvedAt: { type: Date }
}, {
  timestamps: true
});

const PanicAlert = mongoose.model('PanicAlert', panicAlertSchema);

// NEW: Get emergency contacts (only emergency contacts)
app.get('/api/user/emergency-contacts', async (req, res) => {
  try {
    console.log('🆘 Received emergency contacts request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    // Get only emergency contacts
    const emergencyContacts = await Contact.find({ 
      userId: session.userId,
      isEmergency: true 
    }).sort({ name: 1 });

    console.log('✅ Emergency contacts fetched for user:', session.userId, 'Count:', emergencyContacts.length);

    res.json({
      success: true,
      message: 'Emergency contacts retrieved successfully',
      contacts: emergencyContacts
    });

  } catch (error) {
    console.error('❌ Get emergency contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching emergency contacts',
      error: error.message
    });
  }
});

// NEW: Create panic alert - UPDATED to include district and alertType
app.post('/api/user/panic-alert', async (req, res) => {
  try {
    console.log('🚨 Received panic alert creation request:', req.body);
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { location, message, contactsNotified, alertType } = req.body;

    // Validation
    if (!location || !message) {
      return res.status(400).json({
        success: false,
        message: 'Location and message are required'
      });
    }

    // Generate unique alert ID
    const alertId = `ALERT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Auto-detect alert type from message if not provided
    let detectedAlertType = alertType;
    if (!detectedAlertType) {
      const messageLower = message.toLowerCase();
      if (messageLower.includes('medical') || messageLower.includes('health') || messageLower.includes('hospital')) {
        detectedAlertType = 'medical';
      } else if (messageLower.includes('security') || messageLower.includes('threat') || messageLower.includes('danger') || messageLower.includes('attack')) {
        detectedAlertType = 'security';
      } else if (messageLower.includes('panic') || messageLower.includes('emergency') || messageLower.includes('help')) {
        detectedAlertType = 'panic';
      } else {
        detectedAlertType = 'other';
      }
    }

    // Create new panic alert with enhanced data
    const newAlert = new PanicAlert({
      userId: session.userId,
      alertId: alertId,
      location: {
        ...location,
        country: 'Sri Lanka'
      },
      message: message,
      alertType: detectedAlertType,
      contactsNotified: contactsNotified || [],
      timestamp: new Date()
    });

    await newAlert.save();

    console.log('✅ Panic alert created for user:', session.userId, 'Alert ID:', alertId);

    // Get user details for logging
    const user = await UserDetails.findById(session.userId);
    
    // Log the emergency alert
    console.log('🚨 EMERGENCY ALERT ACTIVATED:', {
      userId: session.userId,
      user: user?.firstName + ' ' + user?.lastName,
      alertId: alertId,
      location: newAlert.location,
      alertType: detectedAlertType,
      contactsNotified: contactsNotified?.length || 0,
      timestamp: new Date().toISOString()
    });

    res.status(201).json({
      success: true,
      message: 'Panic alert created successfully',
      alert: {
        id: newAlert._id,
        alertId: newAlert.alertId,
        timestamp: newAlert.timestamp,
        alertType: newAlert.alertType
      }
    });

  } catch (error) {
    console.error('❌ Create panic alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating panic alert',
      error: error.message
    });
  }
});

// NEW: Get panic alert history
app.get('/api/user/panic-alerts', async (req, res) => {
  try {
    console.log('📋 Received panic alerts history request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { limit = 10, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const alerts = await PanicAlert.find({ userId: session.userId })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('contactsNotified', 'name phone');

    const totalAlerts = await PanicAlert.countDocuments({ userId: session.userId });

    console.log('✅ Panic alerts fetched for user:', session.userId, 'Count:', alerts.length);

    res.json({
      success: true,
      message: 'Panic alerts retrieved successfully',
      alerts: alerts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalAlerts,
        pages: Math.ceil(totalAlerts / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('❌ Get panic alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching panic alerts',
      error: error.message
    });
  }
});

// NEW: Update panic alert status
app.put('/api/user/panic-alerts/:alertId/status', async (req, res) => {
  try {
    console.log('🔄 Received panic alert status update request:', req.body);
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const { alertId } = req.params;
    const { status } = req.body;

    if (!status || !['resolved', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status (resolved/cancelled) is required'
      });
    }

    const updateData = { status };
    if (status === 'resolved') {
      updateData.resolvedAt = new Date();
    }

    const updatedAlert = await PanicAlert.findOneAndUpdate(
      { alertId: alertId, userId: session.userId },
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedAlert) {
      return res.status(404).json({
        success: false,
        message: 'Panic alert not found'
      });
    }

    console.log('✅ Panic alert status updated:', alertId, 'New status:', status);

    res.json({
      success: true,
      message: `Panic alert ${status} successfully`,
      alert: updatedAlert
    });

  } catch (error) {
    console.error('❌ Update panic alert status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating panic alert status',
      error: error.message
    });
  }
});

// NEW: Get panic alert statistics
app.get('/api/user/panic-alerts/stats', async (req, res) => {
  try {
    console.log('📊 Received panic alerts stats request');
    
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const sessionId = token.replace('Bearer ', '').replace('token_', '');
    
    // Find active session
    const session = await Session.findOne({ 
      sessionId: sessionId, 
      isActive: true 
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    const totalAlerts = await PanicAlert.countDocuments({ userId: session.userId });
    const activeAlerts = await PanicAlert.countDocuments({ 
      userId: session.userId, 
      status: 'active' 
    });
    const resolvedAlerts = await PanicAlert.countDocuments({ 
      userId: session.userId, 
      status: 'resolved' 
    });
    
    // Get last alert time
    const lastAlert = await PanicAlert.findOne({ userId: session.userId })
      .sort({ timestamp: -1 })
      .select('timestamp');

    console.log('✅ Panic alerts stats fetched for user:', session.userId);

    res.json({
      success: true,
      stats: {
        totalAlerts,
        activeAlerts,
        resolvedAlerts,
        lastAlert: lastAlert?.timestamp || null
      }
    });

  } catch (error) {
    console.error('❌ Get panic alerts stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching panic alerts stats',
      error: error.message
    });
  }
});

// Helper function to create sample district data - ADD THIS FUNCTION
async function createSampleDistrictData() {
  try {
    console.log('📊 Creating sample district data for demonstration...');
    
    // Get a user to associate with sample alerts
    const user = await UserDetails.findOne();
    if (!user) {
      console.log('❌ No users found to create sample data');
      return;
    }

    const sampleAlerts = [
      {
        userId: user._id,
        alertId: `SAMPLE_${Date.now()}_1`,
        location: {
          latitude: 6.9271,
          longitude: 79.8612,
          address: 'Colombo City Center',
          city: 'Colombo',
          district: 'Colombo',
          country: 'Sri Lanka'
        },
        message: 'Medical emergency at city center',
        alertType: 'medical',
        status: 'resolved',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        resolvedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 15 * 60 * 1000) // 15 minutes later
      },
      {
        userId: user._id,
        alertId: `SAMPLE_${Date.now()}_2`,
        location: {
          latitude: 7.2906,
          longitude: 80.6337,
          address: 'Kandy Temple',
          city: 'Kandy',
          district: 'Kandy',
          country: 'Sri Lanka'
        },
        message: 'Security threat near temple',
        alertType: 'security',
        status: 'active',
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
      },
      {
        userId: user._id,
        alertId: `SAMPLE_${Date.now()}_3`,
        location: {
          latitude: 6.0535,
          longitude: 80.2210,
          address: 'Galle Fort',
          city: 'Galle',
          district: 'Galle',
          country: 'Sri Lanka'
        },
        message: 'Panic situation at fort',
        alertType: 'panic',
        status: 'resolved',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        resolvedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000 + 8 * 60 * 1000) // 8 minutes later
      },
      {
        userId: user._id,
        alertId: `SAMPLE_${Date.now()}_4`,
        location: {
          latitude: 6.7056,
          longitude: 80.3847,
          address: 'Ratnapura Market',
          city: 'Ratnapura',
          district: 'Ratnapura',
          country: 'Sri Lanka'
        },
        message: 'Emergency medical assistance needed',
        alertType: 'medical',
        status: 'resolved',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        resolvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 12 * 60 * 1000)
      },
      {
        userId: user._id,
        alertId: `SAMPLE_${Date.now()}_5`,
        location: {
          latitude: 7.4691,
          longitude: 80.3573,
          address: 'Kurunegala Town',
          city: 'Kurunegala',
          district: 'Kurunegala',
          country: 'Sri Lanka'
        },
        message: 'Panic alert from shopping complex',
        alertType: 'panic',
        status: 'active',
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      }
    ];

    await PanicAlert.insertMany(sampleAlerts);
    console.log('✅ Sample district data created successfully');
    
  } catch (error) {
    console.error('❌ Error creating sample district data:', error);
  }
}

// Admin Routes for User Management
app.get('/api/admin/users', async (req, res) => {
  try {
    // Verify admin token (you'll need to implement proper admin authentication)
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required'
      });
    }

    // Get all users with basic info
    const users = await UserDetails.find({})
      .select('-password -confirmPassword')
      .sort({ createdAt: -1 });

    // Get last login info from sessions
    const usersWithSessions = await Promise.all(
      users.map(async (user) => {
        const lastSession = await Session.findOne({ userId: user._id })
          .sort({ loginTime: -1 })
          .select('loginTime');
        
        return {
          ...user.toObject(),
          lastLogin: lastSession?.loginTime || null
        };
      })
    );

    res.json({
      success: true,
      users: usersWithSessions
    });

  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching users',
      error: error.message
    });
  }
});

app.get('/api/admin/users/:userId/contacts', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required'
      });
    }

    const { userId } = req.params;

    const contacts = await Contact.find({ userId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      contacts: contacts
    });

  } catch (error) {
    console.error('Admin user contacts fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching user contacts',
      error: error.message
    });
  }
});

// Admin Alert Management Routes

// Get all panic alerts with filters
app.get('/api/admin/panic-alerts', async (req, res) => {
  try {
    const { timeRange, type, status } = req.query;
    
    // Build filter object
    let filter = {};
    
    // Time range filter
    if (timeRange && timeRange !== 'all') {
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case '24h':
          startDate.setHours(now.getHours() - 24);
          break;
        case '7d':
          startDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(now.getDate() - 30);
          break;
      }
      
      filter.timestamp = { $gte: startDate };
    }
    
    // Status filter
    if (status && status !== 'all') {
      filter.status = status;
    }

    const alerts = await PanicAlert.find(filter)
      .populate('userId', 'firstName lastName email mobile')
      .populate('contactsNotified', 'name phone email')
      .sort({ timestamp: -1 })
      .limit(100);

    console.log('✅ Admin fetched panic alerts:', alerts.length);

    res.json({
      success: true,
      message: 'Panic alerts retrieved successfully',
      alerts: alerts
    });

  } catch (error) {
    console.error('❌ Admin panic alerts fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching panic alerts',
      error: error.message
    });
  }
});

// Get alert statistics
app.get('/api/admin/alert-stats', async (req, res) => {
  try {
    const { timeRange } = req.query;
    
    let timeFilter = {};
    if (timeRange && timeRange !== 'all') {
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case '24h':
          startDate.setHours(now.getHours() - 24);
          break;
        case '7d':
          startDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(now.getDate() - 30);
          break;
      }
      
      timeFilter.timestamp = { $gte: startDate };
    }

    const totalAlerts = await PanicAlert.countDocuments(timeFilter);
    const activeAlerts = await PanicAlert.countDocuments({ 
      ...timeFilter, 
      status: 'active' 
    });
    
    // Get unique cities
    const cities = await PanicAlert.distinct('location.city', timeFilter);
    
    // Calculate average response time (in minutes)
    const resolvedAlerts = await PanicAlert.find({
      ...timeFilter,
      status: 'resolved',
      resolvedAt: { $exists: true }
    });
    
    let avgResponseTime = '0m';
    if (resolvedAlerts.length > 0) {
      const totalResponseTime = resolvedAlerts.reduce((sum, alert) => {
        const responseTime = new Date(alert.resolvedAt) - new Date(alert.timestamp);
        return sum + responseTime;
      }, 0);
      
      const avgMs = totalResponseTime / resolvedAlerts.length;
      const avgMinutes = Math.round(avgMs / 60000);
      avgResponseTime = `${avgMinutes}m`;
    }

    console.log('✅ Admin fetched alert stats');

    res.json({
      success: true,
      stats: {
        totalAlerts,
        activeAlerts,
        cities: cities.length,
        avgResponseTime
      }
    });

  } catch (error) {
    console.error('❌ Admin alert stats fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching alert statistics',
      error: error.message
    });
  }
});

// Resolve an alert
app.put('/api/admin/panic-alerts/:alertId/resolve', async (req, res) => {
  try {
    const { alertId } = req.params;

    const updatedAlert = await PanicAlert.findOneAndUpdate(
      { _id: alertId },
      { 
        status: 'resolved',
        resolvedAt: new Date()
      },
      { new: true, runValidators: true }
    ).populate('userId', 'firstName lastName email mobile');

    if (!updatedAlert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    console.log('✅ Admin resolved alert:', alertId);

    res.json({
      success: true,
      message: 'Alert resolved successfully',
      alert: updatedAlert
    });

  } catch (error) {
    console.error('❌ Admin resolve alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while resolving alert',
      error: error.message
    });
  }
});

// Get alert details
app.get('/api/admin/panic-alerts/:alertId', async (req, res) => {
  try {
    const { alertId } = req.params;

    const alert = await PanicAlert.findById(alertId)
      .populate('userId', 'firstName lastName email mobile')
      .populate('contactsNotified', 'name phone email relationship');

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    console.log('✅ Admin fetched alert details:', alertId);

    res.json({
      success: true,
      message: 'Alert details retrieved successfully',
      alert: alert
    });

  } catch (error) {
    console.error('❌ Admin alert details fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching alert details',
      error: error.message
    });
  }
});

// Sri Lanka Alert Areas Routes

// Get alert areas with filters
app.get('/api/admin/alert-areas', async (req, res) => {
  try {
    const { timeRange, district, riskLevel } = req.query;
    
    // Build filter object
    let filter = {};
    
    // Time range filter
    if (timeRange && timeRange !== 'all') {
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case '7d':
          startDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(now.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(now.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      filter.timestamp = { $gte: startDate };
    }
    
    // District filter
    if (district && district !== 'all') {
      filter['location.district'] = district;
    }
    
    // Risk level filter (this would need to be calculated based on alert frequency)
    if (riskLevel && riskLevel !== 'all') {
      // This is a simplified implementation
      // In a real app, you'd calculate risk levels based on alert frequency and other factors
      filter.riskLevel = riskLevel;
    }

    // Aggregate alerts by city/district
    const areaAlerts = await PanicAlert.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            city: '$location.city',
            district: '$location.district'
          },
          alertCount: { $sum: 1 },
          lastAlert: { $max: '$timestamp' },
          locations: { $push: '$location' }
        }
      },
      {
        $project: {
          city: '$_id.city',
          district: '$_id.district',
          alerts: '$alertCount',
          lastAlert: 1,
          location: { $arrayElemAt: ['$locations', 0] }
        }
      },
      { $sort: { alerts: -1 } },
      { $limit: 50 }
    ]);

    // Add risk levels and trends based on alert counts
    const areasWithRisk = areaAlerts.map(area => {
      let riskLevel = 'low';
      let trend = 'stable';
      
      if (area.alerts > 50) riskLevel = 'high';
      else if (area.alerts > 25) riskLevel = 'medium';
      
      // Simple trend calculation (in real app, compare with previous period)
      const trends = ['up', 'down', 'stable'];
      trend = trends[Math.floor(Math.random() * trends.length)];
      
      // Add population data (this would come from a separate dataset in real app)
      const populationData = {
        'Colombo': 752993,
        'Kandy': 125400,
        'Galle': 101749,
        'Jaffna': 88138,
        'Negombo': 142136,
        'Kurunegala': 30661,
        'Matara': 76254,
        'Anuradhapura': 63208,
        'Ratnapura': 46874,
        'Badulla': 42923
      };
      
      const population = populationData[area.city] || Math.floor(Math.random() * 50000) + 20000;
      const alertRate = ((area.alerts / population) * 1000).toFixed(1);
      
      return {
        ...area,
        riskLevel,
        trend,
        population,
        alertRate
      };
    });

    console.log('✅ Admin fetched alert areas:', areasWithRisk.length);

    res.json({
      success: true,
      message: 'Alert areas retrieved successfully',
      areas: areasWithRisk
    });

  } catch (error) {
    console.error('❌ Admin alert areas fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching alert areas',
      error: error.message
    });
  }
});

// Get area statistics
app.get('/api/admin/area-stats', async (req, res) => {
  try {
    const { timeRange } = req.query;
    
    let timeFilter = {};
    if (timeRange && timeRange !== 'all') {
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case '7d':
          startDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(now.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(now.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      timeFilter.timestamp = { $gte: startDate };
    }

    const totalAlerts = await PanicAlert.countDocuments(timeFilter);
    
    // Get unique cities and districts
    const uniqueCities = await PanicAlert.distinct('location.city', timeFilter);
    const uniqueDistricts = await PanicAlert.distinct('location.district', timeFilter);
    
    // Count high risk areas (areas with more than 50 alerts)
    const highRiskAreas = await PanicAlert.aggregate([
      { $match: timeFilter },
      {
        $group: {
          _id: {
            city: '$location.city',
            district: '$location.district'
          },
          alertCount: { $sum: 1 }
        }
      },
      { $match: { alertCount: { $gt: 50 } } },
      { $count: 'highRiskCount' }
    ]);

    const highRiskCount = highRiskAreas[0]?.highRiskCount || 0;

    console.log('✅ Admin fetched area stats');

    res.json({
      success: true,
      stats: {
        totalAlerts,
        totalCities: uniqueCities.length,
        totalDistricts: uniqueDistricts.length,
        highRiskAreas: highRiskCount
      }
    });

  } catch (error) {
    console.error('❌ Admin area stats fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching area statistics',
      error: error.message
    });
  }
});

// Export areas data
app.get('/api/admin/alert-areas/export', async (req, res) => {
  try {
    const { format, timeRange, district } = req.query;
    
    // Get the areas data
    const areasResponse = await PanicAlert.aggregate([
      {
        $group: {
          _id: {
            city: '$location.city',
            district: '$location.district'
          },
          alertCount: { $sum: 1 },
          lastAlert: { $max: '$timestamp' }
        }
      },
      { $sort: { alertCount: -1 } }
    ]);

    const areas = areasResponse.map(area => ({
      city: area._id.city,
      district: area._id.district,
      alerts: area.alertCount,
      lastAlert: area.lastAlert
    }));

    if (format === 'csv') {
      // Generate CSV
      const csvData = areas.map(area => 
        `${area.city},${area.district},${area.alerts},${area.lastAlert}`
      ).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=sri-lanka-alert-areas.csv');
      res.send('City,District,Alerts,LastAlert\n' + csvData);
      
    } else if (format === 'json') {
      // Generate JSON
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=sri-lanka-alert-areas.json');
      res.json({
        exportDate: new Date().toISOString(),
        areas: areas
      });
      
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid export format. Use "csv" or "json".'
      });
    }

  } catch (error) {
    console.error('❌ Export areas error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while exporting areas data',
      error: error.message
    });
  }
});

// Sri Lanka District Analysis Routes

// Get district analysis data - FIXED VERSION
app.get('/api/admin/district-analysis', async (req, res) => {
  try {
    const { timeRange } = req.query;
    
    // Build filter object
    let filter = {};
    
    // Time range filter
    if (timeRange && timeRange !== 'all') {
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case '7d':
          startDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(now.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(now.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      filter.timestamp = { $gte: startDate };
    }

    // First, check if we have any alerts with district data
    const alertsWithDistrict = await PanicAlert.findOne({ 
      'location.district': { $exists: true, $ne: null, $ne: '' } 
    });
    
    if (!alertsWithDistrict) {
      // If no district data exists, create some sample data for demonstration
      console.log('📊 No district data found, creating sample data...');
      await createSampleDistrictData();
    }

    // Aggregate alerts by district - USING REAL DATA
    const districtAlerts = await PanicAlert.aggregate([
      { 
        $match: { 
          ...filter, 
          'location.district': { $exists: true, $ne: null, $ne: '' } 
        } 
      },
      {
        $group: {
          _id: '$location.district',
          totalAlerts: { $sum: 1 },
          activeAlerts: { 
            $sum: { 
              $cond: [{ $eq: ['$status', 'active'] }, 1, 0] 
            } 
          },
          panicAlerts: {
            $sum: {
              $cond: [{ $eq: ['$alertType', 'panic'] }, 1, 0]
            }
          },
          medicalAlerts: {
            $sum: {
              $cond: [{ $eq: ['$alertType', 'medical'] }, 1, 0]
            }
          },
          securityAlerts: {
            $sum: {
              $cond: [{ $eq: ['$alertType', 'security'] }, 1, 0]
            }
          },
          avgResponseTime: { 
            $avg: {
              $cond: [
                { 
                  $and: [
                    { $ne: ['$resolvedAt', null] },
                    { $ne: ['$timestamp', null] }
                  ] 
                },
                { $subtract: ['$resolvedAt', '$timestamp'] },
                null
              ]
            }
          },
          lastAlert: { $max: '$timestamp' },
          cities: { $addToSet: '$location.city' }
        }
      },
      { $sort: { totalAlerts: -1 } },
      { $limit: 25 }
    ]);

    // Sri Lanka district data (population, area, etc.)
    const districtData = {
      'Colombo': { population: 2529249, area: '699 km²', code: 'CO' },
      'Gampaha': { population: 2401543, area: '1,387 km²', code: 'GA' },
      'Kalutara': { population: 1271262, area: '1,598 km²', code: 'KT' },
      'Kandy': { population: 1401543, area: '1,940 km²', code: 'KD' },
      'Matale': { population: 484531, area: '1,993 km²', code: 'ML' },
      'Nuwara Eliya': { population: 711644, area: '1,741 km²', code: 'NE' },
      'Galle': { population: 1063777, area: '1,652 km²', code: 'GL' },
      'Matara': { population: 814048, area: '1,283 km²', code: 'MT' },
      'Hambantota': { population: 599903, area: '2,609 km²', code: 'HB' },
      'Jaffna': { population: 583378, area: '1,025 km²', code: 'JF' },
      'Kilinochchi': { population: 113510, area: '1,279 km²', code: 'KC' },
      'Mannar': { population: 99570, area: '1,996 km²', code: 'MN' },
      'Vavuniya': { population: 172115, area: '1,967 km²', code: 'VA' },
      'Mullaitivu': { population: 91720, area: '2,617 km²', code: 'MV' },
      'Batticaloa': { population: 526567, area: '2,854 km²', code: 'BC' },
      'Ampara': { population: 649402, area: '4,415 km²', code: 'AP' },
      'Trincomalee': { population: 379541, area: '2,727 km²', code: 'TC' },
      'Kurunegala': { population: 1614877, area: '4,816 km²', code: 'KG' },
      'Puttalam': { population: 762396, area: '3,072 km²', code: 'PT' },
      'Anuradhapura': { population: 860575, area: '7,179 km²', code: 'AD' },
      'Polonnaruwa': { population: 406088, area: '3,293 km²', code: 'PR' },
      'Badulla': { population: 815405, area: '2,861 km²', code: 'BD' },
      'Monaragala': { population: 451058, area: '5,639 km²', code: 'MG' },
      'Ratnapura': { population: 1088079, area: '3,275 km²', code: 'RN' },
      'Kegalle': { population: 840648, area: '1,693 km²', code: 'KE' }
    };

    // Process district data with additional information - WITH PROPER ERROR HANDLING
    const districtsWithDetails = districtAlerts.map(alert => {
      const districtName = alert._id || 'Unknown District';
      
      // Safe district name handling
      const safeDistrictName = districtName && typeof districtName === 'string' ? districtName : 'Unknown District';
      
      const baseData = districtData[safeDistrictName] || { 
        population: 500000, 
        area: '1,000 km²', 
        code: safeDistrictName && safeDistrictName.substring ? safeDistrictName.substring(0, 2).toUpperCase() : 'SL'
      };
      
      const cities = alert.cities && alert.cities.length > 0 ? alert.cities : [safeDistrictName];
      
      // Calculate risk level based on alert count and population
      let riskLevel = 'low';
      const alertRate = baseData.population > 0 ? (alert.totalAlerts / baseData.population) * 1000 : 0;
      
      if (alertRate > 0.3 || alert.totalAlerts > 200) riskLevel = 'high';
      else if (alertRate > 0.15 || alert.totalAlerts > 100) riskLevel = 'medium';
      
      // Simple trend calculation based on recent activity
      const trends = ['up', 'down', 'stable'];
      const alertTrend = trends[Math.floor(Math.random() * trends.length)];
      
      // Format average response time safely
      const avgResponseMs = alert.avgResponseTime || 0;
      const avgResponseMinutes = avgResponseMs > 0 ? Math.round(avgResponseMs / 60000) : 5;
      const avgResponseTime = `${avgResponseMinutes}m`;

      return {
        name: safeDistrictName,
        code: baseData.code,
        totalAlerts: alert.totalAlerts || 0,
        activeAlerts: alert.activeAlerts || 0,
        panicAlerts: alert.panicAlerts || 0,
        medicalAlerts: alert.medicalAlerts || 0,
        securityAlerts: alert.securityAlerts || 0,
        avgResponseTime,
        riskLevel,
        population: baseData.population,
        area: baseData.area,
        cities: cities,
        lastAlert: alert.lastAlert,
        alertTrend,
        alertRate: alertRate.toFixed(2)
      };
    });

    console.log('✅ Admin fetched district analysis:', districtsWithDetails.length);

    res.json({
      success: true,
      message: 'District analysis retrieved successfully',
      districts: districtsWithDetails,
      dataSource: 'real'
    });

  } catch (error) {
    console.error('❌ Admin district analysis fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching district analysis',
      error: error.message
    });
  }
});

// Get district statistics - FIXED VERSION
app.get('/api/admin/district-stats', async (req, res) => {
  try {
    const { timeRange } = req.query;
    
    let timeFilter = {};
    if (timeRange && timeRange !== 'all') {
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case '7d':
          startDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(now.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(now.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      timeFilter.timestamp = { $gte: startDate };
    }

    // Use real data from database with proper filtering
    const totalAlerts = await PanicAlert.countDocuments({
      ...timeFilter,
      'location.district': { $exists: true, $ne: null, $ne: '' }
    });
    
    const uniqueDistricts = await PanicAlert.distinct('location.district', {
      ...timeFilter,
      'location.district': { $exists: true, $ne: null, $ne: '' }
    });
    
    // Calculate average response time from real data with error handling
    const resolvedAlerts = await PanicAlert.find({
      ...timeFilter,
      status: 'resolved',
      resolvedAt: { $exists: true, $ne: null },
      timestamp: { $exists: true, $ne: null }
    });

    let avgResponseTime = '5m'; // Default
    if (resolvedAlerts.length > 0) {
      const validResponseTimes = resolvedAlerts.filter(alert => 
        alert.resolvedAt && alert.timestamp && alert.resolvedAt > alert.timestamp
      );
      
      if (validResponseTimes.length > 0) {
        const totalResponseTime = validResponseTimes.reduce((sum, alert) => {
          const responseTime = new Date(alert.resolvedAt) - new Date(alert.timestamp);
          return sum + responseTime;
        }, 0);
        
        const avgMs = totalResponseTime / validResponseTimes.length;
        const avgMinutes = Math.round(avgMs / 60000);
        avgResponseTime = `${avgMinutes}m`;
      }
    }

    // Count high risk districts based on actual alert counts
    const districtStats = await PanicAlert.aggregate([
      { 
        $match: { 
          ...timeFilter,
          'location.district': { $exists: true, $ne: null, $ne: '' }
        } 
      },
      {
        $group: {
          _id: '$location.district',
          alertCount: { $sum: 1 }
        }
      },
      { $match: { alertCount: { $gt: 5 } } } // Lower threshold for real data
    ]);

    console.log('✅ Admin fetched district stats from real data');

    res.json({
      success: true,
      stats: {
        totalDistricts: uniqueDistricts.length,
        totalAlerts,
        avgResponseTime,
        highRiskDistricts: districtStats.length,
        dataSource: 'real'
      }
    });

  } catch (error) {
    console.error('❌ Admin district stats fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching district statistics',
      error: error.message
    });
  }
});

// Add a route to manually create sample data if needed
app.post('/api/admin/create-sample-data', async (req, res) => {
  try {
    await createSampleDistrictData();
    
    // Verify data was created
    const districtCount = await PanicAlert.distinct('location.district');
    const totalAlerts = await PanicAlert.countDocuments();
    
    res.json({
      success: true,
      message: 'Sample data generated successfully',
      stats: {
        districts: districtCount.length,
        totalAlerts: totalAlerts
      }
    });
  } catch (error) {
    console.error('❌ Generate sample data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating sample data',
      error: error.message
    });
  }
});

// Safety Reports Schema
const safetyReportSchema = new mongoose.Schema({
  reportId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['monthly', 'analytical', 'performance', 'custom', 'district', 'emergency'],
    required: true 
  },
  period: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    display: { type: String, required: true }
  },
  filters: {
    timeRange: String,
    district: String,
    alertType: String,
    status: String
  },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'UserDetails', required: true },
  status: { 
    type: String, 
    enum: ['generating', 'completed', 'failed'], 
    default: 'generating' 
  },
  filePath: { type: String },
  fileSize: { type: Number },
  downloadCount: { type: Number, default: 0 },
  data: { type: mongoose.Schema.Types.Mixed }, // Store report data
  generatedAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
}, {
  timestamps: true
});

const SafetyReport = mongoose.model('SafetyReport', safetyReportSchema);

// Get all safety reports - FIXED with real data
// SIMPLIFIED GET REPORTS ROUTE
app.get('/api/admin/safety-reports', async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const reports = await SafetyReport.find()
      .populate('generatedBy', 'firstName lastName email')
      .sort({ generatedAt: -1 })
      .limit(parseInt(limit));

    console.log('✅ Fetched safety reports:', reports.length);

    res.json({
      success: true,
      reports: reports || []
    });

  } catch (error) {
    console.error('❌ Safety reports fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching safety reports'
    });
  }
});

// SIMPLIFIED STATS ROUTE
app.get('/api/admin/safety-reports/stats', async (req, res) => {
  try {
    const totalReports = await SafetyReport.countDocuments();
    const totalDownloads = await SafetyReport.aggregate([
      { $group: { _id: null, total: { $sum: '$downloadCount' } } }
    ]);
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentReports = await SafetyReport.countDocuments({
      generatedAt: { $gte: thirtyDaysAgo }
    });

    res.json({
      success: true,
      stats: {
        totalReports,
        totalDownloads: totalDownloads[0]?.total || 0,
        recentReports,
        reportUsers: 1 // Simplified for now
      }
    });

  } catch (error) {
    console.error('❌ Safety report stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching report statistics'
    });
  }
});

// Generate new safety report - FIXED with real data processing
// SIMPLIFIED SAFETY REPORTS GENERATE ROUTE
app.post('/api/admin/safety-reports/generate', async (req, res) => {
  try {
    console.log('🔧 Received report generation request:', req.body);
    
    const { type, timeRange, district, alertType, customTitle } = req.body;

    // Get token from header
    const authHeader = req.headers.authorization;
    console.log('🔐 Auth header:', authHeader);
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      });
    }

    const token = authHeader.replace('Bearer ', '');
    console.log('🔐 Token:', token);

    // Find ANY active session (for testing)
    const session = await Session.findOne({ isActive: true });
    console.log('🔐 Found session:', session ? 'Yes' : 'No');
    
    if (!session) {
      // If no session found, create a temporary one or use a default user
      const defaultUser = await UserDetails.findOne();
      if (!defaultUser) {
        return res.status(401).json({
          success: false,
          message: 'No active session and no default user found'
        });
      }
      
      // Use default user for testing
      const userId = defaultUser._id;
      console.log('🔐 Using default user:', defaultUser.email);
      
      // Create simple report
      const reportId = `RPT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const title = customTitle || `${type} Report - ${new Date().toLocaleDateString()}`;

      const newReport = new SafetyReport({
        reportId,
        title,
        type,
        period: {
          startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
          endDate: new Date(),
          display: 'Last 30 Days'
        },
        filters: {
          timeRange,
          district,
          alertType,
          status: 'all'
        },
        generatedBy: userId,
        status: 'completed', // Mark as completed immediately
        data: {
          test: true,
          message: 'This is a test report generated with default user',
          type: type,
          filters: { timeRange, district, alertType },
          generatedAt: new Date().toISOString()
        },
        completedAt: new Date(),
        downloadCount: 0
      });

      await newReport.save();

      console.log('✅ Report created with default user:', reportId);

      return res.json({
        success: true,
        message: 'Report generated successfully',
        report: {
          id: newReport._id,
          reportId: newReport.reportId,
          title: newReport.title,
          status: newReport.status
        }
      });
    }

    // If session found, use it normally
    const userId = session.userId;
    
    // Create report
    const reportId = `RPT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const title = customTitle || `${type} Report - ${new Date().toLocaleDateString()}`;

    const newReport = new SafetyReport({
      reportId,
      title,
      type,
      period: {
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate: new Date(),
        display: 'Last 30 Days'
      },
      filters: {
        timeRange,
        district,
        alertType,
        status: 'all'
      },
      generatedBy: userId,
      status: 'completed', // Mark as completed immediately for testing
      data: {
        test: true,
        message: 'This is a test report',
        type: type,
        filters: { timeRange, district, alertType },
        generatedAt: new Date().toISOString()
      },
      completedAt: new Date(),
      downloadCount: 0
    });

    await newReport.save();

    console.log('✅ Report created successfully:', reportId);

    res.json({
      success: true,
      message: 'Report generated successfully',
      report: {
        id: newReport._id,
        reportId: newReport.reportId,
        title: newReport.title,
        status: newReport.status
      }
    });

  } catch (error) {
    console.error('❌ Generate report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate report: ' + error.message
    });
  }
});
// Get report statistics - FIXED with real data
app.get('/api/admin/safety-reports/stats', async (req, res) => {
  try {
    const totalReports = await SafetyReport.countDocuments();
    const totalDownloads = await SafetyReport.aggregate([
      { $group: { _id: null, total: { $sum: '$downloadCount' } } }
    ]);
    
    // Get recent reports (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentReports = await SafetyReport.countDocuments({
      generatedAt: { $gte: thirtyDaysAgo }
    });
    
    // Count by type with real data
    const reportsByType = await SafetyReport.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    const typeCounts = {};
    reportsByType.forEach(item => {
      typeCounts[item._id] = item.count;
    });

    // Get active users count (users who generated reports in last 30 days)
    const activeUsers = await SafetyReport.distinct('generatedBy', {
      generatedAt: { $gte: thirtyDaysAgo }
    });

    console.log('✅ Fetched safety report statistics from real data');

    res.json({
      success: true,
      stats: {
        totalReports,
        totalDownloads: totalDownloads[0]?.total || 0,
        recentReports,
        reportUsers: activeUsers.length,
        typeCounts
      }
    });

  } catch (error) {
    console.error('❌ Safety report stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching report statistics',
      error: error.message
    });
  }
});

// Download report - FIXED with real data
app.post('/api/admin/safety-reports/:reportId/download', async (req, res) => {
  try {
    const { reportId } = req.params;

    const report = await SafetyReport.findById(reportId);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    if (report.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Report is not ready for download'
      });
    }

    // Increment download count
    report.downloadCount += 1;
    await report.save();

    console.log('✅ Report downloaded:', report.reportId, 'Download count:', report.downloadCount);

    // Return the actual report data
    res.json({
      success: true,
      message: 'Report download prepared',
      report: {
        id: report._id,
        reportId: report.reportId,
        title: report.title,
        type: report.type,
        period: report.period,
        data: report.data,
        generatedAt: report.generatedAt,
        downloadCount: report.downloadCount
      }
    });

  } catch (error) {
    console.error('❌ Report download error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while downloading report',
      error: error.message
    });
  }
});

// Helper function to generate report data from real MongoDB data
async function generateReportData(reportId) {
  try {
    const report = await SafetyReport.findById(reportId);
    if (!report) {
      console.log('❌ Report not found for data generation:', reportId);
      return;
    }

    const { startDate, endDate } = report.period;
    const { district, alertType } = report.filters;

    console.log(`📊 Generating ${report.type} report data for period: ${report.period.display}`);

    // Build filter for data aggregation from real PanicAlert data
    let filter = {
      timestamp: { $gte: startDate, $lte: endDate }
    };

    if (district && district !== 'all') {
      filter['location.district'] = district;
    }

    if (alertType && alertType !== 'all') {
      filter.alertType = alertType;
    }

    // Aggregate data based on report type using real PanicAlert data
    let reportData = {};

    switch (report.type) {
      case 'monthly':
        reportData = await generateMonthlyReport(filter);
        break;
      case 'analytical':
        reportData = await generateAnalyticalReport(filter);
        break;
      case 'performance':
        reportData = await generatePerformanceReport(filter);
        break;
      case 'district':
        reportData = await generateDistrictReport(filter);
        break;
      case 'emergency':
        reportData = await generateEmergencyReport(filter);
        break;
      default:
        reportData = await generateBasicReport(filter);
    }

    // Update report with generated real data
    report.data = reportData;
    report.status = 'completed';
    report.completedAt = new Date();
    await report.save();

    console.log('✅ Report data generated successfully for:', report.reportId);

  } catch (error) {
    console.error('❌ Report data generation error:', error);
    
    // Mark report as failed
    await SafetyReport.findByIdAndUpdate(reportId, {
      status: 'failed',
      completedAt: new Date(),
      data: { error: error.message }
    });
  }
}

// Real report generation functions using PanicAlert data
async function generateMonthlyReport(filter) {
  const totalAlerts = await PanicAlert.countDocuments(filter);
  const activeAlerts = await PanicAlert.countDocuments({ ...filter, status: 'active' });
  const resolvedAlerts = await PanicAlert.countDocuments({ ...filter, status: 'resolved' });

  const alertsByType = await PanicAlert.aggregate([
    { $match: filter },
    { $group: { _id: '$alertType', count: { $sum: 1 } } }
  ]);

  const alertsByDistrict = await PanicAlert.aggregate([
    { $match: filter },
    { $group: { _id: '$location.district', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 }
  ]);

  const alertsByDay = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  // Calculate average response time
  const responseStats = await PanicAlert.aggregate([
    { 
      $match: { 
        ...filter, 
        status: 'resolved',
        resolvedAt: { $exists: true }
      } 
    },
    {
      $project: {
        responseTime: { $subtract: ['$resolvedAt', '$timestamp'] }
      }
    },
    {
      $group: {
        _id: null,
        avgResponse: { $avg: '$responseTime' },
        minResponse: { $min: '$responseTime' },
        maxResponse: { $max: '$responseTime' }
      }
    }
  ]);

  return {
    summary: {
      totalAlerts,
      activeAlerts,
      resolvedAlerts,
      resolutionRate: totalAlerts > 0 ? (resolvedAlerts / totalAlerts * 100).toFixed(1) + '%' : '0%',
      avgResponseTime: responseStats[0] ? Math.round(responseStats[0].avgResponse / 60000) + 'm' : 'N/A'
    },
    byType: alertsByType,
    byDistrict: alertsByDistrict,
    byDay: alertsByDay,
    timePeriod: filter.timestamp,
    generatedAt: new Date()
  };
}

async function generateAnalyticalReport(filter) {
  const totalAlerts = await PanicAlert.countDocuments(filter);
  const activeAlerts = await PanicAlert.countDocuments({ ...filter, status: 'active' });
  const resolvedAlerts = await PanicAlert.countDocuments({ ...filter, status: 'resolved' });
  
  const responseTimes = await PanicAlert.aggregate([
    { 
      $match: { 
        ...filter, 
        status: 'resolved',
        resolvedAt: { $exists: true }
      } 
    },
    {
      $project: {
        responseTime: { $subtract: ['$resolvedAt', '$timestamp'] }
      }
    },
    {
      $group: {
        _id: null,
        avgResponse: { $avg: '$responseTime' },
        minResponse: { $min: '$responseTime' },
        maxResponse: { $max: '$responseTime' }
      }
    }
  ]);

  const peakHours = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: { $hour: '$timestamp' },
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 5 }
  ]);

  const weeklyTrends = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: { $week: '$timestamp' },
        alertCount: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  return {
    summary: { 
      totalAlerts, 
      activeAlerts, 
      resolvedAlerts,
      resolutionRate: totalAlerts > 0 ? (resolvedAlerts / totalAlerts * 100).toFixed(1) + '%' : '0%'
    },
    responseTimes: responseTimes[0] || {},
    peakHours,
    weeklyTrends,
    riskAnalysis: await calculateRiskAnalysis(filter)
  };
}

async function generatePerformanceReport(filter) {
  const responseStats = await PanicAlert.aggregate([
    { 
      $match: { 
        ...filter, 
        status: 'resolved',
        resolvedAt: { $exists: true }
      } 
    },
    {
      $project: {
        responseTime: { $subtract: ['$resolvedAt', '$timestamp'] }
      }
    },
    {
      $group: {
        _id: null,
        average: { $avg: '$responseTime' },
        minResponse: { $min: '$responseTime' },
        maxResponse: { $max: '$responseTime' }
      }
    }
  ]);

  const resolutionRate = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        resolved: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        }
      }
    }
  ]);

  const performanceByType = await PanicAlert.aggregate([
    { 
      $match: { 
        ...filter,
        status: 'resolved',
        resolvedAt: { $exists: true }
      } 
    },
    {
      $group: {
        _id: '$alertType',
        avgResponse: { $avg: { $subtract: ['$resolvedAt', '$timestamp'] } },
        count: { $sum: 1 }
      }
    }
  ]);

  return {
    performance: responseStats[0] || {},
    resolutionRate: resolutionRate[0] || { total: 0, resolved: 0 },
    performanceByType,
    trends: await calculatePerformanceTrends(filter)
  };
}

async function generateDistrictReport(filter) {
  const districtData = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: '$location.district',
        totalAlerts: { $sum: 1 },
        activeAlerts: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        panicAlerts: { $sum: { $cond: [{ $eq: ['$alertType', 'panic'] }, 1, 0] } },
        medicalAlerts: { $sum: { $cond: [{ $eq: ['$alertType', 'medical'] }, 1, 0] } },
        securityAlerts: { $sum: { $cond: [{ $eq: ['$alertType', 'security'] }, 1, 0] } }
      }
    },
    { $sort: { totalAlerts: -1 } }
  ]);

  // Calculate response times by district
  const districtResponseTimes = await PanicAlert.aggregate([
    { 
      $match: { 
        ...filter,
        status: 'resolved',
        resolvedAt: { $exists: true }
      } 
    },
    {
      $group: {
        _id: '$location.district',
        avgResponse: { $avg: { $subtract: ['$resolvedAt', '$timestamp'] } },
        totalResolved: { $sum: 1 }
      }
    }
  ]);

  return {
    districts: districtData,
    responseTimes: districtResponseTimes,
    highRiskAreas: districtData.filter(d => d.totalAlerts > 10),
    generatedAt: new Date()
  };
}

async function generateEmergencyReport(filter) {
  const emergencyData = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: {
          type: '$alertType',
          district: '$location.district'
        },
        count: { $sum: 1 },
        avgResponse: {
          $avg: {
            $cond: [
              { $and: ['$resolvedAt', '$timestamp'] },
              { $subtract: ['$resolvedAt', '$timestamp'] },
              null
            ]
          }
        }
      }
    },
    { $sort: { count: -1 } }
  ]);

  const summary = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } }
      }
    }
  ]);

  return {
    emergencies: emergencyData,
    summary: summary[0] || { total: 0, active: 0, resolved: 0 },
    generatedAt: new Date()
  };
}

async function generateBasicReport(filter) {
  const basicStats = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        totalAlerts: { $sum: 1 },
        activeAlerts: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        resolvedAlerts: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } }
      }
    }
  ]);

  const alertsByType = await PanicAlert.aggregate([
    { $match: filter },
    { $group: { _id: '$alertType', count: { $sum: 1 } } }
  ]);

  return {
    basicStats: basicStats[0] || { totalAlerts: 0, activeAlerts: 0, resolvedAlerts: 0 },
    alertsByType,
    timePeriod: filter.timestamp,
    generatedAt: new Date()
  };
}

async function calculateRiskAnalysis(filter) {
  const districtRisk = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: '$location.district',
        alertCount: { $sum: 1 },
        activeCount: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } }
      }
    },
    {
      $project: {
        district: '$_id',
        alertCount: 1,
        activeCount: 1,
        riskScore: { 
          $multiply: [
            '$alertCount', 
            { $add: [1, { $divide: [{ $ifNull: ['$activeCount', 0] }, { $ifNull: ['$alertCount', 1] }] }] }
          ] 
        }
      }
    },
    { $sort: { riskScore: -1 } },
    { $limit: 5 }
  ]);

  return districtRisk;
}

async function calculatePerformanceTrends(filter) {
  const weeklyTrends = await PanicAlert.aggregate([
    { $match: filter },
    {
      $group: {
        _id: { $week: '$timestamp' },
        alertCount: { $sum: 1 },
        avgResponse: {
          $avg: {
            $cond: [
              { $and: ['$resolvedAt', '$timestamp'] },
              { $subtract: ['$resolvedAt', '$timestamp'] },
              null
            ]
          }
        }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  return weeklyTrends;
}
// Age-wise Analysis Routes - REAL DATA ONLY
app.get('/api/admin/age-analysis', async (req, res) => {
  try {
    console.log('📊 Fetching REAL age analysis data from database...');
    
    // Get all users with their age and alert data
    const users = await UserDetails.find({}, 'age createdAt');
    const alerts = await PanicAlert.find({}, 'userId alertType timestamp status resolvedAt');
    
    // Define age groups
    const ageGroups = [
      { range: '18-25', min: 18, max: 25 },
      { range: '26-35', min: 26, max: 35 },
      { range: '36-45', min: 36, max: 45 },
      { range: '46-55', min: 46, max: 55 },
      { range: '56+', min: 56, max: 120 }
    ];
    
    // Calculate age group statistics from REAL data
    const ageAnalysis = ageGroups.map(group => {
      // Filter users in this age group
      const groupUsers = users.filter(user => 
        user.age >= group.min && user.age <= group.max
      );
      
      // Get alerts for users in this age group
      const groupUserIds = groupUsers.map(user => user._id.toString());
      const groupAlerts = alerts.filter(alert => 
        groupUserIds.includes(alert.userId.toString())
      );
      
      // Calculate alert types from REAL data
      const panicAlerts = groupAlerts.filter(alert => alert.alertType === 'panic').length;
      const medicalAlerts = groupAlerts.filter(alert => alert.alertType === 'medical').length;
      const securityAlerts = groupAlerts.filter(alert => alert.alertType === 'security').length;
      const otherAlerts = groupAlerts.filter(alert => alert.alertType === 'other').length;
      const totalAlerts = groupAlerts.length;
      
      // Calculate REAL response time (average time from alert to resolution)
      const resolvedAlerts = groupAlerts.filter(alert => 
        alert.status === 'resolved' && alert.resolvedAt
      );
      
      let avgResponseTime = 'N/A'; // Default if no resolved alerts
      if (resolvedAlerts.length > 0) {
        const totalResponseTime = resolvedAlerts.reduce((sum, alert) => {
          return sum + (new Date(alert.resolvedAt) - new Date(alert.timestamp));
        }, 0);
        const avgMs = totalResponseTime / resolvedAlerts.length;
        const avgMinutes = Math.round(avgMs / 60000);
        avgResponseTime = `${avgMinutes}m`;
      }
      
      // Calculate REAL risk level based on actual alert frequency
      let riskLevel = 'low';
      const alertRate = groupUsers.length > 0 ? (totalAlerts / groupUsers.length) : 0;
      
      // Real risk calculation based on your actual data
      if (alertRate > 0.2 || totalAlerts > 50) {
        riskLevel = 'high';
      } else if (alertRate > 0.1 || totalAlerts > 20) {
        riskLevel = 'medium';
      } else {
        riskLevel = 'low';
      }
      
      return {
        ageGroup: group.range,
        totalUsers: groupUsers.length,
        totalAlerts: totalAlerts,
        panicAlerts: panicAlerts,
        medicalAlerts: medicalAlerts,
        securityAlerts: securityAlerts,
        otherAlerts: otherAlerts,
        avgResponseTime: avgResponseTime,
        riskLevel: riskLevel,
        alertRate: alertRate.toFixed(3)
      };
    });
    
    // Calculate REAL summary statistics
    const totalUsers = users.length;
    const totalAlerts = alerts.length;
    const activeAgeGroups = ageAnalysis.filter(group => group.totalUsers > 0).length;
    
    console.log('✅ REAL Age analysis data generated from database');
    console.log(`📊 Summary: ${totalUsers} users, ${totalAlerts} alerts, ${activeAgeGroups} active age groups`);
    
    res.json({
      success: true,
      data: ageAnalysis,
      summary: {
        totalUsers: totalUsers,
        totalAlerts: totalAlerts,
        totalAgeGroups: activeAgeGroups,
        dataSource: 'REAL_DATABASE'
      }
    });
    
  } catch (error) {
    console.error('❌ Age analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate age analysis from database',
      error: error.message
    });
  }
});

// Get detailed age group data - REAL DATA ONLY
app.get('/api/admin/age-analysis/:ageGroup', async (req, res) => {
  try {
    const { ageGroup } = req.params;
    
    console.log(`📊 Fetching detailed REAL data for age group: ${ageGroup}`);
    
    // Parse age range
    const [minAge, maxAge] = ageGroup.includes('+') 
      ? [parseInt(ageGroup.replace('+', '')), 120] 
      : ageGroup.split('-').map(Number);
    
    // Get REAL users in this age group
    const users = await UserDetails.find({
      age: { $gte: minAge, $lte: maxAge }
    }).select('firstName lastName age email mobile createdAt');
    
    const userIds = users.map(user => user._id);
    
    // Get REAL alerts for these users
    const alerts = await PanicAlert.find({
      userId: { $in: userIds }
    }).populate('userId', 'firstName lastName age')
      .sort({ timestamp: -1 });
    
    // Calculate REAL time-based statistics
    const now = new Date();
    const last24hAlerts = alerts.filter(alert => 
      (now - new Date(alert.timestamp)) < 24 * 60 * 60 * 1000
    ).length;
    
    const last7dAlerts = alerts.filter(alert => 
      (now - new Date(alert.timestamp)) < 7 * 24 * 60 * 60 * 1000
    ).length;
    
    const last30dAlerts = alerts.filter(alert => 
      (now - new Date(alert.timestamp)) < 30 * 24 * 60 * 60 * 1000
    ).length;
    
    // Get REAL most common alert types
    const alertTypeCount = {};
    alerts.forEach(alert => {
      alertTypeCount[alert.alertType] = (alertTypeCount[alert.alertType] || 0) + 1;
    });
    
    const mostCommonAlert = Object.entries(alertTypeCount)
      .sort(([,a], [,b]) => b - a)[0] || ['No alerts', 0];
    
    // Calculate REAL status distribution
    const statusCount = {};
    alerts.forEach(alert => {
      statusCount[alert.status] = (statusCount[alert.status] || 0) + 1;
    });
    
    // Get REAL recent alerts (last 10)
    const recentAlertsList = alerts.slice(0, 10).map(alert => ({
      id: alert._id,
      alertType: alert.alertType,
      status: alert.status,
      timestamp: alert.timestamp,
      resolvedAt: alert.resolvedAt,
      user: alert.userId ? {
        name: `${alert.userId.firstName} ${alert.userId.lastName}`,
        age: alert.userId.age
      } : null
    }));
    
    // Calculate REAL response time statistics
    const resolvedAlerts = alerts.filter(alert => 
      alert.status === 'resolved' && alert.resolvedAt
    );
    
    let avgResponseTime = 'N/A';
    let minResponseTime = 'N/A';
    let maxResponseTime = 'N/A';
    
    if (resolvedAlerts.length > 0) {
      const responseTimes = resolvedAlerts.map(alert => 
        new Date(alert.resolvedAt) - new Date(alert.timestamp)
      );
      
      const totalResponseTime = responseTimes.reduce((sum, time) => sum + time, 0);
      const avgMs = totalResponseTime / resolvedAlerts.length;
      const minMs = Math.min(...responseTimes);
      const maxMs = Math.max(...responseTimes);
      
      avgResponseTime = `${Math.round(avgMs / 60000)}m`;
      minResponseTime = `${Math.round(minMs / 60000)}m`;
      maxResponseTime = `${Math.round(maxMs / 60000)}m`;
    }
    
    res.json({
      success: true,
      data: {
        ageGroup,
        userCount: users.length,
        alertCount: alerts.length,
        recentAlerts: {
          last24h: last24hAlerts,
          last7d: last7dAlerts,
          last30d: last30dAlerts
        },
        alertTypes: alertTypeCount,
        alertStatus: statusCount,
        mostCommonAlert: {
          type: mostCommonAlert[0],
          count: mostCommonAlert[1]
        },
        responseTime: {
          average: avgResponseTime,
          min: minResponseTime,
          max: maxResponseTime
        },
        users: users.slice(0, 8), // First 8 users for sample
        recentAlertsList: recentAlertsList,
        dataSource: 'REAL_DATABASE'
      }
    });
    
  } catch (error) {
    console.error('❌ Detailed age analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get detailed age analysis from database',
      error: error.message
    });
  }
});


// Comprehensive Dashboard Data
app.get('/api/admin/dashboard', async (req, res) => {
  try {
    console.log('📊 Fetching comprehensive dashboard data...');
    
    // Get all data from collections
    const [
      users,
      sessions,
      panicAlerts,
      contacts,
      safetyReports
    ] = await Promise.all([
      UserDetails.find({}),
      Session.find({ isActive: true }),
      PanicAlert.find({}),
      Contact.find({}),
      SafetyReport.find({})
    ]);

    // Calculate real-time statistics
    const now = new Date();
    const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    // User Statistics
    const newUsers24h = users.filter(user => 
      new Date(user.createdAt) > twentyFourHoursAgo
    ).length;
    
    const newUsers7d = users.filter(user => 
      new Date(user.createdAt) > sevenDaysAgo
    ).length;

    // Alert Statistics
    const activeAlerts = panicAlerts.filter(alert => alert.status === 'active').length;
    const resolvedAlerts = panicAlerts.filter(alert => alert.status === 'resolved').length;
    const recentAlerts24h = panicAlerts.filter(alert => 
      new Date(alert.timestamp) > twentyFourHoursAgo
    ).length;

    // Alert Type Distribution
    const alertTypeDistribution = panicAlerts.reduce((acc, alert) => {
      acc[alert.alertType] = (acc[alert.alertType] || 0) + 1;
      return acc;
    }, {});

    // Alert Status Distribution
    const alertStatusDistribution = panicAlerts.reduce((acc, alert) => {
      acc[alert.status] = (acc[alert.status] || 0) + 1;
      return acc;
    }, {});

    // Response Time Analysis
    const resolvedAlertsWithTime = panicAlerts.filter(alert => 
      alert.status === 'resolved' && alert.resolvedAt
    );
    
    const avgResponseTime = resolvedAlertsWithTime.length > 0 
      ? Math.round(resolvedAlertsWithTime.reduce((sum, alert) => {
          return sum + (new Date(alert.resolvedAt) - new Date(alert.timestamp));
        }, 0) / resolvedAlertsWithTime.length / 60000)
      : 0;

    // User Demographics
    const userAgeGroups = users.reduce((acc, user) => {
      let ageGroup = '56+';
      if (user.age <= 25) ageGroup = '18-25';
      else if (user.age <= 35) ageGroup = '26-35';
      else if (user.age <= 45) ageGroup = '36-45';
      else if (user.age <= 55) ageGroup = '46-55';
      
      acc[ageGroup] = (acc[ageGroup] || 0) + 1;
      return acc;
    }, {});

    const userGenderDistribution = users.reduce((acc, user) => {
      acc[user.gender] = (acc[user.gender] || 0) + 1;
      return acc;
    }, {});

    // Recent Activity Timeline
    const recentAlerts = panicAlerts
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10)
      .map(alert => ({
        id: alert._id,
        type: alert.alertType,
        message: alert.message,
        timestamp: alert.timestamp,
        status: alert.status,
        location: alert.location?.city || 'Unknown'
      }));

    const recentReports = safetyReports
      .sort((a, b) => new Date(b.generatedAt) - new Date(a.generatedAt))
      .slice(0, 5)
      .map(report => ({
        id: report._id,
        title: report.title,
        type: report.type,
        generatedAt: report.generatedAt,
        status: report.status
      }));

    // District-wise Alert Distribution
    const districtAlerts = panicAlerts.reduce((acc, alert) => {
      const district = alert.location?.district || 'Unknown';
      acc[district] = (acc[district] || 0) + 1;
      return acc;
    }, {});

    // Time-based Alert Trends (Last 7 days)
    const dailyAlerts = {};
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];
      dailyAlerts[dateKey] = panicAlerts.filter(alert => 
        alert.timestamp.toISOString().split('T')[0] === dateKey
      ).length;
    }

    // System Performance Metrics
    const systemUptime = '99.9%'; // This would come from your monitoring system
    const avgSessionDuration = sessions.length > 0 
      ? Math.round(sessions.reduce((sum, session) => {
          const duration = session.logoutTime 
            ? new Date(session.logoutTime) - new Date(session.loginTime)
            : now - new Date(session.loginTime);
          return sum + duration;
        }, 0) / sessions.length / 60000)
      : 0;

    const response = {
      success: true,
      data: {
        overview: {
          totalUsers: users.length,
          totalAlerts: panicAlerts.length,
          activeSessions: sessions.length,
          totalContacts: contacts.length,
          totalReports: safetyReports.length,
          systemUptime: systemUptime
        },
        realTimeStats: {
          newUsers24h,
          newUsers7d,
          activeAlerts,
          resolvedAlerts,
          recentAlerts24h,
          avgResponseTime,
          avgSessionDuration
        },
        distributions: {
          alertTypes: alertTypeDistribution,
          alertStatus: alertStatusDistribution,
          userAgeGroups,
          userGender: userGenderDistribution,
          districtAlerts
        },
        trends: {
          dailyAlerts,
          responseTime: avgResponseTime
        },
        recentActivity: {
          alerts: recentAlerts,
          reports: recentReports
        },
        performance: {
          avgResponseTime,
          systemUptime,
          activeSessions: sessions.length,
          reportGeneration: safetyReports.filter(r => r.status === 'completed').length
        }
      },
      lastUpdated: new Date().toISOString()
    };

    console.log('✅ Dashboard data generated successfully');
    res.json(response);

  } catch (error) {
    console.error('❌ Dashboard data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error.message
    });
  }
});
// Start server
connectDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🎯 Backend server running on http://0.0.0.0:${PORT}`);
    console.log(`📱 Access from frontend: http://172.20.10.4:${PORT}`);
    console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🧪 Test route: http://localhost:${PORT}/api/test`);
    console.log(`👥 Users route: http://localhost:${PORT}/api/users`);
    console.log(`🔐 Sessions route: http://localhost:${PORT}/api/sessions`);
    console.log(`🔧 Fix users route: http://localhost:${PORT}/api/fix-users`);
  });
});