import { useState, useEffect } from 'react';
import Navbar from '../../components/feature/Navbar';
import ContentRow from '../home/components/ContentRow';
import { getStoredContent } from '../../utils/storage';
import { Content } from '../../types/content';

const BrowsePage = () => {
  const [content, setContent] = useState<Content[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  useEffect(() => {
    const load = async () => {
      const stored = await getStoredContent();
      setContent(Array.isArray(stored) ? stored : []);
    };
    load();
  }, []);

  const allGenres = ['All', ...new Set(content.flatMap(c => c.genres))];
  
  const filteredContent = selectedGenre === 'All' 
    ? content 
    : content.filter(c => c.genres.includes(selectedGenre));

  const movies = filteredContent.filter(c => c.type === 'movie');
  const tvShows = filteredContent.filter(c => c.type === 'tvshow');

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar />
      
      <div className="pt-24 px-12 pb-20">
        <h1 className="text-4xl font-bold text-white mb-8">Browse</h1>
        
        <div className="flex gap-3 mb-12 flex-wrap">
          {allGenres.map(genre => (
            <button
              key={genre}
              onClick={() => setSelectedGenre(genre)}
              className={`px-6 py-2 rounded-full font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                selectedGenre === genre
                  ? 'text-white'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
              style={selectedGenre === genre ? { backgroundColor: 'var(--accent)' } : undefined}
            >
              {genre}
            </button>
          ))}
        </div>

        <div className="space-y-8">
          {movies.length > 0 && <ContentRow title="Movies" items={movies} />}
          {tvShows.length > 0 && <ContentRow title="TV Shows" items={tvShows} />}
          {filteredContent.length === 0 && (
            <div className="text-center py-20">
              <i className="ri-film-line text-6xl text-gray-600 mb-4"></i>
              <p className="text-gray-400 text-lg">No content found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BrowsePage;
