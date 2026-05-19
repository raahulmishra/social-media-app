import React, { useContext } from 'react';

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import { AuthContext } from './context/AuthContext';

import Navbar from './components/Navbar';

// Pages
import Login from './pages/Login';
import Home from './pages/Home';
import Profile from './pages/Profile';
import Explore from './pages/Explore';
import Chat from './pages/Chat';

// =========================
// Loading Screen
// =========================
const LoadingScreen = () => (
  <div className="flex justify-center items-center min-h-screen">
    <div className="text-center">

      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>

      <p className="text-gray-600">
        Loading...
      </p>

    </div>
  </div>
);

// =========================
// Protected Route
// =========================
const ProtectedRoute = ({ element }) => {

  const { user, loading } =
    useContext(AuthContext);

  if (loading) {
    return <LoadingScreen />;
  }

  return user
    ? element
    : <Navigate to="/login" replace />;
};

// =========================
// Public Route
// =========================
const PublicRoute = ({ element }) => {

  const { user, loading } =
    useContext(AuthContext);

  if (loading) {
    return <LoadingScreen />;
  }

  return !user
    ? element
    : <Navigate to="/" replace />;
};

// =========================
// App
// =========================
export default function App() {

  const { user, loading } =
    useContext(AuthContext);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <BrowserRouter>

      {user && <Navbar />}

      <div className="min-h-screen bg-gray-50 pt-16 pb-20 md:pb-0 md:pl-20 lg:pl-64">

        <Routes>

          {/* ========================= */}
          {/* Public Routes */}
          {/* ========================= */}

          <Route
            path="/login"
            element={
              <PublicRoute
                element={<Login />}
              />
            }
          />

          {/* ========================= */}
          {/* Protected Routes */}
          {/* ========================= */}

          <Route
            path="/"
            element={
              <ProtectedRoute
                element={<Home />}
              />
            }
          />

          <Route
            path="/chat"
            element={
              <ProtectedRoute
                element={<Chat />}
              />
            }
          />

          <Route
            path="/profile/:username"
            element={
              <ProtectedRoute
                element={<Profile />}
              />
            }
          />

          <Route
            path="/explore"
            element={
              <ProtectedRoute
                element={<Explore />}
              />
            }
          />

          {/* ========================= */}
          {/* Catch All */}
          {/* ========================= */}

          <Route
            path="*"
            element={
              <Navigate
                to="/"
                replace
              />
            }
          />

        </Routes>
      </div>
    </BrowserRouter>
  );
}
