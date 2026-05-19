import React from 'react';
import { Plus } from 'lucide-react';

const getUniqueAuthors = (posts) => {
  const authors = [];
  const seen = new Set();

  (posts || []).forEach((post) => {
    const author = post.author;
    const authorId = author?._id || author?.id;

    if (authorId && !seen.has(authorId)) {
      seen.add(authorId);
      authors.push(author);
    }
  });

  return authors.slice(0, 12);
};

export default function StoriesTray({ user, posts }) {
  const authors = getUniqueAuthors(posts);

  return (
    <div className="mb-6 overflow-hidden border-b border-gray-200 bg-white px-4 py-4 sm:rounded-lg sm:border">
      <div className="flex gap-4 overflow-x-auto pb-1">
        <button
          type="button"
          className="w-20 flex-shrink-0 text-center"
        >
          <div className="relative mx-auto h-16 w-16 rounded-full border-2 border-gray-200 p-0.5">
            <img
              src={user?.profilePicture || 'https://via.placeholder.com/80'}
              alt={user?.username || ''}
              className="h-full w-full rounded-full object-cover"
            />

            <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-blue-500 text-white">
              <Plus size={14} />
            </span>
          </div>

          <p className="mt-2 truncate text-xs text-gray-800">
            Your story
          </p>
        </button>

        {authors.map((author) => (
          <button
            type="button"
            key={author._id || author.id}
            className="w-20 flex-shrink-0 text-center"
          >
            <div className="mx-auto h-16 w-16 rounded-full p-0.5 shadow-[0_0_18px_rgba(46,204,113,0.24)]" style={{ background: 'linear-gradient(135deg, #e6e6e6, #2ecc71 55%, #3a3a40)' }}>
              <div className="h-full w-full rounded-full bg-white p-0.5">
                <img
                  src={author.profilePicture || 'https://via.placeholder.com/80'}
                  alt={author.username}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
            </div>

            <p className="mt-2 truncate text-xs text-gray-800">
              {author.username}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
