import { useState, useEffect } from 'react';
import Navbar from '../../components/feature/Navbar';
import Billboard from './components/Billboard';
import ContentRow from './components/ContentRow';
import { getStoredContent } from '../../utils/storage';
import { Content } from '../../types/content';
import { getContinueWatching } from '../../utils/watchProgress';

const HomePage = () => {
  const [content, setContent] = useState<Content[]>([]);
  const [continueWatchingItems, setContinueWatchingItems] = useState<Content[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const stored = await getStoredContent();
        const allContent = Array.isArray(stored) ? stored : [];
        setContent(allContent);

        const continueWatching = getContinueWatching();
        const continueWatchingContent = continueWatching
          .map(progress => allContent.find(c => c.id === progress.contentId))
          .filter((c): c is Content => c !== undefined);
        setContinueWatchingItems(continueWatchingContent);
      } catch (error) {
        console.error('Failed to load stored content:', error);
        setContent([]);
        setContinueWatchingItems([]);
      }
    };
    load();
  }, []);

  const movies = content.filter(c => c.type === 'movie');
  const tvShows = content.filter(c => c.type === 'tvshow');
  const trending = [...content]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 10);
  const newReleases = [...content]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar />
      <Billboard content={content} />

      <div className="relative z-10 -mt-36 pb-20 space-y-0">
        {continueWatchingItems.length > 0 && (
          <div className="mb-8">
            <ContentRow title="Continue Watching" items={continueWatchingItems} />
          </div>
        )}
        {trending.length > 0 && (
          <div className="mb-8">
            <ContentRow title="Trending Now" items={trending} />
          </div>
        )}
        {newReleases.length > 0 && (
          <div className="mb-8">
            <ContentRow title="New Releases" items={newReleases} />
          </div>
        )}
        {movies.length > 0 && (
          <div className="mb-8">
            <ContentRow title="Movies" items={movies} />
          </div>
        )}
        {tvShows.length > 0 && (
          <div className="mb-8">
            <ContentRow title="TV Shows" items={tvShows} />
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;
