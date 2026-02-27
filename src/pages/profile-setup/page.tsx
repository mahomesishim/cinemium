
import { useState, useEffect } from 'react';
import { getAvatars } from '../../utils/avatarStorage';
import { getCurrentAccount, updateAccount } from '../../utils/accountStorage';
import { getAccentColor } from '../../utils/accentColor';

interface Avatar {
  id: string;
  url: string;
}

interface ProfileSetupProps {
  onComplete: () => void;
}

const ProfileSetup = ({ onComplete }: ProfileSetupProps) => {
  const accent = getAccentColor();
  const [selectedAvatar, setSelectedAvatar] = useState('');
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAvatars = async () => {
      try {
        setLoading(true);
        const custom = await getAvatars();
        setAvatars(custom);
      } catch (err) {
        console.error('Failed to load avatars:', err);
        setAvatars([]);
      } finally {
        setLoading(false);
      }
    };
    loadAvatars();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAvatar) {
      setError('Please select a profile picture');
      return;
    }

    const account = getCurrentAccount();
    if (account) {
      updateAccount(account.id, { avatarId: selectedAvatar });
    }

    onComplete();
  };

  const account = getCurrentAccount();

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at 50% 0%, ${accent.hex}15 0%, transparent 65%)` }}
      />
      <div className="relative w-full max-w-2xl">
        <div className="text-center mb-8">
          <div
            className="w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center"
            style={{ background: `${accent.hex}22`, border: `1.5px solid ${accent.hex}55` }}
          >
            <i className="ri-user-smile-line text-2xl" style={{ color: accent.hex }}></i>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Pick Your Avatar</h1>
          {account && (
            <p className="text-gray-400 text-base">
              Welcome, <span className="text-white font-medium">{account.displayName}</span>! Choose a profile picture.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="bg-[#181818] rounded-2xl p-8 border border-gray-800 shadow-2xl">
          {loading ? (
            <div className="text-center py-16">
              <i className="ri-loader-4-line text-3xl text-gray-400 animate-spin"></i>
              <p className="text-gray-400 text-sm mt-3">Loading profile pictures…</p>
            </div>
          ) : avatars.length > 0 ? (
            <div className="mb-6">
              <p className="text-gray-400 text-sm mb-4 text-center">
                {avatars.length} picture{avatars.length !== 1 ? 's' : ''} available — click one to select
              </p>
              <div className="grid grid-cols-4 gap-4">
                {avatars.map((avatar) => (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => { setSelectedAvatar(avatar.id); setError(''); }}
                    className={`aspect-square rounded-xl overflow-hidden border-4 transition-all duration-200 hover:scale-105 cursor-pointer relative ${
                      selectedAvatar === avatar.id
                        ? 'scale-105'
                        : 'border-transparent'
                    }`}
                    style={
                      selectedAvatar === avatar.id
                        ? { borderColor: accent.hex, boxShadow: `0 0 0 2px ${accent.hex}55` }
                        : {}
                    }
                  >
                    <img
                      src={avatar.url}
                      alt="Avatar option"
                      className="w-full h-full object-cover"
                    />
                    {selectedAvatar === avatar.id && (
                      <div
                        className="absolute inset-0 flex items-center justify-center"
                        style={{ background: `${accent.hex}33` }}
                      >
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center"
                          style={{ background: accent.hex }}
                        >
                          <i className="ri-check-line text-white text-base"></i>
                        </div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-[#222] rounded-xl mb-6">
              <i className="ri-image-line text-4xl text-gray-600 mb-3"></i>
              <p className="text-gray-400 text-sm">No profile pictures available yet</p>
              <p className="text-gray-600 text-xs mt-1">An admin needs to upload some first</p>
            </div>
          )}

          {error && (
            <p className="text-red-400 text-sm flex items-center gap-2 mb-4">
              <i className="ri-error-warning-line"></i>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!selectedAvatar && avatars.length > 0}
            className="w-full py-3 rounded-lg font-semibold text-white text-sm transition-all cursor-pointer whitespace-nowrap disabled:opacity-40"
            style={{ background: accent.hex }}
          >
            {avatars.length === 0 ? 'Continue Without Avatar' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfileSetup;
