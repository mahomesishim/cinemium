import { useState, useEffect } from 'react';
import { getAvatars, deleteAvatar } from '../../../utils/avatarStorage';
import AddAvatarModal from './AddAvatarModal';

interface Avatar {
  id: string;
  url: string;
  isDefault: boolean;
}

const ProfilePicturesTab = () => {
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadAvatars = async () => {
    const loadedAvatars = await getAvatars();
    setAvatars(loadedAvatars);
  };

  useEffect(() => {
    loadAvatars();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await deleteAvatar(id);
      setDeleteConfirm(null);
      loadAvatars();
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete avatar. Please try again.');
    }
  };

  const handleAddSuccess = () => {
    setShowAddModal(false);
    loadAvatars();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Profile Pictures</h2>
          <p className="text-gray-400 text-sm">Manage avatar images that users can choose from</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-all duration-300 cursor-pointer whitespace-nowrap shadow-lg hover:shadow-red-600/50 transform hover:scale-105"
        >
          <i className="ri-add-line text-xl"></i>
          Add Avatar
        </button>
      </div>

      {avatars.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-gray-800 rounded-xl">
          <div className="w-20 h-20 rounded-full bg-gray-900 flex items-center justify-center mb-4">
            <i className="ri-user-line text-4xl text-gray-600"></i>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No Profile Pictures Yet</h3>
          <p className="text-gray-400 text-sm mb-6 max-w-md text-center">
            Upload avatar images that users can choose when setting up their profile
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-2.5 bg-white text-black font-semibold rounded-lg hover:bg-gray-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Add First Avatar
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
          {avatars.map(avatar => (
            <div
              key={avatar.id}
              className="group relative aspect-square bg-gray-900 rounded-lg overflow-hidden border border-gray-800 hover:border-gray-600 transition-all duration-300"
            >
              <img
                src={avatar.url}
                alt="Profile avatar"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <button
                  onClick={() => setDeleteConfirm(avatar.id)}
                  className="w-10 h-10 flex items-center justify-center bg-red-600 rounded-full hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <i className="ri-delete-bin-line text-white text-lg"></i>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <AddAvatarModal
          onClose={() => setShowAddModal(false)}
          onSuccess={handleAddSuccess}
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
                <h3 className="text-xl font-bold text-white">Delete Avatar?</h3>
                <p className="text-gray-400 text-sm mt-1">
                  This avatar will be removed from the library. Users who selected it will keep their choice.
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

export default ProfilePicturesTab;
