// server/controllers/commentController.js
const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Post = require('../models/Post');

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

// Add comment to post
exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const userId = req.userId;
    const trimmedContent = content?.trim();

    if (!isObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    // Validate input
    if (!trimmedContent) {
      return res.status(400).json({ message: 'Comment cannot be empty' });
    }

    if (trimmedContent.length > 280) {
      return res.status(400).json({ message: 'Comment too long (max 280 characters)' });
    }

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Create comment
    const comment = await Comment.create({
      post: postId,
      author: userId,
      content: trimmedContent
    });

    // Populate author details
    await comment.populate('author', 'username profilePicture firstName lastName');

    // Add comment to post
    await Post.findByIdAndUpdate(postId, {
      $push: { comments: comment._id }
    });

    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all comments for a post
exports.getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    if (!isObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    const skip = (page - 1) * limit;

    const comments = await Comment.find({ post: postId })
      .populate('author', 'username profilePicture firstName lastName')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Comment.countDocuments({ post: postId });

    res.json({
      comments,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete comment
exports.deleteComment = async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const userId = req.userId;

    if (!isObjectId(postId) || !isObjectId(commentId)) {
      return res.status(400).json({ message: 'Invalid post or comment id' });
    }

    // Find comment
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.post.toString() !== postId) {
      return res.status(400).json({ message: 'Comment does not belong to this post' });
    }

    // Check authorization
    if (comment.author.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    // Delete comment
    await Comment.findByIdAndDelete(commentId);

    // Remove comment from post
    await Post.findByIdAndUpdate(postId, {
      $pull: { comments: commentId }
    });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Like/Unlike comment
exports.likeComment = async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const userId = req.userId;

    if (!isObjectId(postId) || !isObjectId(commentId)) {
      return res.status(400).json({ message: 'Invalid post or comment id' });
    }

    // Find comment
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.post.toString() !== postId) {
      return res.status(400).json({ message: 'Comment does not belong to this post' });
    }

    // Check if already liked
    const alreadyLiked = comment.likes.some(
      id => id.toString() === userId
    );

    if (alreadyLiked) {
      // Unlike
      comment.likes = comment.likes.filter(id => id.toString() !== userId);
    } else {
      // Like
      comment.likes.push(userId);
    }

    await comment.save();
    await comment.populate('author', 'username profilePicture firstName lastName');

    res.json({
      message: alreadyLiked ? 'Comment unliked' : 'Comment liked',
      comment
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
