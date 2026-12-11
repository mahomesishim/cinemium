import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getContentById } from '../../utils/storage';
import { Content, TVShow, Episode } from '../../types/content';
import { getVideoUrl, getImageUrl } from '../../utils/videoStorage';
import {
  saveWatchProgress,
  getWatchProgress,
  getEpisodeProgress,
  formatTime,
} from '../../utils/watchProgress';
import { toggleLiked, toggleWatchlist, isLiked, isInWatchlist } from '../../utils/userLists';
import {
  startWatchSession,
  updateWatchSession,
  endWatchSession,
  clearWatchSession,
  addUranium,
  getUraniumBalance,
} from '../../utils/uraniumStorage';
import { getCurrentAccount } from '../../utils/accountStorage';
import ShareClipModal from './components/ShareClipModal';
import RecommendModal from './components/RecommendModal';
import VideoEmbedPlayer from '../../components/feature/VideoEmbedPlayer';

interface SubtitleCue {
  startTime: number;
  endTime: number;
  text: string;
}

// ── Episode Panel ─────────────────────────────────────────────────────────────
interface EpisodePanelProps {
  show: TVShow;
  selectedSeason: number;
  selectedEpisode: Episode | null;
  accentColor: string;
  onSelectEpisode: (ep: Episode) => void;
  onClose: () => void;
  resolvedEpisodeCovers: Record<string, string>;
}

