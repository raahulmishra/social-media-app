import React, {
  useContext,
  useEffect,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API from '../hooks/useApi';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';
import StoriesTray from '../components/StoriesTray';
import { Loader } from 'lucide-react';

export default function Home() {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createFocusSignal, setCreateFocusSignal] = useState(0);

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    if (params.get('create') === '1') {
      document
        .getElementById('create-post')
        ?.scrollIntoView({ behavior: 'smooth' });

      setCreateFocusSignal((signal) => signal + 1);
    }
  }, [location.search]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get('/posts/feed');

      setPosts(
        Array.isArray(response.data.posts)
          ? response.data.posts
          : []
      );
    } catch (err) {
      console.error('Error fetching posts:', err);
      setError('Failed to load posts');
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts((currentPosts) => [
      newPost,
      ...currentPosts,
    ]);
  };

  const handleDeletePost = (postId) => {
    setPosts((currentPosts) =>
      currentPosts.filter((post) => post._id !== postId)
    );
  };

  const handleUpdatePost = (updatedPost) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) =>
        post._id === updatedPost._id
          ? updatedPost
          : post
      )
    );
  };

  const handleLike = (updatedPost) => {
    if (!updatedPost?._id) {
      fetchPosts();
      return;
    }

    handleUpdatePost(updatedPost);
  };

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center">
          <Loader className="mx-auto mb-4 h-12 w-12 animate-spin text-gray-900" />
          <p className="text-gray-600">
            Loading feed...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-0 py-6 lg:grid-cols-[minmax(0,640px)_280px] lg:px-8">
      <section className="min-w-0">
        <StoriesTray
          user={user}
          posts={posts}
        />

        {error && (
          <div className="mx-4 mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700 sm:mx-0">
            {error}

            <button
              type="button"
              onClick={fetchPosts}
              className="ml-2 font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        <div
          id="create-post"
          className="mx-4 sm:mx-0"
        >
          <CreatePost
            onPostCreated={handlePostCreated}
            focusSignal={createFocusSignal}
          />
        </div>

        {!Array.isArray(posts) || posts.length === 0 ? (
          <div className="mx-4 rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500 sm:mx-0">
            <p className="text-lg font-semibold text-gray-900">
              No posts yet
            </p>

            <p className="mt-1 text-sm">
              Share a post or follow people to build your feed.
            </p>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-5">
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onDelete={handleDeletePost}
                onLike={handleLike}
                onUpdate={handleUpdatePost}
              />
            ))}
          </div>
        )}
      </section>

      <aside className="sticky top-24 hidden h-fit lg:block">
        <div className="mb-6 flex items-center gap-3">
          <img
            src={user?.profilePicture || 'https://via.placeholder.com/48'}
            alt={user?.username || ''}
            className="h-12 w-12 rounded-full object-cover"
          />

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-gray-900">
              {user?.username}
            </p>

            <p className="truncate text-sm text-gray-500">
              {user?.firstName} {user?.lastName}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-500">
              Suggested for you
            </h2>

            <button
              type="button"
              className="text-xs font-bold text-gray-900"
            >
              See all
            </button>
          </div>

          <div className="space-y-3">
            {posts.slice(0, 4).map((post) => (
              <div
                key={post._id}
                className="flex items-center gap-3"
              >
                <img
                  src={post.author?.profilePicture || 'https://via.placeholder.com/40'}
                  alt={post.author?.username || ''}
                  className="h-10 w-10 rounded-full object-cover"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {post.author?.username}
                  </p>

                  <p className="truncate text-xs text-gray-500">
                    Active on GRAY
                  </p>
                </div>

                <button
                  type="button"
                  className="text-xs font-bold text-blue-500"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </main>
  );
}
