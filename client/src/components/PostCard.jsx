import React, {
  useEffect,
  useState,
  useContext
} from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API from '../hooks/useApi';
import Comments from './Comments';
import {
  Edit3,
  Heart,
  Image,
  Loader,
  MessageCircle,
  MoreHorizontal,
  Save,
  Share2,
  Trash2,
  X
} from 'lucide-react';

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

const getCommentId = (comment) => {
  return getUserId(comment);
};

export default function PostCard({
  post,
  onDelete,
  onLike,
  onUpdate
}) {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [showComments, setShowComments] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [postData, setPostData] = useState(post);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [editImageUrl, setEditImageUrl] = useState(post.image || '');
  const [editImagePreview, setEditImagePreview] = useState(post.image || '');
  const [editImageFile, setEditImageFile] = useState(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const currentUserId = getUserId(user);
  const authorId = getUserId(postData.author);
  const isLiked = hasUser(postData.likes, currentUserId);
  const canDelete = currentUserId && currentUserId === authorId;

  useEffect(() => {
    setPostData(post);
  }, [post]);

  const handleLike = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setIsLiking(true);
      const response = await API.post(`/posts/${postData._id}/like`);
      const updatedPost = response.data?.post || response.data;

      setPostData(updatedPost);

      if (onLike) {
        onLike(updatedPost);
      }
    } catch (err) {
      console.error('Error liking post:', err);
    } finally {
      setIsLiking(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;

    try {
      await API.delete(`/posts/${postData._id}`);
      if (onDelete) {
        onDelete(postData._id);
      }
    } catch (err) {
      console.error('Error deleting post:', err);
      alert('Failed to delete post');
    }
  };

  const openEditModal = () => {
    setEditContent(postData.content || '');
    setEditImageUrl(postData.image || '');
    setEditImagePreview(postData.image || '');
    setEditImageFile(null);
    setEditError('');
    setShowMenu(false);
    setIsEditing(true);
  };

  const closeEditModal = () => {
    if (isSavingEdit) {
      return;
    }

    setIsEditing(false);
    setEditError('');
  };

  const handleEditImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) {
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setEditError('Image size must be less than 5MB');
      return;
    }

    setEditImageFile(file);
    setEditImageUrl('');
    setEditError('');

    const reader = new FileReader();

    reader.onloadend = () => {
      setEditImagePreview(reader.result);
    };

    reader.readAsDataURL(file);
  };

  const removeEditImage = () => {
    setEditImageFile(null);
    setEditImageUrl('');
    setEditImagePreview('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    if (!editContent.trim() && !editImagePreview) {
      setEditError('Write something or add an image');
      return;
    }

    try {
      setIsSavingEdit(true);
      setEditError('');

      let imageUrl = editImageUrl;

      if (editImageFile) {
        const formData = new FormData();
        formData.append('image', editImageFile);

        const uploadResponse = await API.post(
          '/upload',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        imageUrl = uploadResponse.data.imageUrl;
      }

      const response = await API.put(`/posts/${postData._id}`, {
        content: editContent,
        image: imageUrl,
      });

      setPostData(response.data);

      if (onUpdate) {
        onUpdate(response.data);
      }

      setIsEditing(false);
    } catch (err) {
      console.error('Error updating post:', err);
      setEditError(
        err.response?.data?.message ||
          'Failed to update post'
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleShare = () => {
    const postUrl = `${window.location.origin}/post/${postData._id}`;
    navigator.clipboard.writeText(postUrl);
    alert('Post link copied to clipboard!');
  };

  const handleCommentAdded = (comment) => {
    setPostData((currentPost) => ({
      ...currentPost,
      comments: [
        comment,
        ...(currentPost.comments || []),
      ],
    }));
  };

  const handleCommentDeleted = (commentId) => {
    setPostData((currentPost) => ({
      ...currentPost,
      comments: (currentPost.comments || []).filter(
        comment => getCommentId(comment) !== commentId
      ),
    }));
  };

  const handleCommentUpdated = (updatedComment) => {
    setPostData((currentPost) => ({
      ...currentPost,
      comments: (currentPost.comments || []).map((comment) =>
        getCommentId(comment) === updatedComment._id
          ? updatedComment
          : comment
      ),
    }));
  };

  const formatDate = (date) => {
    const now = new Date();
    const postDate = new Date(date);
    const diffInSeconds = Math.floor((now - postDate) / 1000);

    if (diffInSeconds < 60) return 'now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return postDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-white rounded-lg shadow mb-4 border border-gray-200 hover:shadow-md transition overflow-hidden">
      {/* Post Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div className="flex gap-3 flex-1">
            <img
              src={postData.author?.profilePicture || 'https://via.placeholder.com/48'}
              alt={postData.author?.username}
              className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition"
              onClick={() => navigate(`/profile/${postData.author?.username}`)}
            />
            <div className="flex-1">
              <div
                className="cursor-pointer hover:text-blue-500 transition"
                onClick={() => navigate(`/profile/${postData.author?.username}`)}
              >
                <h3 className="font-bold text-sm">
                  {postData.author?.firstName} {postData.author?.lastName}
                </h3>
                <p className="text-gray-500 text-xs">@{postData.author?.username}</p>
              </div>
            </div>
            <span className="text-gray-500 text-xs whitespace-nowrap">
              {formatDate(postData.createdAt)}
            </span>
          </div>

          {/* Menu Button */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1 hover:bg-gray-100 rounded-full transition"
            >
              <MoreHorizontal size={16} className="text-gray-500" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-8 bg-white border rounded-lg shadow-lg z-10">
                {canDelete && (
                  <>
                    <button
                      onClick={openEditModal}
                      className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 transition text-sm flex items-center gap-2"
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>

                    <button
                      onClick={() => {
                        handleDelete();
                        setShowMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-red-500 hover:bg-red-50 transition text-sm flex items-center gap-2"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    handleShare();
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 transition text-sm flex items-center gap-2"
                >
                  <Share2 size={14} />
                  Share
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Post Content */}
      <div className="px-4 py-3">
        <p className="text-gray-800 text-sm leading-relaxed mb-3">
          {postData.content}
        </p>
        {postData.image && (
          <div className="mb-3 aspect-[4/5] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
            <img
              src={postData.image}
              alt="Post"
              className="h-full w-full cursor-pointer object-contain transition hover:opacity-90"
            />
          </div>
        )}
      </div>

      {/* Post Stats */}
      <div className="px-4 py-2 border-y border-gray-100 text-gray-500 text-xs flex justify-between">
        <span className="cursor-pointer hover:text-blue-500 transition">
          {postData.likes?.length || 0} Likes
        </span>
        <button
          type="button"
          onClick={() => setShowComments(!showComments)}
          className="cursor-pointer hover:text-blue-500 transition"
        >
          {postData.comments?.length || 0} Comments
        </button>
      </div>

      {/* Post Actions */}
      <div className="px-4 py-2 flex justify-around text-gray-500">
        <button
          onClick={handleLike}
          disabled={isLiking}
          className={`flex items-center gap-2 hover:text-blue-500 transition text-sm font-semibold py-2 px-4 rounded hover:bg-blue-50 ${
            isLiked ? 'text-red-500' : ''
          } disabled:opacity-50`}
          title={isLiked ? 'Unlike' : 'Like'}
        >
          <Heart size={18} fill={isLiked ? 'currentColor' : 'none'} />
          Like
        </button>
        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 hover:text-blue-500 transition text-sm font-semibold py-2 px-4 rounded hover:bg-blue-50"
          title="Comment"
        >
          <MessageCircle size={18} />
          Comment
        </button>
        <button
          onClick={handleShare}
          className="flex items-center gap-2 hover:text-blue-500 transition text-sm font-semibold py-2 px-4 rounded hover:bg-blue-50"
          title="Share"
        >
          <Share2 size={18} />
          Share
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
          <Comments
            postId={postData._id}
            comments={postData.comments || []}
            onCommentAdded={handleCommentAdded}
            onCommentDeleted={handleCommentDeleted}
            onCommentUpdated={handleCommentUpdated}
          />
        </div>
      )}

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h3 className="text-lg font-bold">
                Edit Post
              </h3>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={isSavingEdit}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleEditSubmit}
              className="space-y-4 px-5 py-4"
            >
              <div>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  maxLength={280}
                  rows={5}
                  className="w-full resize-none rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />

                <p className="mt-1 text-right text-xs text-gray-500">
                  {editContent.length}/280
                </p>
              </div>

              {editImagePreview && (
                <div className="relative aspect-[4/5] w-full max-w-md overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                  <img
                    src={editImagePreview}
                    alt="Preview"
                    className="h-full w-full object-contain"
                  />

                  <button
                    type="button"
                    onClick={removeEditImage}
                    disabled={isSavingEdit}
                    className="absolute right-2 top-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600 disabled:opacity-50"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              {editError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {editError}
                </div>
              )}

              <div className="flex items-center justify-between border-t pt-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-blue-500 hover:bg-blue-50">
                  <Image size={18} />
                  Image

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEditImageChange}
                    disabled={isSavingEdit}
                    className="hidden"
                  />
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    disabled={isSavingEdit}
                    className="rounded-full px-5 py-2 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      (!editContent.trim() && !editImagePreview) ||
                      isSavingEdit
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-blue-500 px-5 py-2 font-semibold text-white hover:bg-blue-600 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSavingEdit ? (
                      <Loader
                        size={18}
                        className="animate-spin"
                      />
                    ) : (
                      <Save size={18} />
                    )}

                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
