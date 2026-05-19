const express = require('express');

const router = express.Router();

const auth = require('../middleware/auth');

const mongoose = require('mongoose');

const Message = require('../models/Message');
const User = require('../models/User');

router.get('/:userId', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.userId)) {
      return res.status(400).json({
        message: 'Invalid user id',
      });
    }

    const otherUser = await User.exists({
      _id: req.params.userId,
    });

    if (!otherUser) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    const messages = await Message.find({
      $or: [
        {
          sender: req.userId,
          receiver: req.params.userId,
        },

        {
          sender: req.params.userId,
          receiver: req.userId,
        },
      ],
    })
      .sort({ createdAt: 1 })
      .limit(100);

    res.json(messages);

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
});

router.delete('/conversation/:userId', auth, async (req, res) => {
  try {
    const otherUserId = req.params.userId;

    if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
      return res.status(400).json({
        message: 'Invalid user id',
      });
    }

    const otherUser = await User.exists({
      _id: otherUserId,
    });

    if (!otherUser) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    const result = await Message.deleteMany({
      $or: [
        {
          sender: req.userId,
          receiver: otherUserId,
        },

        {
          sender: otherUserId,
          receiver: req.userId,
        },
      ],
    });

    const io = req.app.get('io');
    const getOnlineUserSocketId = req.app.get('getOnlineUserSocketId');
    const otherSocketId = getOnlineUserSocketId?.(otherUserId);

    if (io && otherSocketId) {
      io.to(otherSocketId).emit('chatCleared', {
        userId: req.userId,
      });
    }

    res.json({
      message: 'Chat deleted successfully',
      deletedCount: result.deletedCount,
    });

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
});

router.delete('/:messageId', auth, async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        message: 'Invalid message id',
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        message: 'Message not found',
      });
    }

    const senderId = message.sender.toString();
    const receiverId = message.receiver.toString();

    if (senderId !== req.userId && receiverId !== req.userId) {
      return res.status(403).json({
        message: 'Not authorized to delete this message',
      });
    }

    await Message.findByIdAndDelete(messageId);

    const otherUserId = senderId === req.userId
      ? receiverId
      : senderId;
    const io = req.app.get('io');
    const getOnlineUserSocketId = req.app.get('getOnlineUserSocketId');
    const otherSocketId = getOnlineUserSocketId?.(otherUserId);

    if (io && otherSocketId) {
      io.to(otherSocketId).emit('messageDeleted', {
        messageId,
      });
    }

    res.json({
      message: 'Message deleted successfully',
      messageId,
    });

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
