const User = require('../models/User');
const mongoose = require('mongoose');

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

// Get user profile
exports.getUserProfile = async (req, res) => {
  try {
    const username = req.params.username?.trim().toLowerCase();

    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }
    
    const user = await User.findOne({ username })
      .populate('followers', 'username profilePicture firstName lastName bio')
      .populate('following', 'username profilePicture firstName lastName bio')
      .select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Follow user
exports.followUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.userId;

    if (!isObjectId(userId)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    if (userId === currentUserId) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    const userToFollow = await User.findById(userId);
    const currentUser = await User.findById(currentUserId);

    if (!userToFollow || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const alreadyFollowing = currentUser.following.some(
      id => id.toString() === userId
    );

    if (alreadyFollowing) {
      // Unfollow
      currentUser.following = currentUser.following.filter(id => id.toString() !== userId);
      userToFollow.followers = userToFollow.followers.filter(id => id.toString() !== currentUserId);
    } else {
      // Follow
      const alreadyInFollowing = currentUser.following.some(
        id => id.toString() === userId
      );
      const alreadyInFollowers = userToFollow.followers.some(
        id => id.toString() === currentUserId
      );

      if (!alreadyInFollowers) {
        userToFollow.followers.push(currentUserId);
      }

      if (!alreadyInFollowing) {
        currentUser.following.push(userId);
      }
    }

    await currentUser.save();
    await userToFollow.save();

    const updatedUser = await User.findById(userId)
      .populate('followers', 'username profilePicture firstName lastName')
      .populate('following', 'username profilePicture firstName lastName')
      .select('-password');

    res.json({
      message: alreadyFollowing ? 'Unfollowed' : 'Followed',
      isFollowing: !alreadyFollowing,
      followerCount: updatedUser.followers.length,
      followingCount: updatedUser.following.length,
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update profile
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.userId;
    const {
      firstName = '',
      lastName = '',
      bio = '',
      location = '',
      website = '',
      profilePicture,
    } = req.body;

    if (bio.length > 160) {
      return res.status(400).json({
        message: 'Bio must be 160 characters or less'
      });
    }

    const updates = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      bio: bio.trim(),
      location: location.trim(),
      website: website.trim(),
    };

    if (profilePicture !== undefined) {
      updates.profilePicture = profilePicture;
    }

    const user = await User.findByIdAndUpdate(
      userId,
      updates,
      {
        new: true,
        runValidators: true
      }
    )
      .populate('followers', 'username profilePicture firstName lastName')
      .populate('following', 'username profilePicture firstName lastName')
      .select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search users
exports.searchUsers = async (req, res) => {
  try {
    const searchQuery = req.query.query?.trim();

    if (!searchQuery) {
      return res.json([]);
    }

    const users = await User.find({
      $or: [
        { username: { $regex: searchQuery, $options: 'i' } },
        { firstName: { $regex: searchQuery, $options: 'i' } },
        { lastName: { $regex: searchQuery, $options: 'i' } }
      ]
    })
      .select('-password')
      .limit(10);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
