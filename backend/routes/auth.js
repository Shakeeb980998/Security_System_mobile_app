const express = require('express');
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

// Sync user from Clerk to MongoDB
router.post('/sync-user', requireAuth, async (req, res) => {
  try {
    const { userId } = req.auth;
    const clerkUser = req.auth;

    console.log('Syncing user:', userId);

    // Create or update user in MongoDB
    const user = await User.findOneAndUpdate(
      { clerkId: userId },
      {
        email: clerkUser.primaryEmailAddressEmailAddress,
        name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'User',
        profileImage: clerkUser.profileImageUrl,
        lastLogin: new Date()
      },
      { 
        upsert: true, 
        new: true,
        setDefaultsOnInsert: true 
      }
    );

    res.json({ 
      success: true, 
      message: 'User synced successfully',
      user: {
        id: user._id,
        clerkId: user.clerkId,
        email: user.email,
        name: user.name,
        profileImage: user.profileImage,
        emergencyContacts: user.emergencyContacts
      }
    });
  } catch (error) {
    console.error('Error syncing user:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to sync user: ' + error.message 
    });
  }
});

// Get current user profile
router.get('/profile', requireAuth, async (req, res) => {
  try {
    const { userId } = req.auth;
    const user = await User.findOne({ clerkId: userId });
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        error: 'User not found in database' 
      });
    }

    res.json({ 
      success: true,
      user 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Update user profile
router.put('/profile', requireAuth, async (req, res) => {
  try {
    const { userId } = req.auth;
    const { name, phone, emergencyContacts } = req.body;

    const user = await User.findOneAndUpdate(
      { clerkId: userId },
      { 
        name, 
        phone,
        emergencyContacts,
        updatedAt: new Date()
      },
      { new: true }
    );

    res.json({ 
      success: true,
      message: 'Profile updated successfully',
      user 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Test protected route
router.get('/test', requireAuth, (req, res) => {
  res.json({ 
    success: true,
    message: 'Protected route works!',
    user: req.auth 
  });
});

module.exports = router;