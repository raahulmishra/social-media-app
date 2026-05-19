import React, {
  useState,
  useContext,
  useEffect
} from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { usePresence } from '../context/PresenceContext';
import API from '../hooks/useApi';
import { UserPlus, UserCheck } from 'lucide-react';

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

export default function UserCard({ user, onFollowChange }) {
  const navigate = useNavigate();
  const { user: currentUser } = useContext(AuthContext);
  const { isUserOnline } = usePresence();
  const currentUserId = getUserId(currentUser);
  const profileUserId = getUserId(user);
  const isOnline = isUserOnline(profileUserId);
  const isOwnUser =
    currentUserId &&
    profileUserId &&
    currentUserId === profileUserId;

  const [isFollowing, setIsFollowing] = useState(
    hasUser(user.followers, currentUserId)
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsFollowing(
      hasUser(user.followers, currentUserId)
    );
  }, [user.followers, currentUserId]);

  const handleFollow = async (e) => {
    e.stopPropagation();
    
    if (!currentUser) {
      navigate('/login');
      return;
    }

    try {
      setIsLoading(true);
      const response = await API.post(`/users/${user._id}/follow`);
      const nextIsFollowing =
        response.data?.isFollowing ?? !isFollowing;

      setIsFollowing(nextIsFollowing);

      if (onFollowChange) {
        onFollowChange(user._id, nextIsFollowing);
      }
    } catch (err) {
      console.error('Error following user:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileClick = () => {
    navigate(`/profile/${user.username}`);
  };

  return (
    <div
      onClick={handleProfileClick}
      className="bg-white rounded-lg shadow p-4 border border-gray-200 hover:shadow-md transition cursor-pointer"
    >
      {/* User Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="relative">
          <img
            src={user.profilePicture || 'https://via.placeholder.com/48'}
            alt={user.username}
            className="w-12 h-12 rounded-full object-cover"
          />

          {isOnline && (
            <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
          )}
        </div>
        {!isOwnUser && (
          <button
            onClick={handleFollow}
            disabled={isLoading}
            className={`p-2 rounded-full transition ${
              isFollowing
                ? 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
            } disabled:opacity-50`}
            title={isFollowing ? 'Unfollow' : 'Follow'}
          >
            {isFollowing ? (
              <UserCheck size={18} />
            ) : (
              <UserPlus size={18} />
            )}
          </button>
        )}
      </div>

      {/* User Info */}
      <h3 className="font-bold text-sm">
        {user.firstName} {user.lastName}
      </h3>
      <p className="text-gray-500 text-xs mb-2">@{user.username}</p>

      {/* Bio */}
      {user.bio && (
        <p className="text-gray-700 text-xs mb-2 line-clamp-2">{user.bio}</p>
      )}

      {/* Stats */}
      <div className="flex gap-4 mt-3 text-xs text-gray-500">
        <div>
          <p className="font-semibold text-gray-800">{user.followers?.length || 0}</p>
          <p>Followers</p>
        </div>
        <div>
          <p className="font-semibold text-gray-800">{user.following?.length || 0}</p>
          <p>Following</p>
        </div>
      </div>
    </div>
  );
}
