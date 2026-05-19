import React, {
  useState,
  useEffect,
  useContext
} from 'react';

import {
  useNavigate,
  useParams
} from 'react-router-dom';

import { AuthContext } from '../context/AuthContext';
import { usePresence } from '../context/PresenceContext';

import API from '../hooks/useApi';

import PostCard from '../components/PostCard';
import {
  Edit3,
  ExternalLink,
  Grid,
  Image,
  Loader,
  MapPin,
  MessageCircle,
  Save,
  UserCheck,
  UserPlus,
  X
} from 'lucide-react';

const getPostsFromResponse = (data) => {

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.posts)) {
    return data.posts;
  }

  return [];
};

const getUserId = (user) => {

  if (!user) {
    return '';
  }

  return user._id || user.id || user;
};

const hasUser = (users, userId) => {

  return (users || []).some(
    user => getUserId(user) === userId
  );
};

const getWebsiteUrl = (website) => {

  if (!website) {
    return '';
  }

  return website.startsWith('http://') ||
    website.startsWith('https://')
    ? website
    : `https://${website}`;
};

const createAdjustedProfilePictureFile = (imageSource, crop) => {
  return new Promise((resolve, reject) => {
    const image = document.createElement('img');

    image.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 512;
      const zoom = crop.zoom || 1;
      const positionX = crop.x ?? 50;
      const positionY = crop.y ?? 50;
      const scale =
        Math.max(size / image.width, size / image.height) * zoom;
      const drawWidth = image.width * scale;
      const drawHeight = image.height * scale;
      const drawX = (size - drawWidth) * (positionX / 100);
      const drawY = (size - drawHeight) * (positionY / 100);
      const context = canvas.getContext('2d');

      canvas.width = size;
      canvas.height = size;

      context.drawImage(
        image,
        drawX,
        drawY,
        drawWidth,
        drawHeight
      );

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to adjust profile photo'));
          return;
        }

        resolve(
          new File([blob], 'profile-photo.webp', {
            type: 'image/webp',
          })
        );
      }, 'image/webp', 0.92);
    };

    image.onerror = () => {
      reject(new Error('Failed to load profile photo'));
    };

    image.src = imageSource;
  });
};

