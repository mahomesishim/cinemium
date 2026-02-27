import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Content } from '../../../types/content';
import { getImageUrl } from '../../../utils/videoStorage';
import { toggleLiked, toggleWatchlist, isLiked, isInWatchlist } from '../../../utils/userLists';
import { getBillboardItems, BillboardItem } from '../../../utils/billboardStorage';

interface BillboardProps {
  content: Content[];
}

interface ResolvedSlide {
  content: Content;
  backdropUrl: string;
  useLogo: boolean;
}

const Billboard = ({ content }: BillboardProps) => {
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slides, setSlides] = useState<ResolvedSlide[]>([]);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [likedStatus, setLikedStatus] = useState<Record<string, boolean>>({});
  const [watchlistStatus, setWatchlistStatus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const savedItems = getBillboardItems().sort((a, b) => a.order - b.order);
    const builtSlides: ResolvedSlide[] = [];

    if (savedItems.length > 0) {
      savedItems.forEach((bi: BillboardItem) => {
        const c = content.find((item) => item.id === bi.contentId);
        if (!c) return;

        const hasBackdrops = c.backdropUrls && c.backdropUrls.length > 0;
        const selectedIdx = bi.selectedBackdropIndex ?? 0;
        const useLogo = !!(bi.useLogo && c.logoUrl);

        if (hasBackdrops) {
          const clampedIdx = Math.min(selectedIdx, c.backdropUrls.length - 1);
          builtSlides.push({
            content: c,
            backdropUrl: c.backdropUrls[clampedIdx],
            useLogo,
          });
        } else if (c.coverUrl) {
          builtSlides.push({
            content: c,
            backdropUrl: c.coverUrl,
            useLogo,
          });
        }
      });
    }

    if (builtSlides.length === 0) {
      content
        .filter((c) => c.backdropUrls && c.backdropUrls.length > 0)
        .forEach((c) => {
          builtSlides.push({
            content: c,
            backdropUrl: c.backdropUrls[0],
            useLogo: false,
          });
        });
    }

    setSlides(builtSlides);
    setCurrentSlide(0);
  }, [content]);

  useEffect(() => {
    const liked: Record<string, boolean> = {};
    const watchlist: Record<string, boolean> = {};
    slides.forEach((s) => {
      liked[s.content.id] = isLiked(s.content.id);
      watchlist[s.content.id] = isInWatchlist(s.content.id);
    });
    setLikedStatus(liked);
    setWatchlistStatus(watchlist);
  }, [slides]);

  useEffect(() => {
    const resolveUrls = async () => {
      const urls: Record<string, string> = {};
      for (const slide of slides) {
        if (!urls[slide.backdropUrl]) {
          try {
            const resolved = await getImageUrl(slide.backdropUrl);
            if (resolved) urls[slide.backdropUrl] = resolved;
          } catch {
            urls[slide.backdropUrl] = slide.backdropUrl;
          }
        }
        if (slide.useLogo && slide.content.logoUrl && !urls[slide.content.logoUrl]) {
          try {
            const resolved = await getImageUrl(slide.content.logoUrl);
            if (resolved) urls[slide.content.logoUrl] = resolved;
          } catch {
            urls[slide.content.logoUrl] = slide.content.logoUrl;
          }
        }
      }
      setResolvedUrls(urls);
    };
    if (slides.length > 0) resolveUrls();
  }, [slides]);

  const goToSlide = useCallback((index: number) => {
    setIsTransitioning(true);
    const t1 = setTimeout(() => {
      setCurrentSlide(index);
      const t2 = setTimeout(() => setIsTransitioning(false), 50);
      return () => clearTimeout(t2);
    }, 500);
    return () => clearTimeout(t1);
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = setInterval(() => {
      goToSlide((currentSlide + 1) % slides.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [slides.length, currentSlide, goToSlide]);

  if (slides.length === 0) {
    return (
      <div className="relative h-[90vh] w-full bg-gradient-to-b from-gray-900 to-[#141414] overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="mb-8">
              <i className="ri-film-line text-8xl text-red-600 animate-pulse"></i>
            </div>
            <h1 className="text-5xl font-extrabold text-white mb-4">
              Welcome to Cinemium
            </h1>
            <p className="text-lg text-gray-300">
              Upload content to see it featured here
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentSlideData = slides[currentSlide];
  const currentContent = currentSlideData?.content;
  const displayUrl =
    resolvedUrls[currentSlideData?.backdropUrl ?? ''] ||
    currentSlideData?.backdropUrl ||
    '';
  const logoDisplayUrl =
    currentSlideData?.useLogo && currentContent?.logoUrl
      ? resolvedUrls[currentContent.logoUrl] || currentContent.logoUrl
      : '';

  const handlePlay = () => {
    if (currentContent) navigate(`/player/${currentContent.id}`);
  };

  const handleToggleLike = () => {
    if (currentContent) {
      const newState = toggleLiked(currentContent.id);
      setLikedStatus((prev) => ({ ...prev, [currentContent.id]: newState }));
    }
  };

  const handleToggleWatchlist = () => {
    if (currentContent) {
      const newState = toggleWatchlist(currentContent.id);
      setWatchlistStatus((prev) => ({ ...prev, [currentContent.id]: newState }));
    }
  };

  return (
    <div className="relative h-[90vh] w-full overflow-hidden">
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          isTransitioning ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <img
          src={displayUrl}
          alt={currentContent?.title ?? ''}
          className="w-full h-full object-cover object-top"
        />
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/40 to-transparent"></div>
      <div className="absolute inset-0 bg-gradient-to-r from-[#141414]/80 via-[#141414]/30 to-transparent"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-transparent"></div>

      {currentContent && (
        <div className="relative z-10 h-full flex items-end pb-40 px-12">
          <div className="max-w-2xl w-full">
            {logoDisplayUrl ? (
              <div className="mb-4">
                <img
                  src={logoDisplayUrl}
                  alt={currentContent.title}
                  className="max-h-28 max-w-md object-contain drop-shadow-lg"
                />
              </div>
            ) : (
              <h1 className="text-6xl font-extrabold text-white mb-4 leading-tight drop-shadow-lg">
                {currentContent.title}
              </h1>
            )}
            <p className="text-base text-gray-200 mb-5 leading-relaxed line-clamp-3 drop-shadow-md">
              {currentContent.description}
            </p>
            <div className="flex items-center gap-4 mb-6">
              <span className="text-green-400 font-semibold">
                {currentContent.rating}% Match
              </span>
              <span className="text-gray-300 text-sm">{currentContent.year}</span>
              <span className="px-2 py-0.5 border border-gray-400/60 text-gray-300 text-xs rounded">
                {currentContent.maturityLevel}
              </span>
              {currentContent.type === 'movie' && (
                <span className="text-gray-300 text-sm">{currentContent.duration}</span>
              )}
              {currentContent.type === 'tvshow' && (
                <span className="text-gray-300 text-sm">
                  {currentContent.seasons.length} Season
                  {currentContent.seasons.length > 1 ? 's' : ''}
                </span>
              )}
              <span className="text-gray-300 text-sm">
                {currentContent.genres.join(' \u00B7 ')}
              </span>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handlePlay}
                className="flex items-center gap-2 bg-white text-black px-8 py-3 rounded-md font-semibold hover:bg-white/80 transition-all duration-200 whitespace-nowrap cursor-pointer group"
              >
                <i className="ri-play-fill text-2xl group-hover:scale-110 transition-transform"></i>
                Play
              </button>
              <button
                onClick={handleToggleLike}
                className="w-12 h-12 bg-white/20 backdrop-blur-sm border border-white/30 rounded-full flex items-center justify-center hover:bg-white/30 hover:border-white/50 transition-all duration-200 cursor-pointer"
              >
                <i
                  className={`${
                    likedStatus[currentContent.id]
                      ? 'ri-heart-fill text-red-500'
                      : 'ri-heart-line text-white'
                  } text-xl`}
                ></i>
              </button>
              <button
                onClick={handleToggleWatchlist}
                className="w-12 h-12 bg-white/20 backdrop-blur-sm border border-white/30 rounded-full flex items-center justify-center hover:bg-white/30 hover:border-white/50 transition-all duration-200 cursor-pointer"
              >
                <i
                  className={`${
                    watchlistStatus[currentContent.id]
                      ? 'ri-check-line text-white'
                      : 'ri-add-line text-white'
                  } text-xl`}
                ></i>
              </button>
              <button className="flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white px-8 py-3 rounded-md font-semibold hover:bg-white/30 transition-all duration-200 whitespace-nowrap cursor-pointer">
                <i className="ri-information-line text-2xl"></i>
                More Info
              </button>
            </div>
          </div>
        </div>
      )}

      {slides.length > 1 && (
        <div className="absolute bottom-28 right-12 z-20 flex items-center gap-3">
          {slides.map((slide, idx) => (
            <button
              key={idx}
              onClick={() => goToSlide(idx)}
              className={`relative rounded-full overflow-hidden cursor-pointer transition-all duration-500 ${
                idx === currentSlide
                  ? 'w-16 h-2 bg-white/30'
                  : 'w-8 h-2 bg-white/30 hover:bg-white/50'
              }`}
              title={slide.content.title}
            >
              {idx === currentSlide && (
                <div
                  className="absolute inset-y-0 left-0 bg-white rounded-full"
                  style={{
                    animation: 'billboard-progress 7s linear forwards',
                  }}
                ></div>
              )}
              {idx !== currentSlide && (
                <div className="absolute inset-0 bg-white/40 rounded-full"></div>
              )}
            </button>
          ))}
        </div>
      )}

      <style>{`
        @keyframes billboard-progress {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default Billboard;
