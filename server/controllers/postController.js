// server/controllers/postController.js
const mongoose = require('mongoose');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

const getPagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 50);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const populatePost = async (post) => {
  await post.populate('author', 'username profilePicture firstName lastName');
  await post.populate({
    path: 'comments',
    populate: {
      path: 'author',
      select: 'username profilePicture firstName lastName'
    }
  });

  return post;
};

// Create post
exports.createPost = async (req, res) => {
  try {
    const { content, image } = req.body;
    const userId = req.userId;
    const trimmedContent = content?.trim() || '';
    const imageUrl = image?.trim() || '';

    if (!trimmedContent && !imageUrl) {
      return res.status(400).json({ message: 'Write something or add an image' });
    }

    if (trimmedContent.length > 280) {
      return res.status(400).json({ message: 'Post too long (max 280 characters)' });
    }

    const newPost = await Post.create({
      author: userId,
      content: trimmedContent,
      image: imageUrl
    });

    const populatedPost = await populatePost(newPost);
    
    res.status(201).json(populatedPost);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get feed (with pagination)
exports.getFeed = async (req, res) => {
  try {
    const userId = req.userId;
    const { page, limit, skip } = getPagination(req.query);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const posts = await Post.find({
      author: {
        $in: [userId, ...user.following]
      }
    })
      .populate('author', 'username profilePicture firstName lastName')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username profilePicture firstName lastName'
        }
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Post.countDocuments({
      author: {
        $in: [userId, ...user.following]
      }
    });

    res.json({
      posts,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single post
exports.getPost = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!isObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    const post = await Post.findById(postId)
      .populate('author', 'username profilePicture firstName lastName')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username profilePicture firstName lastName'
        }
      });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update post
exports.updatePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, image } = req.body;
    const userId = req.userId;
    const trimmedContent = content?.trim() || '';
    const imageUrl = image?.trim() || '';

    if (!isObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized to update this post' });
    }

    if (!trimmedContent && !imageUrl) {
      return res.status(400).json({ message: 'Write something or add an image' });
    }

    if (trimmedContent.length > 280) {
      return res.status(400).json({ message: 'Post too long (max 280 characters)' });
    }

    post.content = trimmedContent;

    if (image !== undefined) {
      post.image = imageUrl;
    }

    post.updatedAt = new Date();

    await post.save();
    await populatePost(post);

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete post
exports.deletePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.userId;

    if (!isObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    await Post.findByIdAndDelete(postId);
    await Comment.deleteMany({ post: postId });

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Like post
exports.likePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.userId;

    if (!isObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const alreadyLiked = post.likes.some(
      id => id.toString() === userId
    );
    
    if (alreadyLiked) {
      post.likes = post.likes.filter(id => id.toString() !== userId);
    } else {
      post.likes.push(userId);
    }

    await post.save();

    await populatePost(post);

    res.json({
      message: alreadyLiked ? 'Post unliked' : 'Post liked',
      post
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all likes on a post
exports.getLikes = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!isObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    const post = await Post.findById(postId)
      .populate('likes', 'username profilePicture firstName lastName');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.json({
      likes: post.likes,
      total: post.likes.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get posts by specific user (for profile)
exports.getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page, limit, skip } = getPagination(req.query);

    if (!isObjectId(userId)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const posts = await Post.find({ author: userId })
      .populate('author', 'username profilePicture firstName lastName')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username profilePicture firstName lastName'
        }
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Post.countDocuments({ author: userId });

    res.json({
      posts,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search posts by content
exports.searchPosts = async (req, res) => {
  try {
    const { query } = req.query;
    const searchQuery = query?.trim();

    if (!searchQuery) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const posts = await Post.find({
      content: { $regex: searchQuery, $options: 'i' }
    })
      .populate('author', 'username profilePicture firstName lastName')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username profilePicture firstName lastName'
        }
      })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
