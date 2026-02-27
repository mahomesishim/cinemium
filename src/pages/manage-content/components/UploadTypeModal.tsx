
import { useState, MouseEvent } from 'react';

interface UploadTypeModalProps {
  /** Callback to close the modal */
  onClose: () => void;
  /** Called when the user selects the “Movie” option */
  onSelectMovie: () => void;
  /** Called when the user selects the “TV Show” option */
  onSelectTVShow: () => void;
}

/**
 * A simple modal that lets the user choose what type of content they want to upload.
 *
 * The component is deliberately kept stateless apart from the hover state, making it
 * easy to test and reuse. All interactions are wrapped in `try / catch` blocks so
 * that a failing handler will not break the UI.
 */
const UploadTypeModal = ({
  onClose,
  onSelectMovie,
  onSelectTVShow,
}: UploadTypeModalProps) => {
  const [hoveredType, setHoveredType] = useState<string | null>(null);

  /** Safely invoke a callback – any error will be logged but won’t crash the UI */
  const safeInvoke = (callback: () => void) => {
    try {
      callback();
    } catch (err) {
      console.error('UploadTypeModal callback error:', err);
    }
  };

  const handleClose = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    safeInvoke(onClose);
  };

  const handleSelectMovie = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    safeInvoke(onSelectMovie);
  };

  const handleSelectTVShow = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    safeInvoke(onSelectTVShow);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 px-4">
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-8 max-w-lg w-full animate-fadeIn">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-white">
            What would you like to upload?
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition-all duration-200 cursor-pointer"
            aria-label="Close modal"
          >
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Movie option */}
          <button
            type="button"
            onClick={handleSelectMovie}
            onMouseEnter={() => setHoveredType('movie')}
            onMouseLeave={() => setHoveredType(null)}
            className={`flex flex-col items-center gap-4 p-8 rounded-xl border-2 transition-all duration-300 cursor-pointer ${
              hoveredType === 'movie'
                ? 'border-red-600 bg-red-600/10 shadow-lg shadow-red-600/20'
                : 'border-gray-700 bg-[#222] hover:border-gray-500'
            }`}
          >
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                hoveredType === 'movie' ? 'bg-red-600' : 'bg-gray-800'
              }`}
            >
              <i
                className={`ri-film-line text-3xl transition-colors duration-300 ${
                  hoveredType === 'movie' ? 'text-white' : 'text-gray-400'
                }`}
              ></i>
            </div>
            <div className="text-center">
              <h3 className="text-white font-semibold text-lg mb-1">Movie</h3>
              <p className="text-gray-400 text-sm">Upload a single film</p>
            </div>
          </button>

          {/* TV Show option */}
          <button
            type="button"
            onClick={handleSelectTVShow}
            onMouseEnter={() => setHoveredType('tvshow')}
            onMouseLeave={() => setHoveredType(null)}
            className={`flex flex-col items-center gap-4 p-8 rounded-xl border-2 transition-all duration-300 cursor-pointer ${
              hoveredType === 'tvshow'
                ? 'border-red-600 bg-red-600/10 shadow-lg shadow-red-600/20'
                : 'border-gray-700 bg-[#222] hover:border-gray-500'
            }`}
          >
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                hoveredType === 'tvshow' ? 'bg-red-600' : 'bg-gray-800'
              }`}
            >
              <i
                className={`ri-tv-2-line text-3xl transition-colors duration-300 ${
                  hoveredType === 'tvshow' ? 'text-white' : 'text-gray-400'
                }`}
              ></i>
            </div>
            <div className="text-center">
              <h3 className="text-white font-semibold text-lg mb-1">TV Show</h3>
              <p className="text-gray-400 text-sm">Upload a series with seasons</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadTypeModal;