export default function Profile() {

  const { username } = useParams();
  const navigate = useNavigate();
  const {
    user: currentUser,
    updateUser
  } = useContext(AuthContext);
  const { isUserOnline } = usePresence();

  const [userProfile, setUserProfile] =
    useState(null);

  const [userPosts, setUserPosts] =
    useState([]);

  const [selectedPost, setSelectedPost] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [followLoading, setFollowLoading] =
    useState(false);

  const [actionError, setActionError] =
    useState('');

  const [showEditModal, setShowEditModal] =
    useState(false);

  const [editLoading, setEditLoading] =
    useState(false);

  const [editError, setEditError] =
    useState('');

  const [editForm, setEditForm] =
    useState({
      firstName: '',
      lastName: '',
      bio: '',
      location: '',
      website: '',
    });

  const [profilePictureFile, setProfilePictureFile] =
    useState(null);

  const [profilePicturePreview, setProfilePicturePreview] =
    useState('');

  const [profilePictureUrl, setProfilePictureUrl] =
    useState('');

  const [profilePictureCrop, setProfilePictureCrop] =
    useState({
      zoom: 1,
      x: 50,
      y: 50,
    });

  const [activeUserList, setActiveUserList] =
    useState(null);

  const currentUserId = getUserId(currentUser);
  const profileUserId = getUserId(userProfile);

  const isOwnProfile =
    currentUserId &&
    profileUserId &&
    currentUserId === profileUserId;

  const isFollowing =
    !isOwnProfile &&
    hasUser(userProfile?.followers, currentUserId);

  const websiteUrl = getWebsiteUrl(userProfile?.website);
  const isProfileOnline = isUserOnline(profileUserId);

  const activeListUsers =
    activeUserList === 'followers'
      ? userProfile?.followers || []
      : activeUserList === 'following'
        ? userProfile?.following || []
        : [];

  const activeListTitle =
    activeUserList === 'followers'
      ? 'Followers'
      : 'Following';

  useEffect(() => {

    fetchProfile();

  }, [username]);

  const fetchProfile = async () => {

    try {

      setLoading(true);
      setError('');
      setActionError('');

      // =========================
      // Fetch User
      // =========================
      const userRes = await API.get(
        `/users/${username}`
      );

      setUserProfile(userRes.data);

      // =========================
      // Fetch Posts
      // =========================
      const postsRes = await API.get(
        `/posts/user/${userRes.data._id}`
      );

      setUserPosts(
        getPostsFromResponse(postsRes.data)
      );

    } catch (err) {

      console.error(err);

      setError('Failed to load profile');
      setUserProfile(null);
      setUserPosts([]);
      setSelectedPost(null);

    } finally {

      setLoading(false);
    }
  };

  const handleDeletePost = (postId) => {

    setUserPosts((currentPosts) =>
      currentPosts.filter(
        post => post._id !== postId
      )
    );

    setSelectedPost((currentPost) =>
      currentPost?._id === postId ? null : currentPost
    );
  };

  const handleUpdatePost = (updatedPost) => {

    setUserPosts((currentPosts) =>
      currentPosts.map((post) =>
        post._id === updatedPost._id
          ? updatedPost
          : post
      )
    );

    setSelectedPost((currentPost) =>
      currentPost?._id === updatedPost._id
        ? updatedPost
        : currentPost
    );
  };

  const handleFollow = async () => {

    if (!userProfile?._id || followLoading) {
      return;
    }

    try {

      setFollowLoading(true);
      setActionError('');

      const response = await API.post(
        `/users/${userProfile._id}/follow`
      );

      if (response.data?.user) {
        setUserProfile(response.data.user);
      }

    } catch (err) {

      console.error(err);

      setActionError(
        err.response?.data?.message ||
          'Failed to update follow status'
      );

    } finally {

      setFollowLoading(false);
    }
  };

  const openUserList = (type) => {
    setActiveUserList(type);
  };

  const closeUserList = () => {
    setActiveUserList(null);
  };

  const openUserProfile = (listUser) => {
    if (!listUser?.username) {
      return;
    }

    closeUserList();
    setSelectedPost(null);
    navigate(`/profile/${listUser.username}`);
  };

  const openEditModal = () => {
    const currentProfilePicture =
      userProfile?.profilePicture ||
      'https://via.placeholder.com/150';

    setEditForm({
      firstName: userProfile?.firstName || '',
      lastName: userProfile?.lastName || '',
      bio: userProfile?.bio || '',
      location: userProfile?.location || '',
      website: userProfile?.website || '',
    });

    setProfilePictureFile(null);
    setProfilePicturePreview(currentProfilePicture);
    setProfilePictureUrl(currentProfilePicture);
    setProfilePictureCrop({
      zoom: 1,
      x: 50,
      y: 50,
    });
    setEditError('');
    setShowEditModal(true);
  };

  const closeEditModal = () => {

    if (editLoading) {
      return;
    }

    setShowEditModal(false);
    setEditError('');
  };

  const handleProfilePictureChange = (e) => {

    const file = e.target.files[0];

    if (!file) {
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setEditError('Profile photo must be less than 5MB');
      return;
    }

    setProfilePictureFile(file);
    setProfilePictureUrl('');
    setProfilePictureCrop({
      zoom: 1,
      x: 50,
      y: 50,
    });
    setEditError('');

    const reader = new FileReader();

    reader.onloadend = () => {
      setProfilePicturePreview(reader.result);
    };

    reader.readAsDataURL(file);
  };

  const handleEditChange = (e) => {

    const { name, value } = e.target;

    setEditForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  };

  const handleProfilePictureCropChange = (name, value) => {
    setProfilePictureCrop((currentCrop) => ({
      ...currentCrop,
      [name]: Number(value),
    }));
  };

  const handleEditSubmit = async (e) => {

    e.preventDefault();

    try {

      setEditLoading(true);
      setEditError('');

      let nextProfilePicture = profilePictureUrl;

      if (profilePictureFile) {
        const formData = new FormData();
        const adjustedProfilePicture =
          await createAdjustedProfilePictureFile(
            profilePicturePreview,
            profilePictureCrop
          );

        formData.append('image', adjustedProfilePicture);

        const uploadResponse = await API.post(
          '/upload',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        nextProfilePicture = uploadResponse.data.imageUrl;
      }

      const response = await API.put(
        '/users/profile',
        {
          ...editForm,
          profilePicture: nextProfilePicture,
        }
      );

      const updatedProfile = response.data;

      setUserProfile(updatedProfile);
      updateUser({
        id: updatedProfile._id,
        _id: updatedProfile._id,
        username: updatedProfile.username,
        email: updatedProfile.email,
        firstName: updatedProfile.firstName,
        lastName: updatedProfile.lastName,
        profilePicture: updatedProfile.profilePicture,
      });

      setShowEditModal(false);

    } catch (err) {

      console.error(err);

      setEditError(
        err.response?.data?.message ||
          'Failed to update profile'
      );

    } finally {

      setEditLoading(false);
    }
  };

  if (loading) {

    return (
      <div className="flex justify-center items-center min-h-screen">
        <h1 className="text-2xl">
          Loading...
        </h1>
      </div>
    );
  }

  if (error) {

    return (
      <div className="text-center mt-10 text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">

      {/* ========================= */}
      {/* Profile Header */}
      {/* ========================= */}

      <div className="mb-8 border-b border-gray-200 pb-8">

        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-12">

          <div className="relative mx-auto sm:mx-0">
            <img
              src={
                userProfile?.profilePicture ||
                'https://via.placeholder.com/150'
              }
              alt=""
              className="h-28 w-28 rounded-full object-cover sm:h-36 sm:w-36"
            />

            {isProfileOnline && (
              <span className="absolute bottom-2 right-2 h-5 w-5 rounded-full border-4 border-gray-50 bg-green-500 sm:h-6 sm:w-6" />
            )}
          </div>

          <div className="flex-1 min-w-0">

            <h1 className="text-2xl font-bold">
              {userProfile?.firstName}{' '}
              {userProfile?.lastName}
            </h1>

            <p className="text-gray-500">
              @{userProfile?.username}
            </p>

            {isProfileOnline && (
              <p className="mt-1 text-sm font-semibold text-green-600">
                Active now
              </p>
            )}

            {userProfile?.bio && (
              <p className="mt-2">
                {userProfile.bio}
              </p>
            )}

            {(userProfile?.location || websiteUrl) && (
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-500">

                {userProfile?.location && (
                  <div className="flex items-center gap-1">
                    <MapPin size={16} />
                    {userProfile.location}
                  </div>
                )}

                {websiteUrl && (
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-blue-500 hover:text-blue-600"
                  >
                    <ExternalLink size={16} />
                    {userProfile.website}
                  </a>
                )}
              </div>
            )}

            <div className="flex gap-6 mt-3">

              <div>
                <span className="font-bold">
                  {userPosts.length}
                </span>{' '}
                Posts
              </div>

              <button
                type="button"
                onClick={() => openUserList('followers')}
                className="text-left hover:text-blue-500 transition"
              >
                <span className="font-bold">
                  {
                    userProfile?.followers
                      ?.length || 0
                  }
                </span>{' '}
                Followers
              </button>

              <button
                type="button"
                onClick={() => openUserList('following')}
                className="text-left hover:text-blue-500 transition"
              >
                <span className="font-bold">
                  {
                    userProfile?.following
                      ?.length || 0
                  }
                </span>{' '}
                Following
              </button>
            </div>

            {isOwnProfile && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-gray-300 text-gray-800 font-semibold hover:bg-gray-100 transition"
                >
                  <Edit3 size={18} />
                  Edit Profile
                </button>
              </div>
            )}

            {!isOwnProfile && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={`inline-flex items-center gap-2 px-5 py-2 rounded-full font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed ${
                    isFollowing
                      ? 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                      : 'bg-blue-500 text-white hover:bg-blue-600'
                  }`}
                >
                  {followLoading ? (
                    <Loader
                      size={18}
                      className="animate-spin"
                    />
                  ) : isFollowing ? (
                    <UserCheck size={18} />
                  ) : (
                    <UserPlus size={18} />
                  )}

                  {isFollowing ? 'Following' : 'Follow'}
                </button>

                {actionError && (
                  <p className="mt-2 text-sm text-red-500">
                    {actionError}
                  </p>
                )}
              </div>
            )}

          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">

            <div className="flex items-center justify-between border-b px-5 py-4">
              <h3 className="text-lg font-bold">
                Edit Profile
              </h3>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={editLoading}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleEditSubmit}
              className="space-y-4 px-5 py-4"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex flex-col items-center gap-3">
                  <div className="h-28 w-28 overflow-hidden rounded-full border border-gray-200 bg-gray-100">
                    <img
                      src={
                        profilePicturePreview ||
                        'https://via.placeholder.com/150'
                      }
                      alt={userProfile?.username || ''}
                      className="h-full w-full object-cover"
                      style={{
                        objectPosition:
                          `${profilePictureCrop.x}% ${profilePictureCrop.y}%`,
                        transform: `scale(${profilePictureCrop.zoom})`,
                      }}
                    />
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100">
                    <Image size={18} />
                    Change Photo

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureChange}
                      disabled={editLoading}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid flex-1 gap-3">
                  <label className="text-sm font-semibold text-gray-700">
                    Zoom
                    <input
                      type="range"
                      min="1"
                      max="2.5"
                      step="0.01"
                      value={profilePictureCrop.zoom}
                      onChange={(e) =>
                        handleProfilePictureCropChange(
                          'zoom',
                          e.target.value
                        )
                      }
                      className="mt-2 w-full"
                    />
                  </label>

                  <label className="text-sm font-semibold text-gray-700">
                    Horizontal position
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={profilePictureCrop.x}
                      onChange={(e) =>
                        handleProfilePictureCropChange(
                          'x',
                          e.target.value
                        )
                      }
                      className="mt-2 w-full"
                    />
                  </label>

                  <label className="text-sm font-semibold text-gray-700">
                    Vertical position
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={profilePictureCrop.y}
                      onChange={(e) =>
                        handleProfilePictureCropChange(
                          'y',
                          e.target.value
                        )
                      }
                      className="mt-2 w-full"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    First name
                  </label>

                  <input
                    type="text"
                    name="firstName"
                    value={editForm.firstName}
                    onChange={handleEditChange}
                    maxLength={50}
                    className="w-full rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    Last name
                  </label>

                  <input
                    type="text"
                    name="lastName"
                    value={editForm.lastName}
                    onChange={handleEditChange}
                    maxLength={50}
                    className="w-full rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Bio
                </label>

                <textarea
                  name="bio"
                  value={editForm.bio}
                  onChange={handleEditChange}
                  maxLength={160}
                  rows={3}
                  className="w-full resize-none rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />

                <p className="mt-1 text-right text-xs text-gray-500">
                  {editForm.bio.length}/160
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Location
                </label>

                <input
                  type="text"
                  name="location"
                  value={editForm.location}
                  onChange={handleEditChange}
                  maxLength={80}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Website
                </label>

                <input
                  type="text"
                  name="website"
                  value={editForm.website}
                  onChange={handleEditChange}
                  maxLength={120}
                  placeholder="example.com"
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {editError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={editLoading}
                  className="rounded-full px-5 py-2 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={editLoading}
                  className="inline-flex items-center gap-2 rounded-full bg-blue-500 px-5 py-2 font-semibold text-white hover:bg-blue-600 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {editLoading ? (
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
            </form>
          </div>
        </div>
      )}

      {activeUserList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h3 className="text-lg font-bold">
                {activeListTitle}
              </h3>

              <button
                type="button"
                onClick={closeUserList}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto">
              {activeListUsers.length === 0 ? (
                <div className="px-5 py-10 text-center text-gray-500">
                  No {activeListTitle.toLowerCase()} yet
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {activeListUsers.map((listUser) => (
                    <button
                      key={getUserId(listUser)}
                      type="button"
                      onClick={() => openUserProfile(listUser)}
                      className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-gray-50"
                    >
                      <div className="relative flex-shrink-0">
                        <img
                          src={listUser.profilePicture || 'https://via.placeholder.com/48'}
                          alt={listUser.username || ''}
                          className="h-12 w-12 rounded-full object-cover"
                        />

                        {isUserOnline(getUserId(listUser)) && (
                          <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-gray-900">
                          {listUser.firstName || listUser.lastName
                            ? `${listUser.firstName || ''} ${listUser.lastName || ''}`.trim()
                            : listUser.username}
                        </p>

                        <p className="truncate text-xs text-gray-500">
                          @{listUser.username}
                        </p>

                        {listUser.bio && (
                          <p className="mt-1 line-clamp-1 text-xs text-gray-600">
                            {listUser.bio}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="mb-4 flex items-center justify-center border-t border-gray-200 pt-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-900">
            <Grid size={16} />
            Posts
          </div>
        </div>

        {userPosts.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">
            <p className="text-lg font-semibold text-gray-900">
              No posts yet
            </p>

            <p className="mt-1 text-sm">
              When posts are shared, they will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1 sm:gap-2">
            {userPosts.map((post) => (
              <button
                key={post._id}
                type="button"
                onClick={() => setSelectedPost(post)}
                className="group relative aspect-square overflow-hidden bg-gray-100"
              >
                {post.image ? (
                  <img
                    src={post.image}
                    alt="Post"
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gray-100 p-4 text-center text-xs font-semibold text-gray-700 sm:text-sm">
                    {post.content}
                  </div>
                )}

                <div className="absolute inset-0 hidden items-center justify-center gap-4 bg-black/40 text-sm font-bold text-white group-hover:flex">
                  <span className="flex items-center gap-1">
                    {post.likes?.length || 0}
                  </span>

                  <span className="flex items-center gap-1">
                    <MessageCircle size={18} />
                    {post.comments?.length || 0}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8">
          <div className="relative max-h-full w-full max-w-2xl overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              className="absolute right-2 top-2 z-10 rounded-full bg-white p-2 text-gray-700 shadow hover:bg-gray-100"
            >
              <X size={20} />
            </button>

            <PostCard
              post={selectedPost}
              onDelete={handleDeletePost}
              onUpdate={handleUpdatePost}
            />
          </div>
        </div>
      )}
    </div>
  );
}
