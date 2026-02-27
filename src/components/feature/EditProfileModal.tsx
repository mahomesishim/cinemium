
import React, { useState, useEffect } from 'react';
import { getAvatars } from '../../utils/avatarStorage';
import { getCurrentAccount, updateAccount } from '../../utils/accountStorage';
import { getAccentColor } from '../../utils/accentColor';
import { getShopPerks, getPurchasedPerks, getEquippedPerks, equipAvatarPerk } from '../../utils/shopStorage';
import { Perk } from '../../types/uranium';

interface AvatarItem {
  id: string;
  url: string;
}

interface EditProfileModalProps {
  onClose: () => void;
  onSave: () => void;
}

const EditProfileModal = ({ onClose, onSave }: EditProfileModalProps) => {
  const accent = getAccentColor();
  const [displayName, setDisplayName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('');
  const [avatars, setAvatars] = useState<AvatarItem[]>([]);
  const [exclusiveAvatars, setExclusiveAvatars] = useState<Perk[]>([]);
  const [purchasedPerkIds, setPurchasedPerkIds] = useState<string[]>([]);
  const [equippedAvatarPerkId, setEquippedAvatarPerkId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const account = getCurrentAccount();
    if (account) {
      setDisplayName(account.displayName);
      setSelectedAvatar(account.avatarId || '');

      const purchased = getPurchasedPerks(account.id);
      setPurchasedPerkIds(purchased);

      const equipped = getEquippedPerks(account.id);
      setEquippedAvatarPerkId(equipped.avatarPerkId);
    }

    const loadData = async () => {
      try {
        setLoading(true);
        const custom = await getAvatars();
        setAvatars(custom.map(a => ({ id: a.id, url: a.url })));

        const allPerks = getShopPerks();
        setExclusiveAvatars(allPerks.filter(p => p.type === 'exclusiveAvatar'));
      } catch (err) {
        console.error('Failed to load avatars:', err);
        setAvatars([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleSave = () => {
    if (!displayName.trim()) {
      setError('Please enter a display name');
      return;
    }

    const account = getCurrentAccount();
    if (!account) {
      setError('No account found');
      return;
    }

    updateAccount(account.id, {
      displayName: displayName.trim(),
      avatarId: selectedAvatar,
    });

    setSaved(true);
    setTimeout(() => {
      onSave();
    }, 600);
  };

  const handleSelectExclusiveAvatar = (perk: Perk) => {
    const account = getCurrentAccount();
    if (!account) return;
    const isPurchased = purchasedPerkIds.includes(perk.id);
    if (!isPurchased) return; // Can't select locked avatars

    // If already equipped, unequip
    if (equippedAvatarPerkId === perk.id) {
      equipAvatarPerk(account.id, null);
      setEquippedAvatarPerkId(null);
      // Reset to regular avatar selection
      return;
    }

    // Equip this exclusive avatar
    equipAvatarPerk(account.id, perk.id);
    setEquippedAvatarPerkId(perk.id);
    // Clear regular avatar selection since exclusive takes priority
    setSelectedAvatar('');
    updateAccount(account.id, { avatarId: '' });
  };

  const handleSelectRegularAvatar = (avatarId: string) => {
    setSelectedAvatar(avatarId);
    setError('');
    // Unequip exclusive avatar when selecting a regular one
    const account = getCurrentAccount();
    if (account && equippedAvatarPerkId) {
      equipAvatarPerk(account.id, null);
      setEquippedAvatarPerkId(null);
    }
  };

  // Determine current preview
  const equippedExclusive = exclusiveAvatars.find(p => p.id === equippedAvatarPerkId);
  const selectedAvatarUrl = equippedExclusive
    ? equippedExclusive.previewUrl || ''
    : avatars.find(a => a.id === selectedAvatar)?.url || '';

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] px-4">
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#1a1a1a] border-b border-gray-800 px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-bold text-white">Edit Profile</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-xl text-gray-400"></i>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Avatar preview */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative group cursor-pointer" onClick={() => {
              const el = document.getElementById('avatar-grid');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}>
              {selectedAvatarUrl ? (
                <img
                  src={selectedAvatarUrl}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover object-top border-4"
                  style={{ borderColor: accent.hex }}
                />
              ) : (
                <div
                  className="w-24 h-24 rounded-full bg-gray-700 flex items-center justify-center border-4"
                  style={{ borderColor: accent.hex }}
                >
                  <i className="ri-user-line text-3xl text-gray-400"></i>
                </div>
              )}
              <div
                className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'rgba(0,0,0,0.55)' }}
              >
                <i className="ri-pencil-line text-white text-xl"></i>
              </div>
              <div
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center border-2 border-[#1a1a1a]"
                style={{ background: accent.hex }}
              >
                <i className="ri-pencil-line text-white text-xs"></i>
              </div>
            </div>
            <p className="text-gray-500 text-xs">Click to change photo</p>
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => { setDisplayName(e.target.value); setError(''); }}
              placeholder="Enter your display name"
              className="w-full px-4 py-3 bg-[#333] text-white rounded-md border border-transparent focus:outline-none focus:border-white transition-all text-sm"
              maxLength={30}
            />
          </div>

          {/* Regular Avatar Selection */}
          <div id="avatar-grid">
            <label className="block text-white text-sm font-medium mb-3">Profile Pictures</label>
            {loading ? (
              <div className="text-center py-6">
                <i className="ri-loader-4-line text-2xl text-gray-400 animate-spin"></i>
                <p className="text-gray-400 text-sm mt-2">Loading avatars...</p>
              </div>
            ) : avatars.length > 0 ? (
              <div className="grid grid-cols-5 gap-3">
                {avatars.map((avatar) => {
                  const isSelected = selectedAvatar === avatar.id && !equippedAvatarPerkId;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => handleSelectRegularAvatar(avatar.id)}
                      className={`aspect-square rounded-lg overflow-hidden transition-all hover:scale-105 cursor-pointer relative border-4 ${
                        isSelected ? 'scale-105' : 'border-transparent'
                      }`}
                      style={isSelected ? { borderColor: accent.hex, boxShadow: `0 0 0 2px ${accent.hex}55` } : {}}
                    >
                      <img src={avatar.url} alt="Avatar" className="w-full h-full object-cover object-top" />
                      {isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center" style={{ background: `${accent.hex}44` }}>
                          <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: accent.hex }}>
                            <i className="ri-check-line text-white text-xs"></i>
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 bg-[#222] rounded-lg">
                <i className="ri-image-line text-3xl text-gray-600 mb-2"></i>
                <p className="text-gray-400 text-sm">No profile pictures available</p>
                <p className="text-gray-500 text-xs mt-1">Add avatars in Manage Content</p>
              </div>
            )}
          </div>

          {/* Exclusive Avatars Section */}
          {exclusiveAvatars.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <i className="ri-vip-crown-line text-yellow-400 text-base"></i>
                <label className="text-white text-sm font-medium">Exclusive Avatars</label>
                <span className="text-gray-600 text-xs ml-auto">From the Uranium Shop</span>
              </div>
              <div className="grid grid-cols-5 gap-3">
                {exclusiveAvatars.map((perk) => {
                  const isPurchased = purchasedPerkIds.includes(perk.id);
                  const isEquipped = equippedAvatarPerkId === perk.id;
                  return (
                    <button
                      key={perk.id}
                      type="button"
                      onClick={() => handleSelectExclusiveAvatar(perk)}
                      disabled={!isPurchased}
                      className={`aspect-square rounded-lg overflow-hidden transition-all relative border-4 ${
                        isPurchased ? 'hover:scale-105 cursor-pointer' : 'cursor-not-allowed'
                      } ${isEquipped ? 'scale-105' : 'border-transparent'}`}
                      style={isEquipped ? { borderColor: accent.hex, boxShadow: `0 0 0 2px ${accent.hex}55` } : {}}
                    >
                      {perk.previewUrl ? (
                        <img src={perk.previewUrl} alt={perk.name} className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                          <i className="ri-user-line text-2xl text-gray-600"></i>
                        </div>
                      )}

                      {/* Lock overlay */}
                      {!isPurchased && (
                        <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-1">
                          <i className="ri-lock-2-line text-white/40 text-xl"></i>
                          <span className="text-white/30 text-[9px] font-semibold flex items-center gap-0.5">
                            <i className="ri-flashlight-fill text-[8px]"></i>
                            {perk.price.toLocaleString()}
                          </span>
                        </div>
                      )}

                      {/* Equipped check */}
                      {isEquipped && (
                        <div className="absolute inset-0 flex items-center justify-center" style={{ background: `${accent.hex}44` }}>
                          <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: accent.hex }}>
                            <i className="ri-check-line text-white text-xs"></i>
                          </div>
                        </div>
                      )}

                      {/* Purchased but not equipped */}
                      {isPurchased && !isEquipped && (
                        <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-green-500/90 flex items-center justify-center">
                          <i className="ri-check-line text-white text-[8px]"></i>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-gray-600 text-xs mt-2">
                Locked avatars can be purchased in the Uranium Shop
              </p>
            </div>
          )}

          {error && (
            <p className="text-red-500 text-sm flex items-center gap-2">
              <i className="ri-error-warning-line"></i>
              {error}
            </p>
          )}

          {saved && (
            <div className="flex items-center gap-2 text-green-400 text-sm justify-center">
              <i className="ri-check-line"></i>
              Profile saved!
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-[#1a1a1a] border-t border-gray-800 px-6 py-4 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-[#333] text-white rounded-lg font-semibold hover:bg-[#444] transition-colors cursor-pointer whitespace-nowrap text-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-2.5 text-white rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap text-sm"
            style={{ background: accent.hex }}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditProfileModal;
