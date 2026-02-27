import { Content } from '../../../types/content';

interface ContentCardProps {
  item: Content;
  onDelete: (id: string) => void;
  onPlay: (id: string) => void;
  onEdit: (id: string) => void;
}

const ContentCard = ({ item, onDelete, onPlay, onEdit }: ContentCardProps) => {
  // Defensive checks to avoid runtime errors
  const handlePlay = () => {
    if (!item.id) {
      console.error('Play action failed: missing item id');
      return;
    }
    onPlay(item.id);
  };

  const handleDelete = () => {
    if (!item.id) {
      console.error('Delete action failed: missing item id');
      return;
    }
    onDelete(item.id);
  };

  const handleEdit = () => {
    if (!item.id) {
      console.error('Edit action failed: missing item id');
      return;
    }
    onEdit(item.id);
  };

  return (
    <div className="group relative bg-[#1a1a1a] rounded-lg overflow-hidden border border-gray-800/50 hover:border-gray-700 transition-all duration-300 hover:shadow-xl hover:shadow-black/40 hover:-translate-y-1">
      <div className="relative aspect-[2/3] bg-gray-900 overflow-hidden">
        {item.coverUrl ? (
          <img
            src={item.coverUrl}
            alt={item.title}
            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-gray-800 to-gray-900 flex items-center justify-center">
            <i className="ri-film-line text-4xl text-gray-700"></i>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

        <div className="absolute top-3 left-3">
          <span className="px-2 py-1 bg-black/70 backdrop-blur-sm rounded text-[11px] font-semibold text-white uppercase tracking-wide">
            {item.type === 'movie' ? 'Movie' : 'TV Show'}
          </span>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePlay}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white text-black rounded-md text-xs font-semibold hover:bg-gray-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <i className="ri-play-fill text-sm"></i>
              Play
            </button>
            <button
              onClick={handleEdit}
              className="w-9 h-9 flex items-center justify-center bg-black/60 backdrop-blur-sm border border-gray-600 rounded-md hover:border-blue-500 hover:bg-blue-600/20 transition-all duration-200 cursor-pointer"
            >
              <i className="ri-edit-line text-white text-sm"></i>
            </button>
            <button
              onClick={handleDelete}
              className="w-9 h-9 flex items-center justify-center bg-black/60 backdrop-blur-sm border border-gray-600 rounded-md hover:border-red-500 hover:bg-red-600/20 transition-all duration-200 cursor-pointer"
            >
              <i className="ri-delete-bin-line text-white text-sm"></i>
            </button>
          </div>
        </div>
      </div>

      <div className="p-3">
        <h3 className="text-white font-semibold text-sm truncate mb-1">{item.title}</h3>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span>{item.year}</span>
          <span className="w-1 h-1 rounded-full bg-gray-600"></span>
          <span className="px-1.5 py-0.5 border border-gray-600 rounded text-[10px]">{item.maturityLevel}</span>
          <span className="w-1 h-1 rounded-full bg-gray-600"></span>
          <span className="text-green-500 font-medium">{item.rating}%</span>
        </div>

        {item.type === 'tvshow' && (
          <p className="text-gray-500 text-xs mt-1.5">
            {item.seasons?.length ?? 0} Season{(item.seasons?.length ?? 0) > 1 ? 's' : ''}
          </p>
        )}

        {item.type === 'movie' && (
          <p className="text-gray-500 text-xs mt-1.5">{item.duration}</p>
        )}
      </div>
    </div>
  );
};

export default ContentCard;
