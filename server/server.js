require('dotenv').config();
const uploadRoutes = require('./routes/upload');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const userRoutes = require('./routes/users');
const messageRoutes = require('./routes/messages');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// Connect Database
connectDB();

// Routes
app.get("/", (req, res) => {
  res.send("API Running Successfully");
});

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/messages', messageRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      message: err.code === 'LIMIT_FILE_SIZE'
        ? 'Image size must be less than 5MB'
        : err.message,
    });
  }

  if (err.message?.startsWith('Only JPG')) {
    return res.status(400).json({ message: err.message });
  }

  res.status(err.status || 500).json({
    message: err.message || 'Something went wrong',
  });
});

const http = require('http');

const { Server } = require('socket.io');

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

let onlineUsers = [];

app.set('io', io);
app.set('getOnlineUserSocketId', (userId) => {
  const normalizedUserId = userId?.toString();
  const user = onlineUsers.find(
    (onlineUser) => onlineUser.userId === normalizedUserId
  );

  return user?.socketId;
});

io.on('connection', (socket) => {

  console.log('User connected:', socket.id);

  socket.on('addUser', (userId) => {
    const normalizedUserId = userId?.toString();

    if (!normalizedUserId) {
      return;
    }

    const existingUser = onlineUsers.find(
      (user) => user.userId === normalizedUserId
    );

    if (existingUser) {
      existingUser.socketId = socket.id;
    } else {

      onlineUsers.push({
        userId: normalizedUserId,
        socketId: socket.id,
      });
    }

    io.emit('getUsers', onlineUsers);
  });

  socket.on('sendMessage', async (data) => {

    try {
      const Message = require('./models/Message');
      const text = data.text?.trim();
      const senderId = data.senderId?.toString();
      const receiverId = data.receiverId?.toString();

      if (!senderId || !receiverId || !text) {
        socket.emit('messageError', {
          message: 'Message text and recipient are required',
        });
        return;
      }

      if (
        !mongoose.Types.ObjectId.isValid(senderId) ||
        !mongoose.Types.ObjectId.isValid(receiverId)
      ) {
        socket.emit('messageError', {
          message: 'Invalid message sender or receiver',
        });
        return;
      }

      if (text.length > 1000) {
        socket.emit('messageError', {
          message: 'Message is too long',
        });
        return;
      }

      const newMessage = await Message.create({
        sender: senderId,
        receiver: receiverId,
        text,
      });

      socket.emit('messageSent', newMessage);

      const user = onlineUsers.find(
        (user) => user.userId === receiverId
      );

      if (user) {

        io.to(user.socketId).emit(
          'getMessage',
          newMessage
        );
      }
    } catch (error) {
      console.error('Error sending message:', error);

      socket.emit('messageError', {
        message: 'Failed to send message',
      });
    }
  });

  socket.on('typing', (data) => {
    const senderId = data.senderId?.toString();
    const receiverId = data.receiverId?.toString();

    if (!senderId || !receiverId) {
      return;
    }

    const user = onlineUsers.find(
      (onlineUser) => onlineUser.userId === receiverId
    );

    if (user) {
      io.to(user.socketId).emit('typing', { senderId });
    }
  });

  socket.on('stopTyping', (data) => {
    const senderId = data.senderId?.toString();
    const receiverId = data.receiverId?.toString();

    if (!senderId || !receiverId) {
      return;
    }

    const user = onlineUsers.find(
      (onlineUser) => onlineUser.userId === receiverId
    );

    if (user) {
      io.to(user.socketId).emit('stopTyping', { senderId });
    }
  });

  socket.on('disconnect', () => {

    onlineUsers = onlineUsers.filter(
      (user) => user.socketId !== socket.id
    );

    io.emit('getUsers', onlineUsers);

    console.log('User disconnected');
  });
});

const PORT = process.env.PORT || 5000;

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other backend process or set a different PORT in .env.`);
    process.exit(1);
  }

  console.error('Server error:', error);
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

