import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../hooks/useApi';
import { Image, X } from 'lucide-react';

export default function CreatePost({ onPostCreated, focusSignal = 0 }) {
  const { user } = useContext(AuthContext);
  const textareaRef = useRef(null);

  const [content, setContent] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [imageFile, setImageFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const openComposer = () => {
    setIsExpanded(true);

    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  useEffect(() => {
    if (focusSignal) {
      openComposer();
    }
  }, [focusSignal]);

  useEffect(() => {
    window.addEventListener('open-create-post', openComposer);

    return () => {
      window.removeEventListener('open-create-post', openComposer);
    };
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size must be less than 5MB');
        return;
      }

      setImageFile(file);
      setIsExpanded(true);

      const reader = new FileReader();

      reader.onloadend = () => {
        setImagePreview(reader.result);
      };

      reader.readAsDataURL(file);

      setError('');
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!content.trim() && !imageFile) {
      setError('Write something or add an image');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let imageUrl = '';

      // =========================
      // Upload image to Cloudinary
      // =========================
      if (imageFile) {
        const formData = new FormData();

        formData.append('image', imageFile);

        const uploadResponse = await API.post(
          '/upload',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        imageUrl = uploadResponse.data.imageUrl;
      }

      // =========================
      // Create Post
      // =========================
      const response = await API.post('/posts', {
        content,
        image: imageUrl,
      });

      onPostCreated(response.data);

      // Reset form
      setContent('');
      setImageFile(null);
      setImagePreview('');
      setIsExpanded(false);
    } catch (err) {
      console.error('Error creating post:', err);

      setError(
        err.response?.data?.message ||
          'Failed to create post'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow mb-4 border border-gray-200">
      <div className="p-4">
        <div className="flex gap-4">

          {/* Profile Picture */}
          <img
            src={
              user?.profilePicture ||
              'https://via.placeholder.com/48'
            }
            alt={user?.username}
            className="w-12 h-12 rounded-full flex-shrink-0 object-cover"
          />

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="flex-1"
          >
            {/* Textarea */}
            <div
              onClick={() => setIsExpanded(true)}
              className="flex-1 mb-3"
            >
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) =>
                  setContent(e.target.value)
                }
                onClick={() => setIsExpanded(true)}
                placeholder="What's on your mind?"
                maxLength={280}
                className="w-full border rounded-lg p-3 resize-none focus:outline-none focus:border-blue-500 text-sm placeholder-gray-500"
                rows={isExpanded ? 3 : 1}
              />
            </div>

            {/* Image Preview */}
            {imagePreview && (
              <div className="relative mb-3 w-full max-w-md overflow-hidden rounded-lg border border-gray-200 bg-gray-100 aspect-[4/5]">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="h-full w-full object-contain"
                />

                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mb-3 p-2 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
                {error}
              </div>
            )}

            {/* Expanded Actions */}
            {isExpanded && (
              <div className="flex justify-between items-center border-t pt-3">

                {/* Left */}
                <div className="flex gap-2">
                  <label className="text-blue-500 hover:bg-blue-50 p-2 rounded cursor-pointer transition flex items-center gap-1">
                    <Image size={18} />

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Right */}
                <div className="flex items-center gap-2">

                  <span className="text-gray-500 text-xs">
                    {content.length}/280
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setIsExpanded(false);
                      setContent('');
                      removeImage();
                    }}
                    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-full transition"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      (!content.trim() &&
                        !imageFile) ||
                      loading
                    }
                    className="bg-blue-500 text-white px-6 py-2 rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition"
                  >
                    {loading
                      ? 'Posting...'
                      : 'Post'}
                  </button>
                </div>
              </div>
            )}

            {/* Collapsed State */}
            {!isExpanded && !content && (
              <div className="flex justify-between items-center text-gray-500 text-sm border-t pt-3">

                <label className="hover:text-blue-500 cursor-pointer transition flex items-center gap-1">

                  <Image size={18} />

                  Image

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
