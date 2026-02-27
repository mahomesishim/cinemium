import React, { useState, useEffect } from 'react';
import { addContent, updateContent } from '../../../utils/storage';
import { Movie, Content, VideoSource } from '../../../types/content';
import { storeVideo, storeImage } from '../../../utils/videoStorage';

interface AddMovieModalProps {
  onClose: () => void;
  onSuccess: () => void;
  editContent?: Content | null;
}

const AddMovieModal = ({ onClose, onSuccess, editContent }: AddMovieModalProps) => {
  const [saving, setSaving] = useState(false);
  const [videoSource, setVideoSource] = useState<VideoSource>('link');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    rating: 85,
    maturityLevel: 'PG-13',
    year: new Date().getFullYear(),
    duration: '',
    genres: '',
    actors: '',
    coverUrl: '',
    backdropUrls: ['', '', ''],
    videoUrl: '',
    tmdbId: '',
    logoUrl: '',
    coverFile: null as File | null,
    backdropFiles: [null, null, null] as (File | null)[],
    videoFile: null as File | null,
    logoFile: null as File | null,
  });

  useEffect(() => {
    if (editContent && editContent.type === 'movie') {
      const movie = editContent as Movie;
      setVideoSource(movie.videoSource || (movie.tmdbId ? 'cinesrc' : movie.videoUrl?.startsWith('idb://') ? 'upload' : 'link'));
      setFormData({
        title: movie.title || '',
        description: movie.description || '',
        rating: movie.rating || 85,
        maturityLevel: movie.maturityLevel || 'PG-13',
        year: movie.year || new Date().getFullYear(),
        duration: movie.duration || '',
        genres: movie.genres?.join(', ') || '',
        actors: movie.actors?.join(', ') || '',
        coverUrl: movie.coverUrl || '',
        backdropUrls: [
          movie.backdropUrls?.[0] || '',
          movie.backdropUrls?.[1] || '',
          movie.backdropUrls?.[2] || ''
        ],
        videoUrl: movie.videoUrl || '',
        tmdbId: movie.tmdbId || '',
        logoUrl: movie.logoUrl || '',
        coverFile: null,
        backdropFiles: [null, null, null],
        videoFile: null,
        logoFile: null,
      });
    }
  }, [editContent]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);

    try {
      const id = editContent?.id || `movie_${Date.now()}`;

      let coverUrl = formData.coverUrl;
      if (formData.coverFile) {
        coverUrl = await storeImage(`${id}_cover`, formData.coverFile);
      }

      let logoUrl = formData.logoUrl;
      if (formData.logoFile) {
        logoUrl = await storeImage(`${id}_logo`, formData.logoFile);
      }

      const backdropUrls: string[] = [];
      for (let i = 0; i < 3; i++) {
        if (formData.backdropFiles[i]) {
          const url = await storeImage(`${id}_backdrop_${i}`, formData.backdropFiles[i]!);
          backdropUrls.push(url);
        } else if (formData.backdropUrls[i]) {
          backdropUrls.push(formData.backdropUrls[i]);
        }
      }

      let videoUrl = formData.videoUrl;
      if (videoSource === 'upload' && formData.videoFile) {
        videoUrl = await storeVideo(`${id}_video`, formData.videoFile);
      } else if (videoSource === 'cinesrc') {
        videoUrl = formData.tmdbId ? `https://vidsrc.to/embed/movie/${formData.tmdbId}` : '';
      }

      const movie: Movie = {
        id,
        type: 'movie',
        title: formData.title,
        description: formData.description,
        rating: formData.rating,
        maturityLevel: formData.maturityLevel,
        year: formData.year,
        duration: formData.duration,
        genres: formData.genres.split(',').map((g) => g.trim()).filter(Boolean),
        actors: formData.actors.split(',').map((a) => a.trim()).filter(Boolean),
        coverUrl,
        backdropUrls,
        logoUrl,
        videoUrl,
        videoSource,
        tmdbId: videoSource === 'cinesrc' ? formData.tmdbId : '',
        createdAt: editContent?.createdAt || Date.now(),
      };

      if (editContent) {
        updateContent(id, movie);
      } else {
        addContent(movie);
      }
      onSuccess();
    } catch (err) {
      console.error('Failed to save movie:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleBackdropUrlChange = (index: number, value: string) => {
    const newUrls = [...formData.backdropUrls];
    newUrls[index] = value;
    setFormData({ ...formData, backdropUrls: newUrls });
  };

  const handleBackdropFileChange = (index: number, file: File | null) => {
    const newFiles = [...formData.backdropFiles];
    newFiles[index] = file;
    setFormData({ ...formData, backdropFiles: newFiles });
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 overflow-y-auto p-4">
      <div className="bg-[#181818] rounded-lg p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto my-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">
            {editContent ? 'Edit Movie' : 'Add Movie'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white cursor-pointer">
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-300 text-xs font-medium mb-1">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                required
              />
            </div>
            <div>
              <label className="block text-gray-300 text-xs font-medium mb-1">Duration *</label>
              <input
                type="text"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                placeholder="e.g., 2h 15m"
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 text-xs font-medium mb-1">Description *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-gray-300 text-xs font-medium mb-1">Rating (%) *</label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.rating}
                onChange={(e) =>
                  setFormData({ ...formData, rating: parseInt(e.target.value, 10) || 0 })
                }
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                required
              />
            </div>
            <div>
              <label className="block text-gray-300 text-xs font-medium mb-1">Maturity *</label>
              <select
                value={formData.maturityLevel}
                onChange={(e) => setFormData({ ...formData, maturityLevel: e.target.value })}
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
              >
                <option>G</option>
                <option>PG</option>
                <option>PG-13</option>
                <option>R</option>
                <option>NC-17</option>
              </select>
            </div>
            <div>
              <label className="block text-gray-300 text-xs font-medium mb-1">Year *</label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) =>
                  setFormData({ ...formData, year: parseInt(e.target.value, 10) || new Date().getFullYear() })
                }
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 text-xs font-medium mb-1">Genres (comma-separated) *</label>
            <input
              type="text"
              value={formData.genres}
              onChange={(e) => setFormData({ ...formData, genres: e.target.value })}
              placeholder="e.g., Action, Thriller, Sci-Fi"
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
              required
            />
          </div>

          <div>
            <label className="block text-gray-300 text-xs font-medium mb-1">Actors (comma-separated)</label>
            <input
              type="text"
              value={formData.actors}
              onChange={(e) => setFormData({ ...formData, actors: e.target.value })}
              placeholder="e.g., John Doe, Jane Smith"
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
            />
          </div>

          {/* Cover Image */}
          <div>
            <label className="block text-gray-300 text-xs font-medium mb-1">Cover Image</label>
            <input
              type="text"
              value={formData.coverUrl}
              onChange={(e) => setFormData({ ...formData, coverUrl: e.target.value })}
              placeholder="URL"
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20 mb-1.5"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setFormData({ ...formData, coverFile: e.target.files?.[0] || null })
              }
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-xs focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
            />
          </div>

          {/* Logo Image */}
          <div>
            <label className="block text-gray-300 text-xs font-medium mb-1">
              Logo Image <span className="text-gray-500">(optional — replaces title text on billboard)</span>
            </label>
            {formData.logoUrl && (
              <div className="mb-2 h-16 bg-gray-900/50 rounded-lg p-2 inline-flex items-center">
                <img src={formData.logoUrl} alt="Logo preview" className="h-full object-contain" />
              </div>
            )}
            <input
              type="text"
              value={formData.logoUrl}
              onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
              placeholder="Logo URL (transparent PNG recommended)"
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20 mb-1.5"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setFormData({ ...formData, logoFile: e.target.files?.[0] || null })
              }
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-xs focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
            />
          </div>

          <div>
            <label className="block text-gray-300 text-xs font-medium mb-1">
              Backdrop Images (up to 3 — used as billboard banners)
            </label>
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="mb-2">
                <input
                  type="text"
                  value={formData.backdropUrls[idx]}
                  onChange={(e) => handleBackdropUrlChange(idx, e.target.value)}
                  placeholder={`Backdrop ${idx + 1} URL`}
                  className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20 mb-1.5"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleBackdropFileChange(idx, e.target.files?.[0] || null)}
                  className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-xs focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                />
              </div>
            ))}
          </div>

          {/* Video Source Selection */}
          <div>
            <label className="block text-gray-300 text-xs font-medium mb-2">Video Source *</label>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setVideoSource('link')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all cursor-pointer whitespace-nowrap ${
                  videoSource === 'link'
                    ? 'bg-red-600 text-white'
                    : 'bg-[#333] text-gray-400 hover:bg-[#444] hover:text-white'
                }`}
              >
                <i className="ri-link text-base"></i>
                Link URL
              </button>
              <button
                type="button"
                onClick={() => setVideoSource('upload')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all cursor-pointer whitespace-nowrap ${
                  videoSource === 'upload'
                    ? 'bg-red-600 text-white'
                    : 'bg-[#333] text-gray-400 hover:bg-[#444] hover:text-white'
                }`}
              >
                <i className="ri-upload-2-line text-base"></i>
                Upload
              </button>
              <button
                type="button"
                onClick={() => setVideoSource('cinesrc')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all cursor-pointer whitespace-nowrap ${
                  videoSource === 'cinesrc'
                    ? 'bg-red-600 text-white'
                    : 'bg-[#333] text-gray-400 hover:bg-[#444] hover:text-white'
                }`}
              >
                <i className="ri-movie-2-line text-base"></i>
                CineSrc
              </button>
            </div>

            {videoSource === 'link' && (
              <input
                type="text"
                value={formData.videoUrl}
                onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                placeholder="Paste video URL here"
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
              />
            )}

            {videoSource === 'upload' && (
              <input
                type="file"
                accept="video/*"
                onChange={(e) =>
                  setFormData({ ...formData, videoFile: e.target.files?.[0] || null })
                }
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-xs focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
              />
            )}

            {videoSource === 'cinesrc' && (
              <div>
                <input
                  type="text"
                  value={formData.tmdbId}
                  onChange={(e) => setFormData({ ...formData, tmdbId: e.target.value })}
                  placeholder="Enter TMDB ID (e.g., 1084242)"
                  className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                />
                <p className="text-gray-500 text-xs mt-1.5">
                  <i className="ri-information-line mr-1"></i>
                  Find the TMDB ID from themoviedb.org — it&apos;s the number in the movie URL
                </p>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-red-600 text-white py-2.5 rounded-md font-semibold hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap text-sm disabled:opacity-50"
            >
              {saving ? 'Saving...' : editContent ? 'Update Movie' : 'Add Movie'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-700 text-white py-2.5 rounded-md font-semibold hover:bg-gray-600 transition-colors cursor-pointer whitespace-nowrap text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddMovieModal;
