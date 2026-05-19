import React, {
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API from '../hooks/useApi';
import { Heart, Loader, Trash2 } from 'lucide-react';

const getUserId = (value) => {
  if (!value) {
    return '';
  }

  return value._id || value.id || value;
};

const hasUser = (users, userId) => {
  return (users || []).some(
    item => getUserId(item) === userId
  );
};

const getCommentsFromResponse = (data) => {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.comments)) {
    return data.comments;
  }

  return [];
};

const getRenderableComments = (comments) => {
  return (comments || []).filter(
    comment => comment && typeof comment === 'object'
  );
};

export default function Comments({
  postId,
  comments: initialComments = [],
  onCommentAdded,
  onCommentDeleted,
  onCommentUpdated,
}) {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const currentUserId = getUserId(user);

  const [comments, setComments] = useState(
    getRenderableComments(initialComments)
  );
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');

  const fetchComments = useCallback(async () => {
    if (!postId) {
      return;
    }

    try {
      setLoadingComments(true);
      setError('');

      const response = await API.get(`/posts/${postId}/comments`, {
        params: { limit: 50 },
      });

      setComments(getCommentsFromResponse(response.data));
    } catch (err) {
      console.error('Error loading comments:', err);
      setError('Failed to load comments');
    } finally {
      setLoadingComments(false);
    }
  }, [postId]);

  useEffect(() => {
    setComments(getRenderableComments(initialComments));
    fetchComments();
  }, [fetchComments, initialComments]);

  const handleAddComment = async (e) => {
    e.preventDefault();

    const content = commentText.trim();

    if (!content) {
      return;
    }

    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const response = await API.post(`/posts/${postId}/comments`, {
        content,
      });

      setComments((currentComments) => [
        response.data,
        ...currentComments,
      ]);
      setCommentText('');

      if (onCommentAdded) {
        onCommentAdded(response.data);
      }
    } catch (err) {
      console.error('Error adding comment:', err);
      setError(
        err.response?.data?.message ||
          'Failed to add comment'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) {
      return;
    }

    try {
      setActionId(commentId);
      setError('');

      await API.delete(`/posts/${postId}/comments/${commentId}`);

      setComments((currentComments) =>
        currentComments.filter(
          comment => comment._id !== commentId
        )
      );

      if (onCommentDeleted) {
        onCommentDeleted(commentId);
      }
    } catch (err) {
      console.error('Error deleting comment:', err);
      setError(
        err.response?.data?.message ||
          'Failed to delete comment'
      );
    } finally {
      setActionId('');
    }
  };

  const handleLikeComment = async (commentId) => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setActionId(commentId);
      setError('');

      const response = await API.post(
        `/posts/${postId}/comments/${commentId}/like`
      );
      const updatedComment =
        response.data?.comment || response.data;

      setComments((currentComments) =>
        currentComments.map((comment) =>
          comment._id === updatedComment._id
            ? updatedComment
            : comment
        )
      );

      if (onCommentUpdated) {
        onCommentUpdated(updatedComment);
      }
    } catch (err) {
      console.error('Error liking comment:', err);
      setError(
        err.response?.data?.message ||
          'Failed to update comment like'
      );
    } finally {
      setActionId('');
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="pt-3">
      <form
        onSubmit={handleAddComment}
        className="mb-4"
      >
        <div className="flex gap-2">
          <img
            src={user?.profilePicture || 'https://via.placeholder.com/32'}
            alt={user?.username || ''}
            className="w-8 h-8 rounded-full flex-shrink-0 object-cover"
          />

          <div className="flex-1">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={280}
                className="min-w-0 flex-1 border rounded-full px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
              />

              <button
                type="submit"
                disabled={!commentText.trim() || submitting}
                className="inline-flex items-center gap-2 text-blue-500 hover:text-blue-600 font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {submitting && (
                  <Loader
                    size={16}
                    className="animate-spin"
                  />
                )}
                Post
              </button>
            </div>

            {commentText && (
              <p className="text-gray-500 text-xs mt-1 text-right">
                {commentText.length}/280
              </p>
            )}
          </div>
        </div>
      </form>

      {error && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </div>
      )}

      {loadingComments ? (
        <div className="flex justify-center py-4 text-blue-500">
          <Loader
            size={22}
            className="animate-spin"
          />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-4">
          No comments yet
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const authorId = getUserId(comment.author);
            const canDelete =
              currentUserId && currentUserId === authorId;
            const isLiked = hasUser(
              comment.likes,
              currentUserId
            );
            const isBusy = actionId === comment._id;

            return (
              <div
                key={comment._id}
                className="flex gap-2"
              >
                <img
                  src={comment.author?.profilePicture || 'https://via.placeholder.com/32'}
                  alt={comment.author?.username || ''}
                  className="w-8 h-8 rounded-full flex-shrink-0 cursor-pointer hover:opacity-80 transition object-cover"
                  onClick={() => navigate(`/profile/${comment.author?.username}`)}
                />

                <div className="flex-1 bg-white rounded-lg p-3 border border-gray-100">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="min-w-0">
                      <button
                        type="button"
                        className="font-semibold text-sm cursor-pointer hover:text-blue-500 transition"
                        onClick={() => navigate(`/profile/${comment.author?.username}`)}
                      >
                        {comment.author?.username}
                      </button>

                      <span className="text-gray-500 text-xs ml-2">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment._id)}
                        disabled={isBusy}
                        className="text-red-500 hover:bg-red-50 p-1 rounded transition disabled:opacity-50"
                        title="Delete comment"
                      >
                        {isBusy ? (
                          <Loader
                            size={14}
                            className="animate-spin"
                          />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    )}
                  </div>

                  <p className="text-gray-800 text-sm mb-2 break-words">
                    {comment.content}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleLikeComment(comment._id)}
                    disabled={isBusy}
                    className={`flex items-center gap-1 text-xs transition disabled:opacity-50 ${
                      isLiked
                        ? 'text-red-500'
                        : 'text-gray-500 hover:text-red-500'
                    }`}
                  >
                    <Heart
                      size={14}
                      fill={isLiked ? 'currentColor' : 'none'}
                    />
                    {comment.likes?.length || 0}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
