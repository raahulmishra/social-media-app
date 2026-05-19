import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import API from '../hooks/useApi';

export const PostContext = createContext();

const getPostsFromResponse = (data) => {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.posts)) {
    return data.posts;
  }

  return [];
};

const getPostFromLikeResponse = (data) => {
  return data?.post || data;
};

export const PostProvider = ({ children }) => {
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [pagination, setPagination] = useState({
    total: 0,
    pages: 1,
    currentPage: 1,
  });
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const clearError = useCallback(() => {
    setError('');
  }, []);

  const syncPost = useCallback((updatedPost) => {
    if (!updatedPost?._id) {
      return;
    }

    setPosts((currentPosts) =>
      currentPosts.map((post) =>
        post._id === updatedPost._id ? updatedPost : post
      )
    );

    setSelectedPost((currentPost) =>
      currentPost?._id === updatedPost._id
        ? updatedPost
        : currentPost
    );
  }, []);

  const fetchFeed = useCallback(async (page = 1, limit = 10) => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get('/posts/feed', {
        params: { page, limit },
      });

      const nextPosts = getPostsFromResponse(response.data);

      setPosts(nextPosts);
      setPagination({
        total: response.data?.total || nextPosts.length,
        pages: response.data?.pages || 1,
        currentPage: response.data?.currentPage || page,
      });

      return nextPosts;
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Failed to load posts';

      setError(message);
      setPosts([]);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPost = useCallback(async (postId) => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get(`/posts/${postId}`);

      setSelectedPost(response.data);
      syncPost(response.data);

      return response.data;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load post'
      );
      throw err;
    } finally {
      setLoading(false);
    }
  }, [syncPost]);

  const fetchUserPosts = useCallback(async (
    userId,
    page = 1,
    limit = 10
  ) => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get(`/posts/user/${userId}`, {
        params: { page, limit },
      });

      const nextPosts = getPostsFromResponse(response.data);

      setPosts(nextPosts);
      setPagination({
        total: response.data?.total || nextPosts.length,
        pages: response.data?.pages || 1,
        currentPage: response.data?.currentPage || page,
      });

      return nextPosts;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load user posts'
      );
      setPosts([]);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const searchPosts = useCallback(async (query) => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get('/posts/search/query', {
        params: { query },
      });

      const results = getPostsFromResponse(response.data);

      setPosts(results);

      return results;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to search posts'
      );
      setPosts([]);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const createPost = useCallback(async ({ content, image = '' }) => {
    try {
      setCreating(true);
      setError('');

      const response = await API.post('/posts', {
        content,
        image,
      });

      setPosts((currentPosts) => [
        response.data,
        ...currentPosts,
      ]);

      return response.data;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to create post'
      );
      throw err;
    } finally {
      setCreating(false);
    }
  }, []);

  const updatePost = useCallback(async (
    postId,
    { content, image }
  ) => {
    try {
      setUpdating(true);
      setError('');

      const response = await API.put(`/posts/${postId}`, {
        content,
        image,
      });

      syncPost(response.data);

      return response.data;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to update post'
      );
      throw err;
    } finally {
      setUpdating(false);
    }
  }, [syncPost]);

  const deletePost = useCallback(async (postId) => {
    try {
      setError('');

      await API.delete(`/posts/${postId}`);

      setPosts((currentPosts) =>
        currentPosts.filter((post) => post._id !== postId)
      );

      setSelectedPost((currentPost) =>
        currentPost?._id === postId ? null : currentPost
      );

      return postId;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to delete post'
      );
      throw err;
    }
  }, []);

  const likePost = useCallback(async (postId) => {
    try {
      setError('');

      const response = await API.post(`/posts/${postId}/like`);
      const updatedPost = getPostFromLikeResponse(response.data);

      syncPost(updatedPost);

      return updatedPost;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to update like'
      );
      throw err;
    }
  }, [syncPost]);

  const value = useMemo(() => ({
    posts,
    setPosts,
    selectedPost,
    pagination,
    loading,
    creating,
    updating,
    error,
    clearError,
    fetchFeed,
    fetchPost,
    fetchUserPosts,
    searchPosts,
    createPost,
    updatePost,
    deletePost,
    likePost,
  }), [
    posts,
    selectedPost,
    pagination,
    loading,
    creating,
    updating,
    error,
    clearError,
    fetchFeed,
    fetchPost,
    fetchUserPosts,
    searchPosts,
    createPost,
    updatePost,
    deletePost,
    likePost,
  ]);

  return (
    <PostContext.Provider value={value}>
      {children}
    </PostContext.Provider>
  );
};

export const usePosts = () => {
  const context = useContext(PostContext);

  if (!context) {
    throw new Error(
      'usePosts must be used inside a PostProvider'
    );
  }

  return context;
};