const EpisodePanel = ({
  show,
  selectedSeason,
  selectedEpisode,
  accentColor,
  onSelectEpisode,
  onClose,
  resolvedEpisodeCovers,
}: EpisodePanelProps) => {
  const [activeSeason, setActiveSeason] = useState(selectedSeason);

  const episodes =
    show.seasons?.find((s) => s.seasonNumber === activeSeason)?.episodes ?? [];

  return (
    <div className="absolute top-0 right-0 bottom-0 w-96 z-30 bg-[#0d0d0d]/98 border-l border-white/10 flex flex-col shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 flex-shrink-0">
        <div>
          <h3 className="text-white font-bold text-base">{show.title}</h3>
          <p className="text-white/40 text-xs mt-0.5">Episodes</p>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white cursor-pointer transition-colors"
        >
          <i className="ri-close-line text-lg" />
        </button>
      </div>

      {/* Season tabs */}
      <div className="flex gap-1.5 px-5 py-3 border-b border-white/10 overflow-x-auto flex-shrink-0"
        style={{ scrollbarWidth: 'none' }}>
        {show.seasons?.map((s) => (
          <button
            key={s.seasonNumber}
            onClick={() => setActiveSeason(s.seasonNumber)}
            className="px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-all"
            style={
              activeSeason === s.seasonNumber
                ? { backgroundColor: accentColor, color: '#fff' }
                : { backgroundColor: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
            }
          >
            Season {s.seasonNumber}
          </button>
        ))}
      </div>

      {/* Season summary */}
      {show.seasons?.find((s) => s.seasonNumber === activeSeason)?.summary && (
        <div className="px-5 py-3 border-b border-white/10 flex-shrink-0">
          <p className="text-white/40 text-xs leading-relaxed line-clamp-2">
            {show.seasons.find((s) => s.seasonNumber === activeSeason)?.summary}
          </p>
        </div>
      )}

      {/* Episode list */}
      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}>
        {episodes.map((ep) => {
          const isActive = selectedEpisode?.id === ep.id;
          const epProgress = getEpisodeProgress(show.id, ep.id);
          const progressPct =
            epProgress && epProgress.duration > 0
              ? Math.min(100, (epProgress.currentTime / epProgress.duration) * 100)
              : 0;
          const coverSrc = resolvedEpisodeCovers[ep.id] || ep.coverUrl || '';

          return (
            <button
              key={ep.id}
              onClick={() => onSelectEpisode(ep)}
              className={`w-full flex gap-3 px-4 py-3.5 text-left cursor-pointer transition-colors border-b border-white/5 group/ep ${
                isActive ? 'bg-white/10' : 'hover:bg-white/5'
              }`}
            >
              {/* Thumbnail */}
              <div className="relative flex-shrink-0 w-28 h-16 rounded-md overflow-hidden bg-white/5">
                {coverSrc ? (
                  <img
                    src={coverSrc}
                    alt={ep.title}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <i className="ri-film-line text-white/20 text-2xl" />
                  </div>
                )}
                {/* Play overlay */}
                <div className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover/ep:opacity-100'}`}>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: isActive ? accentColor : 'rgba(255,255,255,0.9)' }}
                  >
                    <i className={`ri-play-fill text-sm ${isActive ? 'text-white' : 'text-black'} ml-0.5`} />
                  </div>
                </div>
                {/* Progress bar on thumbnail */}
                {progressPct > 0 && !epProgress?.completed && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/60">
                    <div
                      className="h-full"
                      style={{ width: `${progressPct}%`, backgroundColor: accentColor }}
                    />
                  </div>
                )}
                {epProgress?.completed && (
                  <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/70 flex items-center justify-center">
                    <i className="ri-check-line text-xs" style={{ color: accentColor }} />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="text-xs font-bold"
                    style={{ color: isActive ? accentColor : 'rgba(255,255,255,0.35)' }}
                  >
                    E{ep.episodeNumber}
                  </span>
                  {isActive && (
                    <span
                      className="text-xs px-1.5 py-0.5 rounded font-semibold"
                      style={{ backgroundColor: `${accentColor}22`, color: accentColor }}
                    >
                      Now Playing
                    </span>
                  )}
                </div>
                <p className="text-white text-xs font-semibold leading-snug truncate">{ep.title}</p>
                {ep.summary && (
                  <p className="text-white/35 text-xs mt-1 leading-relaxed line-clamp-2">{ep.summary}</p>
                )}
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-white/30 text-xs">{ep.duration}</span>
                  {progressPct > 0 && !epProgress?.completed && (
                    <span className="text-white/30 text-xs">
                      · {formatTime(epProgress!.currentTime)} watched
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ── Main Player ───────────────────────────────────────────────────────────────
const PlayerPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [content, setContent] = useState<Content | null>(null);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string>('');
  const [resolvedPoster, setResolvedPoster] = useState<string>('');
  const [videoError, setVideoError] = useState(false);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [savedProgress, setSavedProgress] = useState<number>(0);
  const [isLikedContent, setIsLikedContent] = useState(false);
  const [isInWatchlistContent, setIsInWatchlistContent] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showShareClipModal, setShowShareClipModal] = useState(false);
  const [showRecommendModal, setShowRecommendModal] = useState(false);
  const [showEpisodePanel, setShowEpisodePanel] = useState(false);
  const [resolvedEpisodeCovers, setResolvedEpisodeCovers] = useState<Record<string, string>>({});

  // Uranium
  const [uraniumEarned, setUraniumEarned] = useState(0);
  const [showUraniumToast, setShowUraniumToast] = useState(false);
  const [uraniumBalance, setUraniumBalance] = useState(0);

  // CineSrc
  const [isCineSrc, setIsCineSrc] = useState(false);
  const [cineSrcUrl, setCineSrcUrl] = useState('');
  const [isDemoEmbed, setIsDemoEmbed] = useState(false);

  // Subtitles
  const [subtitles, setSubtitles] = useState<SubtitleCue[]>([]);
  const [currentSubtitle, setCurrentSubtitle] = useState('');
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveProgressTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasLoadedProgressRef = useRef(false);
  const uraniumIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const accountIdRef = useRef<string>('');

  // ── Load episode covers ────────────────────────────────────────────────────
  useEffect(() => {
    if (!content || content.type !== 'tvshow') return;
    const tv = content as TVShow;
    const resolve = async () => {
      const covers: Record<string, string> = {};
      for (const season of tv.seasons ?? []) {
        for (const ep of season.episodes ?? []) {
          if (ep.coverUrl) {
            try {
              const resolved = await getImageUrl(ep.coverUrl);
              if (resolved) covers[ep.id] = resolved;
            } catch { /* ignore */ }
          }
        }
      }
      setResolvedEpisodeCovers(covers);
    };
    resolve();
  }, [content]);

  // ── Load content ───────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        if (!id) { navigate('/404'); return; }

        const data = await getContentById(id);
        if (!data) { navigate('/404'); return; }

        setContent(data);

        let rawVideoUrl = '';
        let isCine = false;

        if (data.type === 'movie') {
          const movie = data as import('../../types/content').Movie;
          rawVideoUrl = movie.videoUrl ?? '';
          // Playback is only enabled for media supplied by the owner (upload or
          // authorized URL). Legacy external-source records are not embedded.
          isCine = false;
        } else {
          const tv = data as TVShow;
          const firstSeason = tv.seasons?.[0];
          const firstEp = firstSeason?.episodes?.[0] ?? null;
          setSelectedSeason(firstSeason?.seasonNumber ?? 1);
          setSelectedEpisode(firstEp);
          rawVideoUrl = firstEp?.videoUrl ?? '';
          isCine = false;
        }

        // New imports explicitly select the demo source. Older TMDB imports
        // are upgraded here too, so clicking a saved title opens the current
        // configurable player instead of a missing legacy source.
        const isDemo = data.type === 'movie'
          ? ((data as import('../../types/content').Movie).videoSource === 'embed' || (data as import('../../types/content').Movie).videoSource === 'cinesrc' || !rawVideoUrl)
          : ((data as TVShow).seasons?.[0]?.episodes?.[0]?.videoSource === 'embed' || (data as TVShow).seasons?.[0]?.episodes?.[0]?.videoSource === 'cinesrc' || !rawVideoUrl);
        setIsDemoEmbed(isDemo);

        if (isDemo) {
          setResolvedVideoUrl('');
        } else if (isCine) {
          setIsCineSrc(true);
          setCineSrcUrl(rawVideoUrl);
          setResolvedVideoUrl('');
        } else {
          setIsCineSrc(false);
          if (rawVideoUrl) {
            if (rawVideoUrl.startsWith('idb://')) {
              // Stored in IndexedDB — resolve to blob URL
              const resolvedVid = await getVideoUrl(rawVideoUrl);
              if (resolvedVid) {
                setResolvedVideoUrl(resolvedVid);
              } else {
                setVideoError(true);
              }
            } else {
              // Plain http/https/blob URL — use directly, no IndexedDB lookup needed
              setResolvedVideoUrl(rawVideoUrl);
            }
          } else {
            setResolvedVideoUrl('');
          }
        }

        const posterKey = data.coverUrl ?? '';
        if (posterKey) {
          const resolvedImg = await getImageUrl(posterKey);
          setResolvedPoster(resolvedImg ?? posterKey);
        }

        const account = getCurrentAccount();
        if (account) {
          accountIdRef.current = account.id;
          setIsLikedContent(isLiked(data.id));
          setIsInWatchlistContent(isInWatchlist(data.id));

          const bal = getUraniumBalance(account.id);
          setUraniumBalance(bal.balance);

          const progress = getWatchProgress(data.id);
          if (progress && progress.currentTime > 30) {
            setSavedProgress(progress.currentTime);
            setShowResumePrompt(true);
          }
        }
      } catch (err) {
        console.error('Failed to load content:', err);
        setVideoError(true);
      } finally {
        setIsLoading(false);
      }
    };

    load();

    return () => {
      clearTimeout(controlsTimeoutRef.current);
      clearTimeout(saveProgressTimeoutRef.current);
      clearInterval(uraniumIntervalRef.current);
      clearWatchSession();
    };
  }, [id, navigate]);

  // ── Episode change ─────────────────────────────────────────────────────────
  const changeEpisode = useCallback(async (episode: Episode) => {
    setSelectedEpisode(episode);
    setVideoError(false);
    setIsPlaying(false);
    hasLoadedProgressRef.current = false;
    setCurrentTime(0);
    setDuration(0);

    const rawUrl = episode.videoUrl ?? '';
    const useDemo = episode.videoSource === 'embed' || (episode.videoSource === 'cinesrc' && Boolean(episode.tmdbId || content?.tmdbId));
    setIsDemoEmbed(useDemo);
    if (useDemo) {
      setResolvedVideoUrl('');
      setIsCineSrc(false);
    } else {
      setIsCineSrc(false);
      if (rawUrl.startsWith('idb://')) {
        const resolved = await getVideoUrl(rawUrl);
        setResolvedVideoUrl(resolved ?? '');
      } else {
        // Plain URL — use directly
        setResolvedVideoUrl(rawUrl);
      }
    }

    // Check saved progress for this episode
    if (content) {
      const epProg = getEpisodeProgress(content.id, episode.id);
      if (epProg && epProg.currentTime > 30 && !epProg.completed) {
        setSavedProgress(epProg.currentTime);
        setShowResumePrompt(true);
      }
    }
  }, [content]);

  // ── Video events ───────────────────────────────────────────────────────────
  const handlePlay = () => setIsPlaying(true);
  const handlePause = () => setIsPlaying(false);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const t = videoRef.current.currentTime;
    setCurrentTime(t);

    if (subtitlesEnabled && subtitles.length > 0) {
      const cue = subtitles.find((c) => t >= c.startTime && t <= c.endTime);
      setCurrentSubtitle(cue?.text ?? '');
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      hasLoadedProgressRef.current = true;
    }
  };

  const handleVideoError = () => {
    console.error('Video playback error');
    setVideoError(true);
  };

  // ── Controls ───────────────────────────────────────────────────────────────
  const togglePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play().catch(handleVideoError);
  };

  const seek = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + seconds));
  };

  const changeVolume = (value: number) => {
    const vol = Math.min(1, Math.max(0, value));
    setVolume(vol);
    if (videoRef.current) videoRef.current.volume = vol;
    setIsMuted(vol === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    videoRef.current.muted = newMuted;
    if (!newMuted && volume === 0) changeVolume(0.5);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      videoRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const resetControlsTimeout = () => {
    setShowControls(true);
    clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  // ── Save progress (debounced) ──────────────────────────────────────────────
  useEffect(() => {
    if (!hasLoadedProgressRef.current || !content) return;
    clearTimeout(saveProgressTimeoutRef.current);
    saveProgressTimeoutRef.current = setTimeout(() => {
      const episodeInfo =
        content.type === 'tvshow' && selectedEpisode
          ? {
              seasonNumber: selectedSeason,
              episodeId: selectedEpisode.id,
              episodeNumber: selectedEpisode.episodeNumber,
              episodeTitle: selectedEpisode.title,
            }
          : undefined;

      saveWatchProgress(
        content.id,
        currentTime,
        duration,
        content.title,
        content.type === 'movie' ? 'movie' : 'tvshow',
        resolvedPoster,
        episodeInfo
      );
    }, 2000);
  }, [currentTime, content, duration, resolvedPoster, selectedEpisode, selectedSeason]);

  // ── Uranium earning ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isPlaying || !content || !accountIdRef.current) return;

    startWatchSession(accountIdRef.current, content.id, content.title);

    uraniumIntervalRef.current = setInterval(() => {
      if (!videoRef.current) return;
      const earned = updateWatchSession(videoRef.current.currentTime);
      if (earned > 0) {
        addUranium(accountIdRef.current, earned, 'earn', `Watched ${content.title}`, {
          contentId: content.id,
          contentTitle: content.title,
        });
        setUraniumEarned((prev) => prev + earned);
        setUraniumBalance((prev) => prev + earned);
        setShowUraniumToast(true);
        setTimeout(() => setShowUraniumToast(false), 2500);
      }
    }, 10000);

    return () => {
      clearInterval(uraniumIntervalRef.current);
      endWatchSession(content.title);
    };
  }, [isPlaying, content]);

  // ── Resume prompt ──────────────────────────────────────────────────────────
  const handleResume = (shouldResume: boolean) => {
    if (shouldResume && videoRef.current) {
      videoRef.current.currentTime = savedProgress;
    }
    setShowResumePrompt(false);
    videoRef.current?.play().catch(() => {});
  };

  // ── Like / Watchlist ───────────────────────────────────────────────────────
  const handleToggleLike = () => {
    if (!content || !accountIdRef.current) return;
    toggleLiked(content.id);
    setIsLikedContent((prev) => !prev);
  };

  const handleToggleWatchlist = () => {
    if (!content || !accountIdRef.current) return;
    toggleWatchlist(content.id);
    setIsInWatchlistContent((prev) => !prev);
  };

  // ── Accent color ───────────────────────────────────────────────────────────
  const accentColor = (() => {
    const account = getCurrentAccount();
    return account?.accentColor ?? '#E50914';
  })();

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // ── Loading / Error ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin" />
          <p className="text-white/60 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (videoError) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-6 text-center px-8">
          <div className="w-16 h-16 flex items-center justify-center rounded-full bg-white/10">
            <i className="ri-error-warning-line text-3xl text-white/60" />
          </div>
          <div>
            <h2 className="text-white text-xl font-semibold mb-2">Unable to load video</h2>
            <p className="text-white/50 text-sm">
              The video file could not be found or is not supported.<br />
              Please re-upload the content in Manage Content.
            </p>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2.5 rounded-lg text-sm font-medium text-white whitespace-nowrap cursor-pointer"
            style={{ backgroundColor: accentColor }}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!isDemoEmbed && !isCineSrc && !resolvedVideoUrl) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-6 text-center px-8">
          <div className="w-16 h-16 flex items-center justify-center rounded-full bg-white/10">
            <i className="ri-video-off-line text-3xl text-white/60" />
          </div>
          <div>
            <h2 className="text-white text-xl font-semibold mb-2">No video available</h2>
            <p className="text-white/50 text-sm">
              No video has been added to this content yet.<br />
              Please add a video in Manage Content.
            </p>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2.5 rounded-lg text-sm font-medium text-white whitespace-nowrap cursor-pointer"
            style={{ backgroundColor: accentColor }}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-black flex flex-col"
      onMouseMove={resetControlsTimeout}
      onClick={resetControlsTimeout}
    >
      {/* ── Top bar ── */}
      <div
        className={`absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
          >
            <i className="ri-arrow-left-line text-lg" />
          </button>
          <div>
            <h1 className="text-white font-semibold text-base leading-tight">{content?.title}</h1>
            {selectedEpisode && (
              <p className="text-white/50 text-xs mt-0.5">
                S{selectedSeason} E{selectedEpisode.episodeNumber} · {selectedEpisode.title}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Uranium balance */}
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
            style={{ backgroundColor: `${accentColor}22`, color: accentColor, border: `1px solid ${accentColor}44` }}
          >
            <i className="ri-flashlight-fill text-sm" />
            <span>{uraniumBalance.toLocaleString()} U</span>
          </div>

          <button
            onClick={() => setShowRecommendModal(true)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
            title="Recommend"
          >
            <i className="ri-star-line text-lg" />
          </button>

          <button
            onClick={handleToggleLike}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer transition-colors"
            style={{ color: isLikedContent ? accentColor : 'white' }}
            title="Like"
          >
            <i className={`${isLikedContent ? 'ri-heart-fill' : 'ri-heart-line'} text-lg`} />
          </button>

          <button
            onClick={handleToggleWatchlist}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
            title="Watchlist"
          >
            <i className={`${isInWatchlistContent ? 'ri-bookmark-fill' : 'ri-bookmark-line'} text-lg`} />
          </button>

          {content?.type === 'tvshow' && (
            <button
              onClick={() => setShowEpisodePanel((p) => !p)}
              className={`w-9 h-9 flex items-center justify-center rounded-full cursor-pointer transition-all ${showEpisodePanel ? 'text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
              style={showEpisodePanel ? { backgroundColor: accentColor } : {}}
              title="Episodes"
            >
              <i className="ri-list-unordered text-lg" />
            </button>
          )}
        </div>
      </div>

      {/* ── Video / CineSrc ── */}
      {isDemoEmbed && content ? (
        <VideoEmbedPlayer
          mediaType={content.type === 'movie' ? 'movie' : 'tv'}
          tmdbId={selectedEpisode?.tmdbId || content.tmdbId || ''}
          spec={content.type === 'tvshow' ? { season: selectedSeason, episode: selectedEpisode?.episodeNumber } : undefined}
        />
      ) : isCineSrc ? (
        <iframe
          src={cineSrcUrl}
          className="w-full h-full border-0"
          allowFullScreen
          allow="autoplay; fullscreen"
          title={content?.title}
        />
      ) : (
        <video
          ref={videoRef}
          src={resolvedVideoUrl}
          poster={resolvedPoster}
          className="w-full h-full object-contain"
          onPlay={handlePlay}
          onPause={handlePause}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onError={handleVideoError}
          onClick={togglePlayPause}
        />
      )}

      {/* ── Subtitle ── */}
      {subtitlesEnabled && currentSubtitle && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 bg-black/70 rounded text-white text-sm text-center max-w-xl">
          {currentSubtitle}
        </div>
      )}

      {/* ── Bottom controls ── */}
      {!isDemoEmbed && !isCineSrc && (
        <div
          className={`absolute bottom-0 left-0 right-0 z-20 px-6 pb-6 pt-16 bg-gradient-to-t from-black/90 to-transparent transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}
        >
          {/* Progress bar */}
          <div
            className="relative w-full h-1 bg-white/20 rounded-full mb-4 cursor-pointer group"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              if (videoRef.current) videoRef.current.currentTime = ratio * duration;
            }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${progressPercent}%`, backgroundColor: accentColor }}
            />
            <div
              className="absolute top-1/2 w-3 h-3 rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ left: `${progressPercent}%`, transform: 'translate(-50%, -50%)' }}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => seek(-10)} className="w-9 h-9 flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors">
                <i className="ri-replay-10-line text-xl" />
              </button>
              <button onClick={togglePlayPause} className="w-11 h-11 flex items-center justify-center rounded-full bg-white text-black cursor-pointer hover:scale-105 transition-transform">
                <i className={`${isPlaying ? 'ri-pause-fill' : 'ri-play-fill'} text-xl`} />
              </button>
              <button onClick={() => seek(10)} className="w-9 h-9 flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors">
                <i className="ri-forward-10-line text-xl" />
              </button>
              <div className="flex items-center gap-2">
                <button onClick={toggleMute} className="w-8 h-8 flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors">
                  <i className={`${isMuted || volume === 0 ? 'ri-volume-mute-line' : volume < 0.5 ? 'ri-volume-down-line' : 'ri-volume-up-line'} text-lg`} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => changeVolume(parseFloat(e.target.value))}
                  className="w-20 h-1 accent-white cursor-pointer"
                />
              </div>
              <span className="text-white/60 text-xs tabular-nums">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowShareClipModal(true)}
                className="w-9 h-9 flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors"
                title="Share Clip"
              >
                <i className="ri-scissors-line text-lg" />
              </button>
              <button
                onClick={() => setSubtitlesEnabled((p) => !p)}
                className={`w-9 h-9 flex items-center justify-center cursor-pointer transition-colors ${subtitlesEnabled ? 'text-white' : 'text-white/40'}`}
                title="Subtitles"
              >
                <i className="ri-closed-captioning-line text-lg" />
              </button>
              <button onClick={toggleFullscreen} className="w-9 h-9 flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors">
                <i className="ri-fullscreen-line text-lg" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Episode side panel ── */}
      {showEpisodePanel && content?.type === 'tvshow' && (
        <EpisodePanel
          show={content as TVShow}
          selectedSeason={selectedSeason}
          selectedEpisode={selectedEpisode}
          accentColor={accentColor}
          resolvedEpisodeCovers={resolvedEpisodeCovers}
          onSelectEpisode={(ep) => {
            const tv = content as TVShow;
            const season = tv.seasons?.find((s) =>
              s.episodes.some((e) => e.id === ep.id)
            );
            if (season) setSelectedSeason(season.seasonNumber);
            changeEpisode(ep);
            setShowEpisodePanel(false);
          }}
          onClose={() => setShowEpisodePanel(false)}
        />
      )}

      {/* ── Resume prompt ── */}
      {showResumePrompt && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60">
          <div className="bg-zinc-900 border border-white/10 rounded-xl p-6 w-80 text-center">
            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 mx-auto mb-4">
              <i className="ri-play-circle-line text-2xl text-white" />
            </div>
            <h3 className="text-white font-semibold mb-1">Continue watching?</h3>
            <p className="text-white/50 text-sm mb-5">Resume from {formatTime(savedProgress)}</p>
            <div className="flex gap-3">
              <button
                onClick={() => handleResume(false)}
                className="flex-1 py-2 rounded-lg bg-white/10 text-white text-sm font-medium hover:bg-white/20 cursor-pointer transition-colors whitespace-nowrap"
              >
                Start Over
              </button>
              <button
                onClick={() => handleResume(true)}
                className="flex-1 py-2 rounded-lg text-white text-sm font-medium cursor-pointer transition-colors whitespace-nowrap"
                style={{ backgroundColor: accentColor }}
              >
                Resume
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Uranium toast ── */}
      {showUraniumToast && (
        <div
          className="absolute top-20 right-6 z-50 flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold animate-bounce"
          style={{ backgroundColor: `${accentColor}22`, color: accentColor, border: `1px solid ${accentColor}55` }}
        >
          <i className="ri-flashlight-fill" />
          +{uraniumEarned} Uranium earned
        </div>
      )}

      {/* ── Modals ── */}
      {showShareClipModal && (
        <ShareClipModal
          content={content!}
          currentTime={currentTime}
          duration={duration}
          selectedEpisode={selectedEpisode}
          selectedSeason={selectedSeason}
          onClose={() => setShowShareClipModal(false)}
        />
      )}
      {showRecommendModal && (
        <RecommendModal
          content={content!}
          onClose={() => setShowRecommendModal(false)}
        />
      )}
    </div>
  );
};

export default PlayerPage;
