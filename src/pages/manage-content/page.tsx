import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/feature/Navbar';
import { getStoredContent, deleteContent, getContentById } from '../../utils/storage';
import { Content } from '../../types/content';
import AddMovieModal from './components/AddMovieModal';
import AddTVShowModal from './components/AddTVShowModal';
import UploadTypeModal from './components/UploadTypeModal';
import ContentCard from './components/ContentCard';
import EmptyState from './components/EmptyState';
import ProfilePicturesTab from './components/ProfilePicturesTab';
import BillboardTab from './components/BillboardTab';
import UsersTab from './components/UsersTab';
import SiteSettingsTab from './components/SiteSettingsTab';
import ShopManagementTab from './components/ShopManagementTab';
import CommandsTab from './components/CommandsTab';
import { getCurrentAccount } from '../../utils/accountStorage';

const ManageContentPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'content' | 'avatars' | 'billboard' | 'users' | 'settings' | 'shop' | 'commands'>('content');
  const [content, setContent] = useState<Content[]>([]);
  const [showUploadType, setShowUploadType] = useState(false);
  const [showMovieModal, setShowMovieModal] = useState(false);
  const [showTVShowModal, setShowTVShowModal] = useState(false);
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'movie' | 'tvshow'>('all');

  const tabs: { key: typeof activeTab; label: string; icon: string }[] = [
    { key: 'content', label: 'Content Library', icon: 'ri-film-line' },
    { key: 'billboard', label: 'Billboard', icon: 'ri-layout-top-line' },
    { key: 'avatars', label: 'Profile Pictures', icon: 'ri-image-line' },
    { key: 'users', label: 'Users', icon: 'ri-group-line' },
    { key: 'shop', label: 'Shop', icon: 'ri-store-2-line' },
    { key: 'commands', label: 'Commands', icon: 'ri-terminal-box-line' },
    { key: 'settings', label: 'Site Settings', icon: 'ri-settings-3-line' },
  ];

  useEffect(() => {
    const account = getCurrentAccount();
    if (!account || account.role !== 'admin') {
      navigate('/');
      return;
    }
    loadContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const loadContent = async () => {
    try {
      const stored = await getStoredContent();
      setContent(Array.isArray(stored) ? stored : []);
    } catch (e) {
      console.error('Failed to load content:', e);
      setContent([]);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteContent(id);
      await loadContent();
    } catch (e) {
      console.error('Failed to delete content:', e);
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleEdit = async (id: string) => {
    const contentToEdit = await getContentById(id);
    if (contentToEdit) {
      setEditingContent(contentToEdit);
      if (contentToEdit.type === 'movie') {
        setShowMovieModal(true);
      } else {
        setShowTVShowModal(true);
      }
    }
  };

  const handleSelectMovie = () => {
    setShowUploadType(false);
    setEditingContent(null);
    setShowMovieModal(true);
  };

  const handleSelectTVShow = () => {
    setShowUploadType(false);
    setEditingContent(null);
    setShowTVShowModal(true);
  };

  const handleModalClose = () => {
    setShowMovieModal(false);
    setShowTVShowModal(false);
    setEditingContent(null);
  };

  const handleModalSuccess = () => {
    handleModalClose();
    loadContent();
  };

  const filteredContent = filterType === 'all'
    ? content
    : content.filter(c => c.type === filterType);

  return (
    <div className="min-h-screen bg-black">
      <Navbar />

      <div className="pt-24 px-16 pb-20">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-white">Manage Content</h1>
          {activeTab === 'content' && (
            <button
              onClick={() => setShowUploadType(true)}
              className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-all duration-300 cursor-pointer whitespace-nowrap shadow-lg hover:shadow-red-600/50 transform hover:scale-105"
              style={{ backgroundColor: 'var(--accent)', boxShadow: '0 4px 24px var(--accent)33' }}
            >
              <i className="ri-add-line text-xl"></i>
              Upload New
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 mb-8 border-b border-gray-800">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap relative ${
                activeTab === tab.key ? 'text-white' : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <i className={`${tab.icon} text-sm`}></i>
              {tab.label}
              {activeTab === tab.key && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5" style={{ backgroundColor: 'var(--accent)' }}></div>
              )}
            </button>
          ))}
        </div>

        {activeTab === 'content' ? (
          <>
            {content.length > 0 && (
              <div className="flex items-center gap-3 mb-8">
                <button
                  onClick={() => setFilterType('all')}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    filterType === 'all' ? 'bg-white text-black' : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  All ({content.length})
                </button>
                <button
                  onClick={() => setFilterType('movie')}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    filterType === 'movie' ? 'bg-white text-black' : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  Movies ({content.filter(c => c.type === 'movie').length})
                </button>
                <button
                  onClick={() => setFilterType('tvshow')}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    filterType === 'tvshow' ? 'bg-white text-black' : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  TV Shows ({content.filter(c => c.type === 'tvshow').length})
                </button>
              </div>
            )}

            {filteredContent.length === 0 && content.length === 0 ? (
              <EmptyState onUpload={() => setShowUploadType(true)} />
            ) : filteredContent.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20">
                <i className="ri-filter-off-line text-5xl text-gray-600 mb-4"></i>
                <p className="text-gray-400 text-lg">
                  No {filterType === 'movie' ? 'movies' : 'TV shows'} found
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-5">
                {filteredContent.map(item => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    onDelete={id => setDeleteConfirm(id)}
                    onPlay={id => navigate(`/player/${id}`)}
                    onEdit={handleEdit}
                  />
                ))}
              </div>
            )}
          </>
        ) : activeTab === 'billboard' ? (
          <BillboardTab />
        ) : activeTab === 'avatars' ? (
          <ProfilePicturesTab />
        ) : activeTab === 'users' ? (
          <UsersTab />
        ) : activeTab === 'shop' ? (
          <ShopManagementTab />
        ) : activeTab === 'commands' ? (
          <CommandsTab />
        ) : (
          <SiteSettingsTab />
        )}
      </div>

      {showUploadType && (
        <UploadTypeModal
          onClose={() => setShowUploadType(false)}
          onSelectMovie={handleSelectMovie}
          onSelectTVShow={handleSelectTVShow}
        />
      )}

      {showMovieModal && (
        <AddMovieModal
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
          editContent={editingContent}
        />
      )}

      {showTVShowModal && (
        <AddTVShowModal
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
          editContent={editingContent}
        />
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 px-4">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-6 max-w-md w-full">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-600/20 flex items-center justify-center flex-shrink-0">
                <i className="ri-error-warning-line text-2xl text-red-500"></i>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Delete Content?</h3>
                <p className="text-gray-400 text-sm mt-1">
                  This action cannot be undone. The content will be permanently removed.
                </p>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-[#333] text-white py-2.5 rounded-lg font-semibold hover:bg-[#444] transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 bg-red-600 text-white py-2.5 rounded-lg font-semibold hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageContentPage;
