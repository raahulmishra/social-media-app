const express = require('express');
const postController = require('../controllers/postController');
const commentController = require('../controllers/commentController');
const auth = require('../middleware/auth');

const router = express.Router();

// Post routes
router.post('/', auth, postController.createPost);
router.get('/feed', auth, postController.getFeed);
router.get('/user/:userId', auth, postController.getUserPosts);
router.get('/search/query', auth, postController.searchPosts);
router.get('/:postId', auth, postController.getPost);
router.put('/:postId', auth, postController.updatePost);
router.delete('/:postId', auth, postController.deletePost);

// Like routes
router.post('/:postId/like', auth, postController.likePost);
router.get('/:postId/likes', auth, postController.getLikes);

// Comment routes
router.post('/:postId/comments', auth, commentController.addComment);
router.get('/:postId/comments', auth, commentController.getComments);
router.delete('/:postId/comments/:commentId', auth, commentController.deleteComment);
router.post('/:postId/comments/:commentId/like', auth, commentController.likeComment);

module.exports = router;
