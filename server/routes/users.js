const express = require('express');

const router = express.Router();

const auth = require('../middleware/auth');

const User = require('../models/User');
const userController = require('../controllers/userController');

// =========================
// Get All Users
// =========================
router.get('/', auth, async (req, res) => {

  try {

    const users = await User.find()
      .select('-password');

    res.json(users);

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
});

// =========================
// Search Users
// =========================
router.get('/search', auth, userController.searchUsers);

// =========================
// Update Current User Profile
// =========================
router.put('/profile', auth, userController.updateProfile);

// =========================
// Follow / Unfollow User
// =========================
router.post('/:userId/follow', auth, userController.followUser);

// =========================
// Get User By Username
// =========================
router.get('/:username', auth, userController.getUserProfile);

module.exports = router;
