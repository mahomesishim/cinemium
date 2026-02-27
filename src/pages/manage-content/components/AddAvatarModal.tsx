import { useState } from 'react';
import { addAvatar } from '../../../utils/avatarStorage';

interface AddAvatarModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const AddAvatarModal = ({ onClose, onSuccess }: AddAvatarModalProps) => {
  const [uploadMethod, setUploadMethod] = useState<'url' | 'file'>('url');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [imageLoaded, setImageLoaded] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    setUploading(true);
    setError('');
    setImageLoaded(false);

    const reader = new FileReader();
    
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setAvatarUrl(result);
        setUploading(false);
      }
    };
    
    reader.onerror = () => {
      setError('Failed to read the file. Please try again.');
      setUploading(false);
      setImageLoaded(false);
    };
    
    reader.readAsDataURL(file);
  };

  const handleImageLoad = () => {
    setImageLoaded(true);
    setError('');
  };

  const handleImageError = () => {
    setImageLoaded(false);
    if (uploadMethod === 'url') {
      setError('Failed to load image from URL. Please check the URL and try again.');
    } else {
      setError('Failed to load the uploaded image. Please try a different file.');
    }
  };

  const handleSubmit = () => {
    setError('');

    // Validation
    if (!avatarUrl || !avatarUrl.trim()) {
      setError('Please provide an image');
      return;
    }

    if (!imageLoaded) {
      setError('Please wait for the image to load completely');
      return;
    }

    if (uploadMethod === 'url') {
      try {
        new URL(avatarUrl);
      } catch {
        setError('Please enter a valid URL');
        return;
      }
    }

    // Add avatar
    try {
      setUploading(true);
      addAvatar(avatarUrl);
      onSuccess();
    } catch (err) {
      console.error('Add avatar error:', err);
      setError('Failed to save avatar. Please try again.');
      setUploading(false);
    }
  };

  const handleMethodSwitch = (method: 'url' | 'file') => {
    setUploadMethod(method);
    setAvatarUrl('');
    setError('');
    setImageLoaded(false);
    setUploading(false);
  };

  const isSubmitDisabled = !avatarUrl || !imageLoaded || uploading;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 px-4">
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl w-full max-w-lg">
        {/* Header */}
        <div className="border-b border-gray-800 px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Add Profile Picture</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-2xl text-gray-400"></i>
          </button>
        </div>

        <div className="p-6">
          {/* Method Selector */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-white mb-3">Upload Method</label>
            <div className="flex gap-3">
              <button
                onClick={() => handleMethodSwitch('url')}
                className={`flex-1 py-2.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  uploadMethod === 'url'
                    ? 'bg-red-600 text-white'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                Image URL
              </button>
              <button
                onClick={() => handleMethodSwitch('file')}
                className={`flex-1 py-2.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  uploadMethod === 'file'
                    ? 'bg-red-600 text-white'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                Upload File
              </button>
            </div>
          </div>

          {/* Input Area */}
          {uploadMethod === 'url' ? (
            <div className="mb-6">
              <label className="block text-sm font-semibold text-white mb-2">Image URL</label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => {
                  setAvatarUrl(e.target.value);
                  setImageLoaded(false);
                  setError('');
                }}
                placeholder="https://example.com/avatar.jpg"
                className="w-full bg-[#333] border border-gray-700 rounded-lg px-4 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-red-600 transition-colors"
              />
            </div>
          ) : (
            <div className="mb-6">
              <label className="block text-sm font-semibold text-white mb-2">Upload Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                id="avatar-file-input"
              />
              <label
                htmlFor="avatar-file-input"
                className="flex items-center justify-center gap-2 w-full bg-[#333] border border-gray-700 rounded-lg px-4 py-3 text-gray-400 text-sm hover:border-red-600 transition-colors cursor-pointer"
              >
                <i className="ri-upload-2-line text-lg"></i>
                {uploading ? 'Processing...' : avatarUrl ? 'Change Image' : 'Choose Image File'}
              </label>
            </div>
          )}

          {/* Preview */}
          {avatarUrl && (
            <div className="mb-6">
              <label className="block text-sm font-semibold text-white mb-2">Preview</label>
              <div className="w-32 h-32 mx-auto rounded-lg overflow-hidden border border-gray-700 bg-gray-900 flex items-center justify-center relative">
                {!imageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 z-10">
                    <i className="ri-loader-4-line text-2xl text-gray-500 animate-spin"></i>
                  </div>
                )}
                <img
                  src={avatarUrl}
                  alt="Avatar preview"
                  className="w-full h-full object-cover"
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                />
              </div>
              {imageLoaded && (
                <p className="text-center text-green-400 text-xs mt-2 flex items-center justify-center gap-1">
                  <i className="ri-checkbox-circle-fill"></i>
                  Image loaded successfully
                </p>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-600/20 border border-red-600/50 rounded-lg flex items-start gap-2">
              <i className="ri-error-warning-line text-red-400 text-lg flex-shrink-0 mt-0.5"></i>
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={uploading}
              className="flex-1 bg-[#333] text-white py-2.5 rounded-lg font-semibold hover:bg-[#444] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitDisabled}
              className="flex-1 bg-red-600 text-white py-2.5 rounded-lg font-semibold hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Adding...' : 'Add Avatar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddAvatarModal;
