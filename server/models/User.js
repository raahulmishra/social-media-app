// server/models/User.js

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    firstName: {
      type: String,
      default: '',
    },

    lastName: {
      type: String,
      default: '',
    },

    bio: {
      type: String,
      default: '',
    },

    profilePicture: {
      type: String,
      default:
        'https://via.placeholder.com/150',
    },

    coverPicture: {
      type: String,
      default: '',
    },

    location: {
      type: String,
      default: '',
    },

    website: {
      type: String,
      default: '',
    },

    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);