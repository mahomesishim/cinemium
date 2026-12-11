/**
 * Demo-player URL settings.
 * Leave `origin` blank for the built-in empty frame. Change it only to a
 * player host you control and are authorized to embed.
 */
export const EMBED_PLAYER = {
  // Paste the base URL of the player you control here, for example:
  // origin: 'https://player.your-domain.com',
  origin: '',
  moviePath: '/embed/movie/',
  tvPath: '/embed/tv/',
  playerOptions: {
    seek: '15',
    muted: 'true',
    color: '#e50914',
  },
} as const;

const PLAYER_ORIGIN_KEY = 'cinemium_embed_player_origin';

export function getEmbedPlayerOrigin() {
  if (typeof window === 'undefined') return EMBED_PLAYER.origin;
  return localStorage.getItem(PLAYER_ORIGIN_KEY) || EMBED_PLAYER.origin;
}

export function setEmbedPlayerOrigin(value: string) {
  const cleaned = value.trim().replace(/\/$/, '');
  if (!cleaned) {
    localStorage.removeItem(PLAYER_ORIGIN_KEY);
    return '';
  }
  const parsed = new URL(cleaned);
  if (parsed.protocol !== 'https:') throw new Error('Use a secure https:// player URL.');
  const origin = parsed.origin;
  localStorage.setItem(PLAYER_ORIGIN_KEY, origin);
  return origin;
}

export type EmbedSpec = { season?: number; episode?: number };

export function getEmbedPlayerUrl(
  mediaType: 'movie' | 'tv',
  tmdbId: string,
  spec?: EmbedSpec,
) {
  const base = getEmbedPlayerOrigin().replace(/\/$/, '');
  if (!base) return '';
  const path = mediaType === 'movie' ? EMBED_PLAYER.moviePath : EMBED_PLAYER.tvPath;
  const url = new URL(`${base}${path}${encodeURIComponent(tmdbId)}`);

  // These are ordinary URL parameters, so you can add/remove player options
  // in EMBED_PLAYER.playerOptions without touching the player component.
  Object.entries(EMBED_PLAYER.playerOptions).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  if (mediaType === 'tv') {
    url.searchParams.set('s', String(spec?.season ?? 1));
    url.searchParams.set('e', String(spec?.episode ?? 1));
  }
  return url.toString();
}
