# Social Media App

A full-stack social media application built with React, Vite, Node.js, Express, MongoDB, Socket.IO, and Cloudinary. Users can register, log in, create posts, upload images, like/comment on posts, follow other users, search accounts, and chat in real time.

## Features

- User authentication with JWT
- Protected frontend routes
- Create, edit, delete, and like posts
- Image upload through Cloudinary
- Comment, delete comment, and like comment
- User profiles with bio, location, website, profile picture, followers, and following
- Follow and unfollow users
- Search users with recent search history
- Real-time chat with Socket.IO
- Online user presence and typing indicators
- Responsive React UI styled with Tailwind CSS

## Tech Stack

**Frontend**

- React 18
- Vite
- React Router
- Axios
- Tailwind CSS
- Lucide React
- Socket.IO Client

**Backend**

- Node.js
- Express
- MongoDB with Mongoose
- JWT authentication
- bcryptjs
- Multer
- Cloudinary
- Socket.IO

## Project Structure

```text
social-media-app/
  client/
    public/
    src/
      components/
      context/
      hooks/
      pages/
      App.jsx
      main.jsx
      socket.js
    package.json
    vite.config.js
    tailwind.config.js

  server/
    config/
    controllers/
    middleware/
    models/
    routes/
    server.js
    package.json
```

## Prerequisites

Install these before running the project:

- Node.js
- npm
- MongoDB Atlas account or local MongoDB database
- Cloudinary account for image uploads

## Environment Variables

Create a `.env` file inside the `server` folder.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

## Installation

Install backend dependencies:

```bash
cd server
npm install
```

Install frontend dependencies:

```bash
cd ../client
npm install
```

## Running the Project

Start the backend server:

```bash
cd server
npm run dev
```

Backend runs at:

```text
http://localhost:5000
```

Start the frontend development server:

```bash
cd client
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

Open the frontend URL in your browser and register a new account.

## Available Scripts

### Backend

```bash
npm start
```

Runs the server with Node.

```bash
npm run dev
```

Runs the server with Nodemon.

### Frontend

```bash
npm run dev
```

Runs the Vite development server.

```bash
npm run build
```

Builds the frontend for production.

```bash
npm run preview
```

Previews the production build locally.

## API Routes

Base API URL:

```text
http://localhost:5000/api
```

### Auth

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Log in an existing user |

### Posts

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/posts` | Create a post |
| GET | `/posts/feed` | Get feed posts |
| GET | `/posts/:postId` | Get a single post |
| PUT | `/posts/:postId` | Update a post |
| DELETE | `/posts/:postId` | Delete a post |
| POST | `/posts/:postId/like` | Like or unlike a post |
| GET | `/posts/:postId/likes` | Get post likes |
| GET | `/posts/user/:userId` | Get posts by user |
| GET | `/posts/search/query?query=value` | Search posts |

### Comments

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/posts/:postId/comments` | Add a comment |
| GET | `/posts/:postId/comments` | Get comments for a post |
| DELETE | `/posts/:postId/comments/:commentId` | Delete a comment |
| POST | `/posts/:postId/comments/:commentId/like` | Like or unlike a comment |

### Users

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/users` | Get all users |
| GET | `/users/search?query=value` | Search users |
| GET | `/users/:username` | Get user profile |
| PUT | `/users/profile` | Update current user profile |
| POST | `/users/:userId/follow` | Follow or unfollow a user |

### Uploads

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/upload` | Upload an image to Cloudinary |

### Messages

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/messages/:userId` | Get chat messages with a user |

## Socket Events

| Event | Direction | Description |
| --- | --- | --- |
| `addUser` | Client to server | Adds the current user to the online users list |
| `getUsers` | Server to client | Sends online users |
| `sendMessage` | Client to server | Sends a chat message |
| `getMessage` | Server to client | Receives a chat message |
| `messageError` | Server to client | Sends message error feedback |
| `typing` | Client/server | Shows typing indicator |
| `stopTyping` | Client/server | Removes typing indicator |

## Testing the Setup

Check backend health:

```bash
curl http://localhost:5000/
```

Expected response:

```text
API Running Successfully
```

Build frontend:

```bash
cd client
npm run build
```

## Notes

- Most API routes require an `Authorization: Bearer <token>` header.
- Image upload supports JPG, JPEG, PNG, and WEBP files up to 5 MB.
- Frontend API and socket URLs currently point to `http://localhost:5000`.
- Comments are handled through `server/routes/posts.js`.

## Troubleshooting

**Backend port already in use**

Change `PORT` in `server/.env` or stop the process using port `5000`.

**MongoDB connection failed**

Check `MONGODB_URI` in `server/.env` and make sure your IP address is allowed in MongoDB Atlas.

**Images are not uploading**

Check Cloudinary environment variables and make sure the uploaded file type is supported.

**Frontend cannot reach backend**

Make sure the backend is running on `http://localhost:5000` and `CLIENT_URL` matches the frontend URL.
