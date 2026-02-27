import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Content } from '../../../types/content';
import { getImageUrl } from '../../../utils/videoStorage';
import { getWatchProgress } from '../../../utils/watchProgress';
import { toggleLiked, toggleWatchlist, isLiked, isInWatchlist } from '../../../utils/userLists';
import RecommendModal from '../../player/components/RecommendModal';

interface ContentRowProps {
  title: string;
  items: Content[];
}

const ContentRow = ({ title, items }: ContentRowProps) => {
  const navigate = useNavigate();
  const [resolvedCovers, setResolvedCovers] = useState<Record<string, string>>({});
  const [scrollPos, setScrollPos] = useState(0);
  const [watchProgress, setWatchProgress] = useState<Record<string, number>>({});
  const [likedItems, setLikedItems] = useState<Record<string, boolean>>({});
  const [watchlistItems, setWatchlistItems] = useState<Record<string, boolean>>({});
  const [recommendContent, setRecommendContent] = useState<Content | null>(null);

  useEffect(() => {
    const resolve = async () => {
      const covers: Record<string, string> = {};
      for (const item of items) {
        if (item.coverUrl) {
          try {
            const resolved = await getImageUrl(item.coverUrl);
            if (resolved) covers[item.id] = resolved;
          } catch (err) {
            console.error(`Failed to resolve cover for item ${item.id}:`, err);
          }
        }
      }
      setResolvedCovers(covers);
    };
    resolve();
  }, [items]);

  // Load watch progress for all items
  useEffect(() => {
    const progress: Record<string, number> = {};
    items.forEach(item => {
      const saved = getWatchProgress(item.id);
      if (saved && saved.duration > 0 && !saved.completed) {
        progress[item.id] = (saved.currentTime / saved.duration) * 100;
      }
    });
    setWatchProgress(progress);
  }, [items]);

  // Load liked and watchlist status
  useEffect(() => {
    const liked: Record<string, boolean> = {};
    const watchlist: Record<string, boolean> = {};
    items.forEach(item => {
      liked[item.id] = isLiked(item.id);
      watchlist[item.id] = isInWatchlist(item.id);
    });
    setLikedItems(liked);
    setWatchlistItems(watchlist);
  }, [items]);

  if (items.length === 0) return null;

  const handleScroll = (direction: 'left' | 'right') => {
    const container = document.getElementById(`row-${title.replace(/\s/g, '-')}`);
    if (!container) return;
    const scrollAmount = container.clientWidth * 0.8;
    const newPos =
      direction === 'left'
        ? Math.max(0, scrollPos - scrollAmount)
        : scrollPos + scrollAmount;
    container.scrollTo({ left: newPos, behavior: 'smooth' });
    setScrollPos(newPos);
  };

  const handleToggleLike = (e: React.MouseEvent, contentId: string) => {
    e.stopPropagation();
    const newState = toggleLiked(contentId);
    setLikedItems(prev => ({ ...prev, [contentId]: newState }));
  };

  const handleToggleWatchlist = (e: React.MouseEvent, contentId: string) => {
    e.stopPropagation();
    const newState = toggleWatchlist(contentId);
    setWatchlistItems(prev => ({ ...prev, [contentId]: newState }));
  };

  const handleRecommend = (e: React.MouseEvent, item: Content) => {
    e.stopPropagation();
    setRecommendContent(item);
  };

  return (
    <div className="relative group/row">
      {recommendContent && (
        <RecommendModal
          content={recommendContent}
          onClose={() => setRecommendContent(null)}
        />
      )}

      <h2 className="text-xl font-semibold text-white mb-4 px-12 flex items-center gap-3 cursor-default">
        {title}
        <i className="ri-arrow-right-s-line text-lg transition-all duration-300" style={{ color: 'var(--accent)' }}></i>
      </h2>
      <div className="relative">
        <button
          onClick={() => handleScroll('left')}
          className="absolute left-0 top-0 bottom-4 w-12 bg-black/50 z-10 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity duration-300 cursor-pointer hover:bg-black/70"
        >
          <i className="ri-arrow-left-s-line text-white text-2xl"></i>
        </button>

        <div
          id={`row-${title.replace(/\s/g, '-')}`}
          className="flex gap-2 px-12 overflow-x-auto pb-4"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          onScroll={(e) => setScrollPos((e.target as HTMLDivElement).scrollLeft)}
        >
          {items.map((item) => (
            <div key={item.id} className="flex-shrink-0 w-[calc((100vw-120px)/6)]">
              <div className="relative group/card">
                <button
                  onClick={() => navigate(`/player/${item.id}`)}
                  className="block cursor-pointer w-full"
                >
                  <div className="relative aspect-[2/3] rounded-lg overflow-hidden transition-all duration-500 ease-out group-hover/card:scale-105 group-hover/card:shadow-xl group-hover/card:shadow-black/50">
                    {(resolvedCovers[item.id] || item.coverUrl) ? (
                      <img
                        src={resolvedCovers[item.id] || item.coverUrl}
                        alt={item.title}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-b from-gray-800 to-gray-900 flex items-center justify-center">
                        <i className="ri-film-line text-gray-600 text-4xl"></i>
                      </div>
                    )}
                    
                    {/* Progress bar overlay */}
                    {watchProgress[item.id] && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
                        <div 
                          className="h-full"
                          style={{ width: `${watchProgress[item.id]}%`, backgroundColor: 'var(--accent)' }}
                        ></div>
                      </div>
                    )}
                    
                    <div className="absolute inset-0 opacity-0 group-hover/card:opacity-100 transition-opacity duration-400">
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent"></div>
                      
                      {/* Action buttons */}
                      <div className="absolute top-3 right-3 flex flex-col gap-1.5">
                        <button
                          onClick={(e) => handleToggleLike(e, item.id)}
                          className="w-8 h-8 bg-black/60 backdrop-blur-sm border border-white/30 rounded-full flex items-center justify-center hover:bg-black/80 hover:border-white/50 transition-all cursor-pointer"
                        >
                          <i
                            className={`${likedItems[item.id] ? 'ri-heart-fill' : 'ri-heart-line text-white'} text-base`}
                            style={likedItems[item.id] ? { color: 'var(--accent)' } : undefined}
                          ></i>
                        </button>
                        <button
                          onClick={(e) => handleToggleWatchlist(e, item.id)}
                          className="w-8 h-8 bg-black/60 backdrop-blur-sm border border-white/30 rounded-full flex items-center justify-center hover:bg-black/80 hover:border-white/50 transition-all cursor-pointer"
                        >
                          <i className={`${watchlistItems[item.id] ? 'ri-check-line text-white' : 'ri-add-line text-white'} text-base`}></i>
                        </button>
                        <button
                          onClick={(e) => handleRecommend(e, item)}
                          title="Recommend to a friend"
                          className="w-8 h-8 bg-black/60 backdrop-blur-sm border border-white/30 rounded-full flex items-center justify-center hover:bg-black/80 hover:border-white/50 transition-all cursor-pointer"
                        >
                          <i className="ri-star-line text-white text-base"></i>
                        </button>
                      </div>

                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center transition-all duration-300 group-hover/card:scale-110">
                          <i className="ri-play-fill text-black text-2xl ml-0.5"></i>
                        </div>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="text-white font-semibold text-sm mb-1.5">
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-green-400 font-semibold">{item.rating}%</span>
                          <span className="text-gray-400">{item.year}</span>
                          {item.type === 'movie' && (
                            <>
                              <span className="text-gray-400">·</span>
                              <span className="text-gray-400">{item.duration}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="px-2 py-0.5 bg-white/10 text-gray-300 text-xs rounded">
                            {item.genres.join(' · ')}
                          </span>
                          <span className="px-1.5 py-0.5 border border-gray-500 text-gray-400 text-xs rounded">
                            {item.maturityLevel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => handleScroll('right')}
          className="absolute right-0 top-0 bottom-4 w-12 bg-black/50 z-10 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity duration-300 cursor-pointer hover:bg-black/70"
        >
          <i className="ri-arrow-right-s-line text-white text-2xl"></i>
        </button>
      </div>
    </div>
  );
};

export default ContentRow;
