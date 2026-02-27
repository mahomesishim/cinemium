import { useState, useEffect } from 'react';
import { addContent, updateContent } from '../../../utils/storage';
import { TVShow, Season, Episode, Content, VideoSource } from '../../../types/content';
import { storeVideo, storeImage } from '../../../utils/videoStorage';

interface AddTVShowModalProps {
  onClose: () => void;
  onSuccess: () => void;
  editContent?: Content | null;
}

const AddTVShowModal = ({ onClose, onSuccess, editContent }: AddTVShowModalProps) => {
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [fetchSuccess, setFetchSuccess] = useState('');
  const [tmdbInput, setTmdbInput] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    rating: 85,
    maturityLevel: 'PG-13',
    year: new Date().getFullYear(),
    genres: '',
    actors: '',
    coverUrl: '',
    backdropUrls: ['', '', ''],
    coverFile: null as File | null,
    backdropFiles: [null, null, null] as (File | null)[],
    numSeasons: 1,
    tmdbId: '',
    logoUrl: '',
    logoFile: null as File | null,
  });

  const [seasons, setSeasons] = useState<
    (Season & {
      episodeFiles: (File | null)[];
      episodeCoverFiles: (File | null)[];
      episodeVideoSources: VideoSource[];
    })[]
  >([
    {
      seasonNumber: 1,
      summary: '',
      episodes: [],
      episodeFiles: [],
      episodeCoverFiles: [],
      episodeVideoSources: [],
    },
  ]);

  useEffect(() => {
    if (editContent && editContent.type === 'tvshow') {
      const tvShow = editContent as TVShow;
      setFormData({
        title: tvShow.title || '',
        description: tvShow.description || '',
        rating: tvShow.rating || 85,
        maturityLevel: tvShow.maturityLevel || 'PG-13',
        year: tvShow.year || new Date().getFullYear(),
        genres: tvShow.genres?.join(', ') || '',
        actors: tvShow.actors?.join(', ') || '',
        coverUrl: tvShow.coverUrl || '',
        backdropUrls: [
          tvShow.backdropUrls?.[0] || '',
          tvShow.backdropUrls?.[1] || '',
          tvShow.backdropUrls?.[2] || '',
        ],
        coverFile: null,
        backdropFiles: [null, null, null],
        numSeasons: tvShow.seasons?.length || 1,
        tmdbId: tvShow.tmdbId || '',
        logoUrl: tvShow.logoUrl || '',
        logoFile: null,
      });
      setTmdbInput(tvShow.tmdbId || '');
    }
  }, [editContent]);

  const extractTmdbId = (input: string): string => {
    const trimmed = input.trim();
    const urlMatch = trimmed.match(/themoviedb\.org\/tv\/(\d+)/i);
    if (urlMatch) return urlMatch[1];
    const numMatch = trimmed.match(/^(\d+)$/);
    if (numMatch) return numMatch[1];
    return '';
  };

  const fetchFromTMDB = async () => {
    const tmdbUrl = tmdbInput.trim();
    if (!tmdbUrl) {
      setFetchError('Please paste a TMDB URL (e.g. https://www.themoviedb.org/tv/1396-breaking-bad) or enter a numeric ID.');
      return;
    }

    setFetching(true);
    setFetchError('');
    setFetchSuccess('');

    try {
      const supabaseUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl) {
        throw new Error('Supabase URL is not configured. Check your environment variables.');
      }

      const endpoint = `${supabaseUrl}/functions/v1/import-tv`;

      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseAnonKey}`,
            'apikey': supabaseAnonKey,
          },
          body: JSON.stringify({ tmdbUrl }),
        });
      } catch (networkErr: any) {
        throw new Error(
          `Network error — could not reach the server. ` +
          `Check your internet connection. (${networkErr?.message || 'fetch failed'})`
        );
      }

      let data: any;
      try {
        data = await response.json();
      } catch {
        throw new Error(`Server returned a non-JSON response (status ${response.status}). The edge function may not be deployed yet.`);
      }

      if (!response.ok) {
        throw new Error(data?.error || `Server error ${response.status}`);
      }

      // Normalize: support both snake_case (spec) and camelCase (legacy)
      const title       = data.title       || '';
      const description = data.description || '';
      const year        = data.year        || new Date().getFullYear();
      const rating      = data.rating      || 85;
      const genres      = data.genres      || [];
      const coverUrl    = data.coverUrl    || data.cover    || '';
      const backdropUrl = data.backdropUrl || data.backdrop || '';
      const tmdbId      = String(data.tmdbId || data.tmdb_id || '');
      const rawSeasons  = data.seasons     || [];

      // Update form fields
      setFormData((prev) => ({
        ...prev,
        tmdbId,
        title,
        description,
        rating,
        year,
        genres: genres.join(', '),
        coverUrl,
        backdropUrls: [backdropUrl, prev.backdropUrls[1], prev.backdropUrls[2]],
        numSeasons: rawSeasons.length,
      }));

      // Build seasons — normalize both snake_case and camelCase episode fields
      const builtSeasons = rawSeasons.map((s: any) => {
        const seasonNumber = s.seasonNumber ?? s.season_number ?? 1;
        const summary      = s.summary ?? s.overview ?? '';
        const rawEpisodes  = s.episodes ?? [];

        const episodes = rawEpisodes.map((ep: any) => {
          const epNum    = ep.episodeNumber ?? ep.episode_number ?? 0;
          const embedUrl = ep.embedUrl ?? ep.embed_url
            ?? `https://cinesrc.st/embed/tv/${tmdbId}?s=${seasonNumber}&e=${epNum}`;

          return {
            id:            ep.id ?? `ep_${tmdbId}_s${seasonNumber}_e${epNum}`,
            episodeNumber: epNum,
            title:         ep.title ?? `Episode ${epNum}`,
            summary:       ep.summary ?? ep.overview ?? '',
            duration:      ep.duration ?? '',
            coverUrl:      ep.coverUrl ?? ep.still_path ?? '',
            videoUrl:      embedUrl,
            videoSource:   'cinesrc' as const,
            tmdbId,
            embedUrl,
          };
        });

        return {
          seasonNumber,
          summary,
          episodes,
          episodeFiles:        episodes.map(() => null as File | null),
          episodeCoverFiles:   episodes.map(() => null as File | null),
          episodeVideoSources: episodes.map(() => 'cinesrc' as const),
        };
      });

      setSeasons(builtSeasons);

      const totalEps = builtSeasons.reduce((sum: number, s: any) => sum + s.episodes.length, 0);
      setFetchSuccess(
        `✓ "${title}" loaded — ${builtSeasons.length} season${builtSeasons.length !== 1 ? 's' : ''}, ` +
        `${totalEps} episode${totalEps !== 1 ? 's' : ''}. All set to CineSrc.`
      );
    } catch (err: any) {
      setFetchError(err instanceof Error ? err.message : 'Failed to fetch from TMDB.');
    } finally {
      setFetching(false);
    }
  };

  const handleNumSeasonsChange = (num: number) => {
    if (num < 1) num = 1;
    const newSeasons = Array.from({ length: num }, (_, i) =>
      seasons[i] || {
        seasonNumber: i + 1,
        summary: '',
        episodes: [],
        episodeFiles: [],
        episodeCoverFiles: [],
        episodeVideoSources: [],
      }
    );
    setSeasons(newSeasons);
    setFormData({ ...formData, numSeasons: num });
  };

  const addEpisode = (seasonIndex: number) => {
    const newSeasons = [...seasons];
    const episodeNumber = newSeasons[seasonIndex].episodes.length + 1;
    newSeasons[seasonIndex].episodes.push({
      id: `ep_${Date.now()}_${episodeNumber}`,
      episodeNumber,
      title: '',
      summary: '',
      coverUrl: '',
      videoUrl: '',
      duration: '',
    });
    newSeasons[seasonIndex].episodeFiles.push(null);
    newSeasons[seasonIndex].episodeCoverFiles.push(null);
    newSeasons[seasonIndex].episodeVideoSources.push('link');
    setSeasons(newSeasons);
  };

  const removeEpisode = (seasonIndex: number, episodeIndex: number) => {
    const newSeasons = [...seasons];
    newSeasons[seasonIndex].episodes.splice(episodeIndex, 1);
    newSeasons[seasonIndex].episodeFiles.splice(episodeIndex, 1);
    newSeasons[seasonIndex].episodeCoverFiles.splice(episodeIndex, 1);
    newSeasons[seasonIndex].episodeVideoSources.splice(episodeIndex, 1);
    newSeasons[seasonIndex].episodes.forEach((ep, idx) => {
      ep.episodeNumber = idx + 1;
    });
    setSeasons(newSeasons);
  };

  const handleEpisodeChange = (
    seasonIndex: number,
    episodeIndex: number,
    field: keyof Episode,
    value: string | number
  ) => {
    const newSeasons = [...seasons];
    newSeasons[seasonIndex].episodes[episodeIndex] = {
      ...newSeasons[seasonIndex].episodes[episodeIndex],
      [field]: value,
    };
    setSeasons(newSeasons);
  };

  const handleEpisodeVideoSource = (seasonIndex: number, episodeIndex: number, source: VideoSource) => {
    const newSeasons = [...seasons];
    newSeasons[seasonIndex].episodeVideoSources[episodeIndex] = source;
    setSeasons(newSeasons);
  };

  const handleEpisodeVideoFile = (seasonIndex: number, episodeIndex: number, file: File | null) => {
    const newSeasons = [...seasons];
    newSeasons[seasonIndex].episodeFiles[episodeIndex] = file;
    setSeasons(newSeasons);
  };

  const handleEpisodeCoverFile = (seasonIndex: number, episodeIndex: number, file: File | null) => {
    const newSeasons = [...seasons];
    newSeasons[seasonIndex].episodeCoverFiles[episodeIndex] = file;
    setSeasons(newSeasons);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation check
    if (!formData.title.trim()) {
      setFetchError('Title is required');
      return;
    }
    
    if (!formData.description.trim()) {
      setFetchError('Description is required');
      return;
    }
    
    if (!formData.genres.trim()) {
      setFetchError('At least one genre is required');
      return;
    }
    
    // Check if at least one season has episodes
    const hasEpisodes = seasons.some(s => s.episodes.length > 0);
    if (!hasEpisodes) {
      setFetchError('Please add at least one episode to any season');
      return;
    }
    
    // Check if all episodes have titles
    for (let si = 0; si < seasons.length; si++) {
      for (let ei = 0; ei < seasons[si].episodes.length; ei++) {
        const ep = seasons[si].episodes[ei];
        if (!ep.title.trim()) {
          setFetchError(`Season ${si + 1}, Episode ${ei + 1} needs a title`);
          return;
        }
        
        const videoSource = seasons[si].episodeVideoSources[ei];
        if (videoSource === 'link' && !ep.videoUrl.trim()) {
          setFetchError(`Season ${si + 1}, Episode ${ei + 1} needs a video URL`);
          return;
        }
        if (videoSource === 'upload' && !seasons[si].episodeFiles[ei]) {
          setFetchError(`Season ${si + 1}, Episode ${ei + 1} needs a video file`);
          return;
        }
      }
    }
    
    setSaving(true);
    setFetchError('');

    try {
      const id = editContent?.id || `tvshow_${Date.now()}`;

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

      const processedSeasons: Season[] = [];
      for (let si = 0; si < seasons.length; si++) {
        const season = seasons[si];
        const processedEpisodes: Episode[] = [];

        for (let ei = 0; ei < season.episodes.length; ei++) {
          const ep = season.episodes[ei];
          const epVideoSource = season.episodeVideoSources[ei] || 'link';

          let epVideoUrl = ep.videoUrl;
          if (epVideoSource === 'upload' && season.episodeFiles[ei]) {
            epVideoUrl = await storeVideo(`${id}_s${si + 1}_e${ei + 1}_video`, season.episodeFiles[ei]!);
          } else if (epVideoSource === 'cinesrc') {
            epVideoUrl = ep.embedUrl || '';
          }

          let epCoverUrl = ep.coverUrl || '';
          if (season.episodeCoverFiles[ei]) {
            epCoverUrl = await storeImage(`${id}_s${si + 1}_e${ei + 1}_cover`, season.episodeCoverFiles[ei]!);
          }

          processedEpisodes.push({
            ...ep,
            videoUrl: epVideoUrl,
            coverUrl: epCoverUrl,
            videoSource: epVideoSource,
            tmdbId: epVideoSource === 'cinesrc' ? ep.tmdbId || formData.tmdbId : '',
            embedUrl: ep.embedUrl || '',
          });
        }

        processedSeasons.push({
          seasonNumber: season.seasonNumber,
          summary: season.summary,
          episodes: processedEpisodes,
        });
      }

      const tvShow: TVShow = {
        id,
        type: 'tvshow',
        title: formData.title,
        description: formData.description,
        rating: formData.rating,
        maturityLevel: formData.maturityLevel,
        year: formData.year,
        genres: formData.genres.split(',').map((g) => g.trim()).filter(Boolean),
        actors: formData.actors.split(',').map((a) => a.trim()).filter(Boolean),
        coverUrl,
        backdropUrls,
        logoUrl,
        seasons: processedSeasons,
        tmdbId: formData.tmdbId,
        createdAt: editContent?.createdAt || Date.now(),
      };

      if (editContent) {
        updateContent(id, tvShow);
      } else {
        await addContent(tvShow);
      }
      onSuccess();
    } catch (err) {
      console.error('Failed to save TV show:', err);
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

  const [expandedSeasons, setExpandedSeasons] = useState<Record<number, boolean>>({});

  const toggleSeasonExpand = (idx: number) => {
    setExpandedSeasons((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const totalEpisodes = seasons.reduce((sum, s) => sum + s.episodes.length, 0);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 overflow-y-auto p-4">
      <div className="bg-[#181818] rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto my-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">{editContent ? 'Edit TV Show' : 'Add TV Show'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white cursor-pointer">
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* TMDB Auto-Fill Section */}
          <div className="p-4 bg-gradient-to-r from-red-600/10 to-orange-600/10 border border-red-600/30 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <i className="ri-magic-line text-red-500 text-lg"></i>
              <h3 className="text-white font-semibold text-sm">Auto-Fill from TMDB</h3>
              <span className="px-2 py-0.5 bg-red-600/20 text-red-400 text-xs rounded-full font-medium">Recommended</span>
            </div>
            <p className="text-gray-400 text-xs mb-3">
              Paste the TMDB URL of the TV show and we&apos;ll automatically fetch everything — title, description, all seasons &amp; episodes, ready for CineSrc playback.
            </p>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={tmdbInput}
                  onChange={(e) => {
                    setTmdbInput(e.target.value);
                    setFetchError('');
                    setFetchSuccess('');
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); fetchFromTMDB(); } }}
                  placeholder="Paste TMDB URL — e.g. https://www.themoviedb.org/tv/1396-breaking-bad"
                  className="w-full px-3 py-2 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20 pr-10"
                />
                {tmdbInput && extractTmdbId(tmdbInput) && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-400 text-xs font-mono">
                    #{extractTmdbId(tmdbInput)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={fetchFromTMDB}
                disabled={fetching || !tmdbInput.trim()}
                className="px-5 py-2 bg-red-600 text-white rounded-md font-semibold text-sm hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {fetching ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Fetching...
                  </>
                ) : (
                  <>
                    <i className="ri-download-line"></i>
                    Fetch
                  </>
                )}
              </button>
            </div>
            {fetchError && (
              <div className="mt-2 p-2 bg-red-900/20 border border-red-800/40 rounded">
                <p className="text-red-400 text-xs flex items-start gap-1">
                  <i className="ri-error-warning-line mt-0.5 shrink-0"></i>
                  <span>{fetchError}</span>
                </p>
              </div>
            )}
            {fetchSuccess && (
              <p className="text-green-400 text-xs mt-2 flex items-center gap-1">
                <i className="ri-check-line"></i> {fetchSuccess}
              </p>
            )}
            <p className="text-gray-500 text-xs mt-2">
              <i className="ri-information-line mr-1"></i>
              Go to{' '}
              <a href="https://www.themoviedb.org" target="_blank" rel="nofollow noreferrer" className="text-red-400 hover:underline">
                themoviedb.org
              </a>
              , search your show, open it, and copy the URL from your browser.
            </p>
          </div>

          {/* Basic Info */}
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
              <label className="block text-gray-300 text-xs font-medium mb-1">Number of Seasons</label>
              <input
                type="number"
                min="1"
                value={formData.numSeasons}
                onChange={(e) => handleNumSeasonsChange(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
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
                  setFormData({ ...formData, rating: parseInt(e.target.value) || 0 })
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
                <option>TV-MA</option>
                <option>TV-14</option>
                <option>TV-PG</option>
                <option>TV-G</option>
                <option>TV-Y</option>
                <option>TV-Y7</option>
              </select>
            </div>
            <div>
              <label className="block text-gray-300 text-xs font-medium mb-1">Year *</label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) =>
                  setFormData({ ...formData, year: parseInt(e.target.value) || new Date().getFullYear() })
                }
                className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                required
              />
            </div>
          </div>

          {/* Genres & Actors */}
          <div>
            <label className="block text-gray-300 text-xs font-medium mb-1">Genres (comma-separated) *</label>
            <input
              type="text"
              value={formData.genres}
              onChange={(e) => setFormData({ ...formData, genres: e.target.value })}
              placeholder="e.g., Drama, Thriller, Mystery"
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
            {formData.coverUrl && (
              <div className="mb-2 w-20 h-28 rounded overflow-hidden bg-gray-800">
                <img src={formData.coverUrl} alt="Cover preview" className="w-full h-full object-cover object-top" />
              </div>
            )}
            <input
              type="text"
              value={formData.coverUrl}
              onChange={(e) => setFormData({ ...formData, coverUrl: e.target.value })}
              placeholder="URL"
              className="w-full mb-1.5 px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  coverFile: e.target.files?.[0] || null,
                })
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
              className="w-full mb-1.5 px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  logoFile: e.target.files?.[0] || null,
                })
              }
              className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-xs focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
            />
          </div>

          {/* Backdrop Images */}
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
                  className="w-full mb-1.5 px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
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

          {/* Seasons & Episodes */}
          <div className="border-t border-gray-700 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-white">Seasons &amp; Episodes</h3>
              {totalEpisodes > 0 && (
                <span className="text-gray-400 text-xs">
                  {seasons.length} season{seasons.length !== 1 ? 's' : ''} · {totalEpisodes} episode
                  {totalEpisodes !== 1 ? 's' : ''}
                </span>
              )}
            </div>

            {seasons.map((season, seasonIdx) => {
              const isExpanded = expandedSeasons[seasonIdx] ?? seasons.length <= 3;
              const allCineSrc = season.episodes.length > 0 && season.episodeVideoSources.every((s) => s === 'cinesrc');

              return (
                <div key={seasonIdx} className="mb-3 bg-black/30 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSeasonExpand(seasonIdx)}
                    className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3">
                      <h4 className="text-base font-semibold text-white">Season {season.seasonNumber}</h4>
                      <span className="text-gray-500 text-xs">
                        {season.episodes.length} episode{season.episodes.length !== 1 ? 's' : ''}
                      </span>
                      {allCineSrc && season.episodes.length > 0 && (
                        <span className="px-1.5 py-0.5 bg-red-600/20 text-red-400 text-xs rounded font-medium">CineSrc</span>
                      )}
                    </div>
                    <i className={`ri-arrow-${isExpanded ? 'up' : 'down'}-s-line text-gray-400 text-lg`}></i>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4">
                      <div className="mb-3">
                        <label className="block text-gray-300 text-xs font-medium mb-1">Season Summary</label>
                        <textarea
                          value={season.summary}
                          onChange={(e) => {
                            const ns = [...seasons];
                            ns[seasonIdx] = { ...ns[seasonIdx], summary: e.target.value };
                            setSeasons(ns);
                          }}
                          rows={2}
                          className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded-md text-white text-sm focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
                        />
                      </div>

                      <div className="space-y-3">
                        {season.episodes.map((episode, epIdx) => {
                          const epVideoSource = season.episodeVideoSources[epIdx] || 'link';
                          return (
                            <div key={epIdx} className="p-3 bg-[#222] rounded border border-gray-700">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-white font-medium text-sm">
                                    Episode {episode.episodeNumber}
                                  </span>
                                  {epVideoSource === 'cinesrc' && (
                                    <span className="px-1.5 py-0.5 bg-red-600/20 text-red-400 text-xs rounded font-medium">
                                      CineSrc
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeEpisode(seasonIdx, epIdx)}
                                  className="text-red-500 hover:text-red-400 cursor-pointer"
                                >
                                  <i className="ri-delete-bin-line"></i>
                                </button>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={episode.title}
                                  onChange={(e) =>
                                    handleEpisodeChange(seasonIdx, epIdx, 'title', e.target.value)
                                  }
                                  placeholder="Episode Title *"
                                  className="px-3 py-1.5 bg-[#333] border border-gray-700 rounded text-white text-sm"
                                  required
                                />
                                <input
                                  type="text"
                                  value={episode.duration}
                                  onChange={(e) =>
                                    handleEpisodeChange(seasonIdx, epIdx, 'duration', e.target.value)
                                  }
                                  placeholder="Duration (e.g., 45m)"
                                  className="px-3 py-1.5 bg-[#333] border border-gray-700 rounded text-white text-sm"
                                />
                              </div>

                              <textarea
                                value={episode.summary || ''}
                                onChange={(e) =>
                                  handleEpisodeChange(seasonIdx, epIdx, 'summary', e.target.value)
                                }
                                placeholder="Episode Summary (optional)"
                                rows={1}
                                className="w-full mt-2 px-3 py-1.5 bg-[#333] border border-gray-700 rounded text-white text-sm"
                              />

                              {/* Episode Cover */}
                              <div className="mt-2">
                                <span className="text-gray-400 text-xs">Episode Cover</span>
                                {episode.coverUrl && (
                                  <div className="mt-1 mb-1 w-24 h-14 rounded overflow-hidden bg-gray-800">
                                    <img src={episode.coverUrl} alt="" className="w-full h-full object-cover object-top" />
                                  </div>
                                )}
                                <input
                                  type="text"
                                  value={episode.coverUrl || ''}
                                  onChange={(e) =>
                                    handleEpisodeChange(seasonIdx, epIdx, 'coverUrl', e.target.value)
                                  }
                                  placeholder="Cover URL (optional)"
                                  className="w-full mt-1 px-3 py-1.5 bg-[#333] border border-gray-700 rounded text-white text-sm"
                                />
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    handleEpisodeCoverFile(seasonIdx, epIdx, e.target.files?.[0] || null)
                                  }
                                  className="w-full mt-1 px-3 py-1.5 bg-[#333] border border-gray-700 rounded text-white text-xs"
                                />
                              </div>

                              {/* Episode Video Source */}
                              <div className="mt-2">
                                <span className="text-gray-400 text-xs block mb-1.5">Episode Video</span>
                                <div className="flex gap-1.5 mb-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEpisodeVideoSource(seasonIdx, epIdx, 'link')}
                                    className={`flex items-center gap-1 px-3 py-1 rounded text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                                      epVideoSource === 'link'
                                        ? 'bg-red-600 text-white'
                                        : 'bg-[#444] text-gray-400 hover:bg-[#555]'
                                    }`}
                                  >
                                    <i className="ri-link text-xs"></i> Link
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleEpisodeVideoSource(seasonIdx, epIdx, 'upload')}
                                    className={`flex items-center gap-1 px-3 py-1 rounded text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                                      epVideoSource === 'upload'
                                        ? 'bg-red-600 text-white'
                                        : 'bg-[#444] text-gray-400 hover:bg-[#555]'
                                    }`}
                                  >
                                    <i className="ri-upload-2-line text-xs"></i> Upload
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleEpisodeVideoSource(seasonIdx, epIdx, 'cinesrc')}
                                    className={`flex items-center gap-1 px-3 py-1 rounded text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                                      epVideoSource === 'cinesrc'
                                        ? 'bg-red-600 text-white'
                                        : 'bg-[#444] text-gray-400 hover:bg-[#555]'
                                    }`}
                                  >
                                    <i className="ri-movie-2-line text-xs"></i> CineSrc
                                  </button>
                                </div>

                                {epVideoSource === 'link' && (
                                  <input
                                    type="text"
                                    value={episode.videoUrl}
                                    onChange={(e) =>
                                      handleEpisodeChange(seasonIdx, epIdx, 'videoUrl', e.target.value)
                                    }
                                    placeholder="Video URL"
                                    className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded text-white text-sm"
                                  />
                                )}

                                {epVideoSource === 'upload' && (
                                  <input
                                    type="file"
                                    accept="video/*"
                                    onChange={(e) =>
                                      handleEpisodeVideoFile(seasonIdx, epIdx, e.target.files?.[0] || null)
                                    }
                                    className="w-full px-3 py-1.5 bg-[#333] border border-gray-700 rounded text-white text-xs"
                                  />
                                )}

                                {epVideoSource === 'cinesrc' && (
                                  <p className="text-gray-500 text-xs">
                                    <i className="ri-information-line mr-1"></i>
                                    Will use TMDB ID {formData.tmdbId || '...'} with S{season.seasonNumber} E{episode.episodeNumber}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => addEpisode(seasonIdx)}
                        className="mt-3 flex items-center gap-2 text-red-500 hover:text-red-400 cursor-pointer text-sm"
                      >
                        <i className="ri-add-line"></i> Add Episode
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-red-600 text-white py-2.5 rounded-md font-semibold hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap text-sm disabled:opacity-50"
            >
              {saving ? 'Saving...' : editContent ? 'Update TV Show' : 'Add TV Show'}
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

export default AddTVShowModal;
