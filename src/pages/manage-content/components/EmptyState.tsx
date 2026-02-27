
import React from 'react';

interface EmptyStateProps {
  onUpload: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ onUpload }) => {
  // Guard against missing callback
  const handleUpload = () => {
    if (typeof onUpload === 'function') {
      try {
        onUpload();
      } catch (error) {
        console.error('Error executing onUpload:', error);
      }
    } else {
      console.warn('onUpload prop is not a function');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-32">
      <div className="w-32 h-32 bg-[#1a1a2e] rounded-full flex items-center justify-center mb-6">
        <i className="ri-film-line text-6xl text-gray-600"></i>
      </div>
      <h2 className="text-2xl font-bold text-white mb-3">No Content Yet</h2>
      <p className="text-gray-400 mb-8 text-center max-w-md">
        Start building your streaming library by uploading your first movie or TV
        show
      </p>
      <button
        onClick={handleUpload}
        className="flex items-center gap-2 px-8 py-4 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-all duration-300 cursor-pointer whitespace-nowrap shadow-lg hover:shadow-red-600/30 transform hover:scale-105"
      >
        <i className="ri-upload-2-line text-xl"></i>
        Upload Content
      </button>
    </div>
  );
};

export default EmptyState;
