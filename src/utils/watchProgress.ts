
interface WatchProgress {
  contentId: string;
  currentTime: number;
  duration: number;
  completed: boolean;
  lastWatched: number;
  title: string;
  type: 'movie' | 'tvshow';
  coverUrl?: string;
  // TV show specific
  seasonNumber?: number;
  episodeId?: string;
  episodeNumber?: number;
  episodeTitle?: string;
}

const STORAGE_KEY = 'watch_progress';
const EPISODE_STORAGE_KEY = 'episode_progress';

export const saveWatchProgress = (
  contentId: string,
  currentTime: number,
  duration: number,
  title: string,
  type: 'movie' | 'tvshow',
  coverUrl?: string,
  episodeInfo?: { seasonNumber: number; episodeId: string; episodeNumber: number; episodeTitle: string }
): void => {
  const progress = getAllWatchProgress();
  const completed = duration > 0 && (currentTime / duration) > 0.9;

  progress[contentId] = {
    contentId,
    currentTime,
    duration,
    completed,
    lastWatched: Date.now(),
    title,
    type,
    coverUrl,
    ...(episodeInfo ?? {}),
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));

  // Also save per-episode progress for TV shows
  if (episodeInfo) {
    saveEpisodeProgress(contentId, episodeInfo.episodeId, currentTime, duration);
  }
};

// ── Per-episode progress ──────────────────────────────────────────────────────

interface EpisodeProgress {
  currentTime: number;
  duration: number;
  completed: boolean;
  lastWatched: number;
}

const getAllEpisodeProgress = (): Record<string, Record<string, EpisodeProgress>> => {
  const data = localStorage.getItem(EPISODE_STORAGE_KEY);
  return data ? JSON.parse(data) : {};
};

export const saveEpisodeProgress = (
  contentId: string,
  episodeId: string,
  currentTime: number,
  duration: number
): void => {
  const all = getAllEpisodeProgress();
  if (!all[contentId]) all[contentId] = {};
  all[contentId][episodeId] = {
    currentTime,
    duration,
    completed: duration > 0 && currentTime / duration > 0.9,
    lastWatched: Date.now(),
  };
  localStorage.setItem(EPISODE_STORAGE_KEY, JSON.stringify(all));
};

export const getEpisodeProgress = (
  contentId: string,
  episodeId: string
): EpisodeProgress | null => {
  const all = getAllEpisodeProgress();
  return all[contentId]?.[episodeId] ?? null;
};

// ── Existing helpers ──────────────────────────────────────────────────────────

export const getWatchProgress = (contentId: string): WatchProgress | null => {
  const progress = getAllWatchProgress();
  return progress[contentId] || null;
};

export const getAllWatchProgress = (): Record<string, WatchProgress> => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : {};
};

export const getContinueWatching = (): WatchProgress[] => {
  const progress = getAllWatchProgress();
  return Object.values(progress)
    .filter(item => !item.completed && item.currentTime > 0)
    .sort((a, b) => b.lastWatched - a.lastWatched);
};

export const removeWatchProgress = (contentId: string): void => {
  const progress = getAllWatchProgress();
  delete progress[contentId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
};

export const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};
