const LIKED_KEY = 'user_liked_content';
const WATCHLIST_KEY = 'user_watchlist';

// Liked content functions
export const addToLiked = (contentId: string): void => {
  try {
    const liked = getLikedContent();
    if (!liked.includes(contentId)) {
      liked.push(contentId);
      localStorage.setItem(LIKED_KEY, JSON.stringify(liked));
    }
  } catch (error) {
    console.error('Failed to add to liked:', error);
  }
};

export const removeFromLiked = (contentId: string): void => {
  try {
    const liked = getLikedContent();
    const filtered = liked.filter(id => id !== contentId);
    localStorage.setItem(LIKED_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to remove from liked:', error);
  }
};

export const isLiked = (contentId: string): boolean => {
  try {
    const liked = getLikedContent();
    return liked.includes(contentId);
  } catch (error) {
    console.error('Failed to check liked status:', error);
    return false;
  }
};

export const getLikedContent = (): string[] => {
  try {
    const stored = localStorage.getItem(LIKED_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to get liked content:', error);
    return [];
  }
};

export const toggleLiked = (contentId: string): boolean => {
  const liked = isLiked(contentId);
  if (liked) {
    removeFromLiked(contentId);
    return false;
  } else {
    addToLiked(contentId);
    return true;
  }
};

// Watchlist functions
export const addToWatchlist = (contentId: string): void => {
  try {
    const watchlist = getWatchlist();
    if (!watchlist.includes(contentId)) {
      watchlist.push(contentId);
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    }
  } catch (error) {
    console.error('Failed to add to watchlist:', error);
  }
};

export const removeFromWatchlist = (contentId: string): void => {
  try {
    const watchlist = getWatchlist();
    const filtered = watchlist.filter(id => id !== contentId);
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to remove from watchlist:', error);
  }
};

export const isInWatchlist = (contentId: string): boolean => {
  try {
    const watchlist = getWatchlist();
    return watchlist.includes(contentId);
  } catch (error) {
    console.error('Failed to check watchlist status:', error);
    return false;
  }
};

export const getWatchlist = (): string[] => {
  try {
    const stored = localStorage.getItem(WATCHLIST_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to get watchlist:', error);
    return [];
  }
};

export const toggleWatchlist = (contentId: string): boolean => {
  const inList = isInWatchlist(contentId);
  if (inList) {
    removeFromWatchlist(contentId);
    return false;
  } else {
    addToWatchlist(contentId);
    return true;
  }
};
