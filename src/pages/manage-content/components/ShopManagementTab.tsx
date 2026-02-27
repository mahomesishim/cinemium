import { useState, useEffect, useCallback } from 'react';
import { Perk } from '../../../types/uranium';
import {
  getShopPerks,
  addExclusiveAvatar,
  removeShopPerk,
  updateShopPerkPrice,
  DEFAULT_NAME_COLORS,
} from '../../../utils/shopStorage';

const ShopManagementTab = () => {
  const [perks, setPerks] = useState<Perk[]>([]);
  const [activeSection, setActiveSection] = useState<'avatars' | 'colors'>('avatars');
  const [showAddAvatar, setShowAddAvatar] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Add avatar form state
  const [newPrice, setNewPrice] = useState('');
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newImagePreview, setNewImagePreview] = useState('');
  const [formError, setFormError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadPerks = useCallback(() => {
    setPerks(getShopPerks());
  }, []);

  useEffect(() => {
    loadPerks();
  }, [loadPerks]);

  const exclusiveAvatars = perks.filter(p => p.type === 'exclusiveAvatar');
  const nameColors = perks.filter(p => p.type === 'nameColor');

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFormError('Please select an image file');
      return;
    }

    setNewImageFile(file);
    setFormError('');

    // Generate preview using FileReader
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setNewImagePreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleAddAvatar = () => {
    setFormError('');
    if (!newImagePreview) {
      setFormError('Please upload an image');
      return;
    }
    const price = parseInt(newPrice, 10);
    if (isNaN(price) || price < 1) {
      setFormError('Enter a valid price');
      return;
    }

    const avatarNumber = exclusiveAvatars.length + 1;
    const autoName = `Exclusive Avatar #${avatarNumber}`;

    addExclusiveAvatar({
      name: autoName,
      description: `Exclusive profile picture`,
      price,
      value: newImagePreview,
      previewUrl: newImagePreview,
    });

    setNewPrice('');
    setNewImageFile(null);
    setNewImagePreview('');
    setShowAddAvatar(false);
    loadPerks();
    showToast('Exclusive avatar added to the shop!');
  };

  const handleDeletePerk = (perkId: string) => {
    removeShopPerk(perkId);
    setDeleteConfirm(null);
    loadPerks();
    showToast('Item removed from shop');
  };

  const handleSavePrice = (perkId: string) => {
    const price = parseInt(editingPriceValue, 10);
    if (isNaN(price) || price < 1) {
      showToast('Enter a valid price', 'error');
      return;
    }
    updateShopPerkPrice(perkId, price);
    setEditingPriceId(null);
    setEditingPriceValue('');
    loadPerks();
    showToast('Price updated!');
  };

  function renderColorSwatch(value: string) {
    if (value.startsWith('gradient:')) {
      const gradient = value.replace('gradient:', '');
      return (
        <div
          className="w-6 h-6 rounded-full flex-shrink-0"
          style={{ background: gradient }}
        />
      );
    }
    return (
      <div
        className="w-6 h-6 rounded-full flex-shrink-0 border border-white/10"
        style={{ background: value }}
      />
    );
  }

  return (
    <div className="relative">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-24 right-8 z-50 px-5 py-3 rounded-lg shadow-xl text-white text-sm font-medium flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          <i className={`ri-${toast.type === 'success' ? 'check-circle' : 'error-warning'}-line`}></i>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Shop Management</h2>
          <p className="text-gray-500 text-sm">
            Add exclusive avatars and manage name tag color prices
          </p>
        </div>
        {activeSection === 'avatars' && (
          <button
            onClick={() => setShowAddAvatar(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-white text-sm font-semibold transition-all cursor-pointer whitespace-nowrap hover:opacity-90 active:scale-[0.97]"
            style={{ background: 'var(--accent)' }}
          >
            <i className="ri-add-line"></i>
            Add Exclusive Avatar
          </button>
        )}
      </div>

      {/* Section tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl mb-6 w-fit" style={{ background: 'rgba(255,255,255,0.05)' }}>
        <button
          onClick={() => setActiveSection('avatars')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeSection === 'avatars' ? 'text-white' : 'text-gray-500 hover:text-gray-300'
          }`}
          style={activeSection === 'avatars' ? { background: 'var(--accent)' } : {}}
        >
          <i className="ri-user-star-line text-sm"></i>
          Exclusive Avatars ({exclusiveAvatars.length})
        </button>
        <button
          onClick={() => setActiveSection('colors')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeSection === 'colors' ? 'text-white' : 'text-gray-500 hover:text-gray-300'
          }`}
          style={activeSection === 'colors' ? { background: 'var(--accent)' } : {}}
        >
          <i className="ri-palette-line text-sm"></i>
          Name Tag Colors ({nameColors.length})
        </button>
      </div>

      {/* Exclusive Avatars Section */}
      {activeSection === 'avatars' && (
        <div>
          {exclusiveAvatars.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-20 rounded-2xl"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.08)' }}
            >
              <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                <i className="ri-image-add-line text-3xl text-gray-600"></i>
              </div>
              <p className="text-gray-400 font-semibold mb-1">No exclusive avatars yet</p>
              <p className="text-gray-600 text-sm mb-4">Add premium avatars that users can purchase with Uranium</p>
              <button
                onClick={() => setShowAddAvatar(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-white text-sm font-semibold cursor-pointer whitespace-nowrap hover:opacity-90"
                style={{ background: 'var(--accent)' }}
              >
                <i className="ri-add-line"></i>
                Add First Avatar
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {exclusiveAvatars.map(perk => (
                <div
                  key={perk.id}
                  className="rounded-xl overflow-hidden"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <div className="relative aspect-square">
                    {perk.previewUrl ? (
                      <img src={perk.previewUrl} alt={perk.name} className="w-full h-full object-cover object-top" />
                    ) : (
                      <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                        <i className="ri-user-line text-4xl text-gray-600"></i>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-white text-sm font-semibold truncate mb-2">{perk.name}</p>

                    {/* Price editor */}
                    {editingPriceId === perk.id ? (
                      <div className="flex items-center gap-1.5 mb-2">
                        <input
                          type="number"
                          value={editingPriceValue}
                          onChange={e => setEditingPriceValue(e.target.value)}
                          className="flex-1 bg-[#1a1a1a] border border-gray-600 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-gray-400 min-w-0"
                          placeholder="Price"
                          min={1}
                        />
                        <button
                          onClick={() => handleSavePrice(perk.id)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-green-600 text-white cursor-pointer hover:bg-green-700 flex-shrink-0"
                        >
                          <i className="ri-check-line text-xs"></i>
                        </button>
                        <button
                          onClick={() => setEditingPriceId(null)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-gray-700 text-white cursor-pointer hover:bg-gray-600 flex-shrink-0"
                        >
                          <i className="ri-close-line text-xs"></i>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1">
                          <div className="w-4 h-4 flex items-center justify-center">
                            <i className="ri-flashlight-fill text-xs" style={{ color: 'var(--accent)' }}></i>
                          </div>
                          <span className="text-white text-sm font-bold">{perk.price.toLocaleString()}</span>
                        </div>
                        <button
                          onClick={() => { setEditingPriceId(perk.id); setEditingPriceValue(String(perk.price)); }}
                          className="text-gray-500 hover:text-white transition-colors cursor-pointer"
                        >
                          <i className="ri-pencil-line text-xs"></i>
                        </button>
                      </div>
                    )}

                    <button
                      onClick={() => setDeleteConfirm(perk.id)}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-red-400 text-xs font-medium transition-all cursor-pointer whitespace-nowrap hover:bg-red-500/10"
                      style={{ border: '1px solid rgba(239,68,68,0.2)' }}
                    >
                      <i className="ri-delete-bin-line text-xs"></i>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Name Tag Colors Section */}
      {activeSection === 'colors' && (
        <div>
          <div
            className="flex items-start gap-3 px-4 py-3 rounded-xl mb-5"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <i className="ri-information-line text-gray-400 mt-0.5 flex-shrink-0"></i>
            <p className="text-gray-400 text-sm">
              These are the default name tag colors available in the shop. You can edit their prices. Prices are saved per color.
            </p>
          </div>

          <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800 bg-[#0d0d0d]">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Color</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Preview</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Edit</th>
                </tr>
              </thead>
              <tbody>
                {nameColors.map((perk, idx) => (
                  <tr
                    key={perk.id}
                    className={`${idx < nameColors.length - 1 ? 'border-b border-gray-800/60' : ''} hover:bg-white/[0.02] transition-colors`}
                  >
                    <td className="px-5 py-3">
                      {renderColorSwatch(perk.value)}
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-white text-sm font-medium">{perk.name}</span>
                    </td>
                    <td className="px-5 py-3">
                      {perk.value.startsWith('gradient:') ? (
                        <span
                          className="text-sm font-bold"
                          style={{
                            background: perk.value.replace('gradient:', ''),
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                          }}
                        >
                          Sample
                        </span>
                      ) : (
                        <span className="text-sm font-bold" style={{ color: perk.value }}>
                          Sample
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {editingPriceId === perk.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={editingPriceValue}
                            onChange={e => setEditingPriceValue(e.target.value)}
                            className="w-24 bg-[#1a1a1a] border border-gray-600 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-gray-400"
                            placeholder="Price"
                            min={1}
                          />
                          <button
                            onClick={() => handleSavePrice(perk.id)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg bg-green-600 text-white cursor-pointer hover:bg-green-700"
                          >
                            <i className="ri-check-line text-xs"></i>
                          </button>
                          <button
                            onClick={() => setEditingPriceId(null)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg bg-gray-700 text-white cursor-pointer hover:bg-gray-600"
                          >
                            <i className="ri-close-line text-xs"></i>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <div className="w-4 h-4 flex items-center justify-center">
                            <i className="ri-flashlight-fill text-xs" style={{ color: 'var(--accent)' }}></i>
                          </div>
                          <span className="text-white text-sm font-semibold">{perk.price.toLocaleString()}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {editingPriceId !== perk.id && (
                        <button
                          onClick={() => { setEditingPriceId(perk.id); setEditingPriceValue(String(perk.price)); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-gray-400 text-xs font-medium transition-all cursor-pointer whitespace-nowrap hover:text-white ml-auto"
                          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
                        >
                          <i className="ri-pencil-line text-xs"></i>
                          Edit Price
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Avatar Modal */}
      {showAddAvatar && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div
            className="w-full max-w-md rounded-2xl p-6"
            style={{ background: '#111', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-white text-lg font-bold">Add Exclusive Avatar</h3>
              <button
                onClick={() => { 
                  setShowAddAvatar(false); 
                  setFormError(''); 
                  setNewImageFile(null); 
                  setNewImagePreview(''); 
                  setNewPrice(''); 
                }}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all cursor-pointer"
              >
                <i className="ri-close-line"></i>
              </button>
            </div>

            <div className="space-y-4">
              {/* File Upload Dropzone */}
              <div>
                <label className="block text-gray-400 text-xs font-medium mb-2">Upload Image *</label>
                
                {!newImagePreview ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`relative border-2 border-dashed rounded-xl p-8 transition-all cursor-pointer ${
                      isDragging 
                        ? 'border-gray-400 bg-white/5' 
                        : 'border-gray-700 hover:border-gray-600 hover:bg-white/[0.02]'
                    }`}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileInputChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center text-center">
                      <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                        <i className="ri-upload-cloud-2-line text-2xl text-gray-500"></i>
                      </div>
                      <p className="text-white text-sm font-semibold mb-1">
                        Drop your image here or click to browse
                      </p>
                      <p className="text-gray-500 text-xs">
                        PNG, JPG, GIF up to 10MB
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.03] border border-gray-700">
                      <div className="w-20 h-20 rounded-full overflow-hidden border-2 flex-shrink-0" style={{ borderColor: 'var(--accent)' }}>
                        <img
                          src={newImagePreview}
                          alt="Preview"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold truncate mb-1">
                          {newImageFile?.name || 'Image uploaded'}
                        </p>
                        <p className="text-gray-500 text-xs">
                          {newImageFile ? `${(newImageFile.size / 1024).toFixed(1)} KB` : 'Ready to upload'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setNewImageFile(null);
                          setNewImagePreview('');
                        }}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-red-600/20 hover:bg-red-600/30 text-red-400 transition-all cursor-pointer flex-shrink-0"
                      >
                        <i className="ri-close-line text-sm"></i>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Uranium Price */}
              <div>
                <label className="block text-gray-400 text-xs font-medium mb-2">Uranium Price *</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center">
                    <i className="ri-flashlight-fill text-sm" style={{ color: 'var(--accent)' }}></i>
                  </div>
                  <input
                    type="number"
                    value={newPrice}
                    onChange={e => setNewPrice(e.target.value)}
                    placeholder="e.g. 1500"
                    min={1}
                    className="w-full pl-9 pr-4 py-2.5 bg-[#1a1a1a] border border-gray-700 text-white text-sm rounded-lg focus:outline-none focus:border-gray-500 placeholder-gray-600"
                  />
                </div>
              </div>

              {formError && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-600/10 border border-red-600/20">
                  <i className="ri-error-warning-line text-red-400 text-sm"></i>
                  <p className="text-red-400 text-xs">{formError}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { 
                    setShowAddAvatar(false); 
                    setFormError(''); 
                    setNewImageFile(null); 
                    setNewImagePreview(''); 
                    setNewPrice(''); 
                  }}
                  className="flex-1 py-2.5 rounded-xl text-gray-300 text-sm font-semibold cursor-pointer whitespace-nowrap hover:text-white transition-colors"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddAvatar}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap hover:opacity-90 transition-all"
                  style={{ background: 'var(--accent)' }}
                >
                  Add to Shop
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 px-4">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-6 max-w-sm w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-600/20 flex items-center justify-center flex-shrink-0">
                <i className="ri-delete-bin-line text-xl text-red-500"></i>
              </div>
              <div>
                <h3 className="text-white font-bold">Remove from Shop?</h3>
                <p className="text-gray-400 text-sm mt-0.5">Users who already purchased it keep it.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-[#333] text-white py-2.5 rounded-lg font-semibold hover:bg-[#444] transition-colors cursor-pointer whitespace-nowrap text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeletePerk(deleteConfirm)}
                className="flex-1 bg-red-600 text-white py-2.5 rounded-lg font-semibold hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap text-sm"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopManagementTab;
