import { EmbedSpec, getEmbedPlayerUrl } from '../../config/embedPlayer';

export interface VideoEmbedPlayerProps {
  mediaType: 'movie' | 'tv';
  tmdbId: string;
  spec?: EmbedSpec;
}

/** Renders the configurable demo player for a TMDB title. */
export default function VideoEmbedPlayer({ mediaType, tmdbId, spec }: VideoEmbedPlayerProps) {
  const src = getEmbedPlayerUrl(mediaType, tmdbId, spec);

  if (!src) {
    return (
      <iframe
        title="Cinemium empty demo player"
        className="h-full w-full border-0 bg-[#111]"
        width="100%"
        height="100%"
        frameBorder="0"
        sandbox="allow-scripts allow-same-origin allow-presentation"
        srcDoc={`<!doctype html><html><body style="margin:0;background:radial-gradient(circle at 50% 35%,#2b1015,#080808 62%);color:#fff;font-family:system-ui;display:grid;place-items:center;height:100vh"><div style="text-align:center"><div style="width:74px;height:74px;margin:auto;border-radius:50%;background:#e50914;display:grid;place-items:center;font-size:30px;padding-left:4px;box-shadow:0 0 45px #e5091480">▶</div><p style="margin:22px 0 4px;font-weight:700;font-size:17px">Cinemium Demo Player</p><p style="margin:0;color:#aaa;font-size:13px">${mediaType === 'tv' ? `TV · S${spec?.season ?? 1} E${spec?.episode ?? 1}` : 'Movie'} · TMDB ${tmdbId || 'not set'}</p></div></body></html>`}
      />
    );
  }

  return (
    <iframe
      title="Cinemium demo player"
      src={src}
      className="h-full w-full border-0"
      width="100%"
      height="100%"
      frameBorder="0"
      allowFullScreen
      allow="autoplay; fullscreen; picture-in-picture"
      sandbox="allow-scripts allow-same-origin allow-presentation"
    />
  );
}
