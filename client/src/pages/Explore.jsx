import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API from '../hooks/useApi';
import UserCard from '../components/UserCard';
import {
  Clock,
  Loader,
  Search,
  X,
} from 'lucide-react';

const SEARCH_HISTORY_KEY = 'gray_recent_searches';
const MAX_SEARCH_HISTORY = 8;

const getUserId = (user) => {
  if (!user) {
    return '';
  }

  return user._id || user.id || user;
};

const getStoredSearches = () => {
  return JSON.parse(
    localStorage.getItem(SEARCH_HISTORY_KEY) || '[]'
  );
};

const saveSearchQuery = (query) => {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    return [];
  }

  const nextSearches = [
    trimmedQuery,
    ...getStoredSearches().filter(
      item => item.toLowerCase() !== trimmedQuery.toLowerCase()
    ),
  ].slice(0, MAX_SEARCH_HISTORY);

  localStorage.setItem(
    SEARCH_HISTORY_KEY,
    JSON.stringify(nextSearches)
  );

  return nextSearches;
};

export default function Explore() {
  const { user } = useContext(AuthContext);
  const currentUserId = getUserId(user);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryFromUrl = searchParams.get('q')?.trim() || '';
  const inputRef = useRef(null);

  const [searchText, setSearchText] = useState(queryFromUrl);
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingResults, setLoadingResults] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [searched, setSearched] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);

  useEffect(() => {
    setRecentSearches(getStoredSearches());
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    setSearchText(queryFromUrl);
  }, [queryFromUrl]);

  useEffect(() => {
    const searchUsers = async () => {
      try {
        setLoadingResults(true);
        setSearched(true);

        const response = await API.get('/users/search', {
          params: { query: queryFromUrl },
        });

        setResults(response.data);
      } catch (err) {
        console.error('Error searching users:', err);
        setResults([]);
      } finally {
        setLoadingResults(false);
      }
    };

    if (queryFromUrl) {
      setRecentSearches(saveSearchQuery(queryFromUrl));
      searchUsers();
    } else {
      setResults([]);
      setSearched(false);
    }
  }, [queryFromUrl]);

  useEffect(() => {
    const trimmedText = searchText.trim();

    if (!trimmedText) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoadingSuggestions(true);

        const response = await API.get('/users/search', {
          params: { query: trimmedText },
        });

        setSuggestions(response.data.slice(0, 5));
      } catch (err) {
        console.error('Error loading suggestions:', err);
        setSuggestions([]);
      } finally {
        setLoadingSuggestions(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchText]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmedText = searchText.trim();

    if (!trimmedText) {
      return;
    }

    setRecentSearches(saveSearchQuery(trimmedText));
    navigate(`/explore?q=${encodeURIComponent(trimmedText)}`);
  };

  const handleFollowChange = (userId, isFollowing) => {
    setResults((currentResults) =>
      currentResults.map((userResult) =>
        userResult._id === userId
          ? {
              ...userResult,
              followers: isFollowing
                ? [...(userResult.followers || []), currentUserId]
                : (userResult.followers || []).filter(
                    follower => getUserId(follower) !== currentUserId
                  ),
            }
          : userResult
      )
    );

    setSuggestions((currentSuggestions) =>
      currentSuggestions.map((userResult) =>
        userResult._id === userId
          ? {
              ...userResult,
              followers: isFollowing
                ? [...(userResult.followers || []), currentUserId]
                : (userResult.followers || []).filter(
                    follower => getUserId(follower) !== currentUserId
                  ),
            }
          : userResult
      )
    );
  };

  const openSearchQuery = (query) => {
    setSearchText(query);
    setRecentSearches(saveSearchQuery(query));
    navigate(`/explore?q=${encodeURIComponent(query)}`);
  };

  const deleteRecentSearch = (query) => {
    const nextSearches = recentSearches.filter(
      item => item.toLowerCase() !== query.toLowerCase()
    );

    localStorage.setItem(
      SEARCH_HISTORY_KEY,
      JSON.stringify(nextSearches)
    );
    setRecentSearches(nextSearches);
  };

  const clearRecentSearches = () => {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
    setRecentSearches([]);
  };

  const clearSearchText = () => {
    setSearchText('');
    setSuggestions([]);
    navigate('/explore');
    inputRef.current?.focus();
  };

  const showSuggestions =
    searchText.trim() &&
    searchText.trim().toLowerCase() !== queryFromUrl.toLowerCase();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8">
        <h1 className="mb-5 text-3xl font-bold">
          Search
        </h1>

        <form
          onSubmit={handleSearch}
          className="mb-4"
        >
          <div className="relative flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                size={20}
                className="absolute left-4 top-3 text-gray-400"
              />

              <input
                ref={inputRef}
                type="text"
                placeholder="Search accounts"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full rounded-full border-2 border-gray-200 bg-white py-3 pl-12 pr-11 text-base outline-none focus:border-blue-500"
              />

              {searchText && (
                <button
                  type="button"
                  onClick={clearSearchText}
                  className="absolute right-3 top-2.5 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  title="Clear search"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!searchText.trim()}
              className="rounded-full bg-blue-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Search
            </button>
          </div>
        </form>

        {showSuggestions && (
          <div className="mb-6 rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-4 py-3">
              <p className="text-sm font-bold text-gray-900">
                Suggestions
              </p>
            </div>

            {loadingSuggestions ? (
              <div className="flex items-center gap-2 px-4 py-4 text-sm text-gray-500">
                <Loader
                  size={18}
                  className="animate-spin"
                />
                Searching accounts...
              </div>
            ) : suggestions.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {suggestions.map((suggestedUser) => (
                  <button
                    key={suggestedUser._id}
                    type="button"
                    onClick={() => openSearchQuery(suggestedUser.username)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
                  >
                    <img
                      src={suggestedUser.profilePicture || 'https://via.placeholder.com/40'}
                      alt={suggestedUser.username || ''}
                      className="h-10 w-10 rounded-full object-cover"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-gray-900">
                        {suggestedUser.firstName} {suggestedUser.lastName}
                      </p>

                      <p className="truncate text-xs text-gray-500">
                        @{suggestedUser.username}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="px-4 py-4 text-sm text-gray-500">
                No matching accounts
              </p>
            )}
          </div>
        )}

        {!queryFromUrl && recentSearches.length > 0 && (
          <div className="mb-6 rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h2 className="text-sm font-bold text-gray-900">
                Recent searches
              </h2>

              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-xs font-semibold text-blue-500 hover:text-blue-600"
              >
                Clear all
              </button>
            </div>

            <div className="divide-y divide-gray-100">
              {recentSearches.map((query) => (
                <div
                  key={query}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <Clock
                    size={18}
                    className="flex-shrink-0 text-gray-400"
                  />

                  <button
                    type="button"
                    onClick={() => openSearchQuery(query)}
                    className="min-w-0 flex-1 truncate text-left text-sm font-semibold text-gray-800 hover:text-blue-500"
                  >
                    {query}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteRecentSearch(query)}
                    className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                    title="Delete search"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {loadingResults && (
          <div className="flex justify-center py-10">
            <Loader
              className="animate-spin text-blue-500"
              size={32}
            />
          </div>
        )}

        {searched && !loadingResults && (
          <>
            {results.length > 0 ? (
              <>
                <p className="mb-4 text-gray-600">
                  Found {results.length} user{results.length !== 1 ? 's' : ''} for "{queryFromUrl}"
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {results.map((userResult) => (
                    <UserCard
                      key={userResult._id}
                      user={userResult}
                      onFollowChange={handleFollowChange}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="py-10 text-center text-gray-500">
                <p className="text-lg">
                  No users found
                </p>

                <p className="text-sm">
                  Try searching with a different term
                </p>
              </div>
            )}
          </>
        )}

        {!searched && !loadingResults && recentSearches.length === 0 && !showSuggestions && (
          <div className="py-16 text-center">
            <Search
              size={44}
              className="mx-auto mb-4 text-gray-300"
            />

            <p className="text-lg text-gray-500">
              Search for users
            </p>

            <p className="mt-2 text-sm text-gray-400">
              Type a name or username to see account suggestions
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
