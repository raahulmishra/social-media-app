import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AuthContext } from './AuthContext';
import socket from '../socket';

const PresenceContext = createContext();

const getUserId = (value) => {
  if (!value) {
    return '';
  }

  return value._id || value.id || value;
};

export const PresenceProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const currentUserId = getUserId(user);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    const handleOnlineUsers = (users) => {
      setOnlineUsers(
        (users || []).map((onlineUser) => onlineUser.userId)
      );
    };

    socket.on('getUsers', handleOnlineUsers);

    return () => {
      socket.off('getUsers', handleOnlineUsers);
    };
  }, []);

  useEffect(() => {
    if (currentUserId) {
      socket.emit('addUser', currentUserId);
    }
  }, [currentUserId]);

  const value = useMemo(() => ({
    onlineUsers,
    isUserOnline: (userId) =>
      Boolean(userId) && onlineUsers.includes(userId.toString()),
  }), [onlineUsers]);

  return (
    <PresenceContext.Provider value={value}>
      {children}
    </PresenceContext.Provider>
  );
};

export const usePresence = () => {
  const context = useContext(PresenceContext);

  if (!context) {
    throw new Error('usePresence must be used inside a PresenceProvider');
  }

  return context;
};
