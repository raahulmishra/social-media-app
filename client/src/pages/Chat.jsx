import React, {
  useEffect,
  useState,
  useContext,
  useRef,
} from 'react';

import { AuthContext } from '../context/AuthContext';
import { usePresence } from '../context/PresenceContext';

import API from '../hooks/useApi';

import socket from '../socket';
import {
  Loader,
  Trash2,
} from 'lucide-react';

const getUserId = (value) => {
  if (!value) {
    return '';
  }

  return value._id || value.id || value;
};

const getMessageSenderId = (message) => {
  return getUserId(message.sender || message.senderId);
};

const getMessageReceiverId = (message) => {
  return getUserId(message.receiver || message.receiverId);
};

const isSameConversation = (message, currentUserId, otherUserId) => {
  const senderId = getMessageSenderId(message);
  const receiverId = getMessageReceiverId(message);

  return (
    senderId === currentUserId &&
    receiverId === otherUserId
  ) || (
    senderId === otherUserId &&
    receiverId === currentUserId
  );
};

export default function Chat() {

  const { user } = useContext(AuthContext);
  const { isUserOnline } = usePresence();
  const currentUserId = getUserId(user);

  const [users, setUsers] = useState([]);

  const [selectedUser, setSelectedUser] =
    useState(null);

  const [message, setMessage] = useState('');

  const [messages, setMessages] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingMessageId, setDeletingMessageId] = useState('');
  const [clearingChat, setClearingChat] = useState(false);
  const [error, setError] = useState('');
  const [typingUsers, setTypingUsers] = useState({});

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // =========================
  // Load Users
  // =========================
  useEffect(() => {

    if (currentUserId) {
      fetchUsers();
    }

  }, [currentUserId]);

  const fetchUsers = async () => {

    try {
      setLoadingUsers(true);
      setError('');

      const response = await API.get('/users');

      const filteredUsers =
        response.data.filter(
          (u) => getUserId(u) !== currentUserId
        );

      setUsers(filteredUsers);

    } catch (error) {

      console.error(error);
      setError('Failed to load users');
    } finally {
      setLoadingUsers(false);
    }
  };

  // =========================
  // Receive Message
  // =========================
  useEffect(() => {

    socket.on('getMessage', (data) => {

      const senderId = getMessageSenderId(data);

      if (
        selectedUser &&
        senderId === getUserId(selectedUser)
      ) {
        setMessages((prev) => [
          ...prev,
          data,
        ]);
      }
    });

    socket.on('messageSent', (data) => {
      if (
        selectedUser &&
        isSameConversation(
          data,
          currentUserId,
          getUserId(selectedUser)
        )
      ) {
        setMessages((prev) => {
          if (prev.some((msg) => msg._id === data._id)) {
            return prev;
          }

          return [
            ...prev.filter((msg) => !msg.pending),
            data,
          ];
        });
      }
    });

    socket.on('messageDeleted', ({ messageId }) => {
      if (!messageId) {
        return;
      }

      setMessages((prev) =>
        prev.filter((msg) => msg._id !== messageId)
      );
    });

    socket.on('chatCleared', ({ userId }) => {
      if (selectedUser && userId === getUserId(selectedUser)) {
        setMessages([]);
      }
    });

    socket.on('messageError', (data) => {
      setError(data?.message || 'Failed to send message');
    });

    socket.on('typing', (data) => {
      if (!data?.senderId) {
        return;
      }

      setTypingUsers((currentUsers) => ({
        ...currentUsers,
        [data.senderId]: true,
      }));
    });

    socket.on('stopTyping', (data) => {
      if (!data?.senderId) {
        return;
      }

      setTypingUsers((currentUsers) => ({
        ...currentUsers,
        [data.senderId]: false,
      }));
    });

    return () => {

      socket.off('getMessage');
      socket.off('messageSent');
      socket.off('messageDeleted');
      socket.off('chatCleared');
      socket.off('messageError');
      socket.off('typing');
      socket.off('stopTyping');
    };

  }, [currentUserId, selectedUser]);

  // =========================
  // Auto Scroll
  // =========================
  useEffect(() => {

    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });

  }, [messages]);

  // =========================
  // Load Messages
  // =========================
  const loadMessages = async (receiverId) => {

    try {
      setLoadingMessages(true);
      setError('');

      const response = await API.get(
        `/messages/${receiverId}`
      );

      setMessages(response.data);

    } catch (error) {

      console.error(error);
      setError('Failed to load messages');
    } finally {
      setLoadingMessages(false);
    }
  };

  // =========================
  // Select User
  // =========================
  const handleSelectUser = (selected) => {

    stopTyping();
    setSelectedUser(selected);
    setMessage('');

    loadMessages(selected._id);
  };

  const stopTyping = () => {
    if (!selectedUser || !currentUserId) {
      return;
    }

    socket.emit('stopTyping', {
      senderId: currentUserId,
      receiverId: selectedUser._id,
    });
  };

  const handleMessageChange = (e) => {
    const value = e.target.value;

    setMessage(value);

    if (!selectedUser || !currentUserId) {
      return;
    }

    clearTimeout(typingTimeoutRef.current);

    if (!value.trim()) {
      stopTyping();
      return;
    }

    socket.emit('typing', {
      senderId: currentUserId,
      receiverId: selectedUser._id,
    });

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 900);
  };

  useEffect(() => {
    return () => {
      clearTimeout(typingTimeoutRef.current);
      stopTyping();
    };
  }, [selectedUser, currentUserId]);

  // =========================
  // Send Message
  // =========================
  const sendMessage = async () => {

    if (
      !message.trim() ||
      !selectedUser ||
      sending
    ) return;

    const text = message.trim();

    const newMessage = {
      senderId: currentUserId,
      receiverId: selectedUser._id,
      text,
    };
    const pendingId = `pending-${Date.now()}`;

    try {
      setSending(true);
      setError('');

      socket.emit(
        'sendMessage',
        newMessage
      );

      setMessages((prev) => [
        ...prev,
        {
          sender: currentUserId,
          receiver: selectedUser._id,
          text,
          pending: true,
          pendingId,
          createdAt: new Date().toISOString(),
        },
      ]);

      setMessage('');
      clearTimeout(typingTimeoutRef.current);
      stopTyping();
    } catch (error) {
      console.error(error);
      setError('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (messageId) => {
    if (!messageId) {
      return;
    }

    if (!window.confirm('Delete this message?')) {
      return;
    }

    try {
      setDeletingMessageId(messageId);
      setError('');

      await API.delete(`/messages/${messageId}`);

      setMessages((prev) =>
        prev.filter((msg) => msg._id !== messageId)
      );
    } catch (error) {
      console.error(error);
      setError(
        error.response?.data?.message ||
          'Failed to delete message'
      );
    } finally {
      setDeletingMessageId('');
    }
  };

  const clearChat = async () => {
    if (!selectedUser) {
      return;
    }

    if (!window.confirm('Delete all messages in this chat?')) {
      return;
    }

    try {
      setClearingChat(true);
      setError('');

      await API.delete(`/messages/conversation/${selectedUser._id}`);

      setMessages([]);
    } catch (error) {
      console.error(error);
      setError(
        error.response?.data?.message ||
          'Failed to delete chat'
      );
    } finally {
      setClearingChat(false);
    }
  };

  return (
    <div className="flex h-[90vh]">

      {/* ========================= */}
      {/* Sidebar */}
      {/* ========================= */}
      <div className="w-1/4 bg-white border-r overflow-y-auto">

        <div className="flex items-center justify-between border-b p-4">
          <h2 className="text-2xl font-bold">
            Chats
          </h2>

          {loadingUsers && (
            <Loader
              size={18}
              className="animate-spin text-gray-500"
            />
          )}
        </div>

        {loadingUsers && (
          <p className="p-4 text-sm text-gray-500">
            Loading chats...
          </p>
        )}

        {users.map((u) => {
          const userId = getUserId(u);
          const isOnline = isUserOnline(userId);
          const isTyping = typingUsers[userId];

          return (
            <div
              key={u._id}
              onClick={() =>
                handleSelectUser(u)
              }
              className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-100 transition ${
                selectedUser?._id === u._id
                  ? 'bg-blue-100'
                  : ''
              }`}
            >

              <div className="relative flex-shrink-0">
                <img
                  src={u.profilePicture || 'https://via.placeholder.com/48'}
                  alt={u.username || ''}
                  className="w-12 h-12 rounded-full object-cover"
                />

                {isOnline && (
                  <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
                )}
              </div>

              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {u.username}
                </p>

                <p className={`text-xs ${isTyping ? 'text-green-600' : 'text-gray-500'}`}>
                  {isTyping
                    ? 'typing...'
                    : isOnline
                      ? 'Active now'
                      : 'Offline'}
                </p>
              </div>

            </div>
          );
        })}
      </div>

      {/* ========================= */}
      {/* Chat Area */}
      {/* ========================= */}
      <div className="flex-1 flex flex-col">

        {/* Header */}
        <div className="bg-white border-b p-4 flex items-center gap-3">

          {selectedUser ? (
            <>
              <div className="relative">
                <img
                  src={
                    selectedUser.profilePicture ||
                    'https://via.placeholder.com/40'
                  }
                  alt={selectedUser.username || ''}
                  className="w-10 h-10 rounded-full object-cover"
                />

                {isUserOnline(getUserId(selectedUser)) && (
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-lg leading-tight">
                  {selectedUser.username}
                </h2>

                <p className={`text-xs ${
                  typingUsers[getUserId(selectedUser)]
                    ? 'text-green-600'
                    : 'text-gray-500'
                }`}>
                  {typingUsers[getUserId(selectedUser)]
                    ? 'typing...'
                    : isUserOnline(getUserId(selectedUser))
                      ? 'Active now'
                      : 'Offline'}
                </p>
              </div>

              <button
                type="button"
                onClick={clearChat}
                disabled={clearingChat || messages.length === 0}
                className="ml-auto rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                title="Delete chat"
              >
                {clearingChat ? (
                  <Loader
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Trash2 size={18} />
                )}
              </button>
            </>
          ) : (
            <p className="text-gray-500">
              Select a user to chat
            </p>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">

          {error && (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          )}

          {loadingMessages ? (
            <p className="text-center text-sm text-gray-500">
              Loading messages...
            </p>
          ) : messages.length === 0 && selectedUser ? (
            <p className="text-center text-sm text-gray-500">
              No messages yet
            </p>
          ) : messages.map((msg, index) => {
            const isOwnMessage =
              getMessageSenderId(msg) === currentUserId;
            const canDelete = Boolean(msg._id);

            return (

            <div
              key={msg._id || `${msg.createdAt}-${index}`}
              className={`group mb-3 flex items-center gap-2 ${
                isOwnMessage
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >
              {!isOwnMessage && canDelete && (
                <button
                  type="button"
                  onClick={() => deleteMessage(msg._id)}
                  disabled={deletingMessageId === msg._id}
                  className="rounded p-1 text-gray-400 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 disabled:opacity-50"
                  title="Delete message"
                >
                  {deletingMessageId === msg._id ? (
                    <Loader
                      size={14}
                      className="animate-spin"
                    />
                  ) : (
                    <Trash2 size={14} />
                  )}
                </button>
              )}

              <div
                className={`px-4 py-2 rounded-lg max-w-xs ${
                  isOwnMessage
                    ? 'bg-blue-500 text-white'
                    : 'bg-white border'
                }`}
              >
                {msg.text}
                {msg.pending && (
                  <span className="ml-2 text-[10px] opacity-70">
                    sending
                  </span>
                )}
              </div>

              {isOwnMessage && canDelete && (
                <button
                  type="button"
                  onClick={() => deleteMessage(msg._id)}
                  disabled={deletingMessageId === msg._id}
                  className="rounded p-1 text-gray-400 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 disabled:opacity-50"
                  title="Delete message"
                >
                  {deletingMessageId === msg._id ? (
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
            );
          })}

          <div ref={messagesEndRef}></div>
        </div>

        {/* Input */}
        {selectedUser && (

          <div className="p-4 bg-white border-t flex gap-2">

            <input
              type="text"
              placeholder="Type a message..."
              value={message}
              onChange={handleMessageChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              className="flex-1 border rounded-lg px-4 py-2"
            />

            <button
              onClick={sendMessage}
              disabled={!message.trim() || sending}
              className="bg-blue-500 text-white px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? 'Sending...' : 'Send'}
            </button>

          </div>
        )}
      </div>
    </div>
  );
}
