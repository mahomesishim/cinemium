
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/feature/Navbar';
import {
  ACCENT_COLORS,
  AccentColorKey,
  getAccentColor,
  getAccentColorForAccount,
  setAccentColorForAccount,
} from '../../utils/accentColor';
import {
  getCurrentAccount,
  updateAccount,
  logoutAccount,
} from '../../utils/accountStorage';
import {
  getShopPerks,
  getPurchasedPerks,
  getEquippedPerks,
  equipNameColor,
} from '../../utils/shopStorage';
import { Account } from '../../types/user';
import { Perk } from '../../types/uranium';

function NameColorPreview({
  value,
  displayName,
  size = 'sm',
}: {
  value: string;
  displayName: string;
  size?: 'sm' | 'lg';
}) {
  const textClass = size === 'lg' ? 'text-lg font-bold' : 'text-sm font-semibold';

  if (value === 'rainbow') {
    return <span className={`${textClass} rainbow-text`}>{displayName}</span>;
  }

  if (value.startsWith('gradient:')) {
    const gradient = value.replace('gradient:', '');
    return (
      <span
        className={textClass}
        style={{
          background: gradient,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
      >
        {displayName}
      </span>
    );
  }

  return (
    <span
      className={textClass}
      style={{ color: value, textShadow: `0 0 12px ${value}40` }}
    >
      {displayName}
    </span>
  );
}

const SettingsPage = () => {
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null>(null);
  const [selectedKey, setSelectedKey] = useState<AccentColorKey>(getAccentColor().key);
  const [saved, setSaved] = useState(false);

  const [editingName, setEditingName] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [nameError, setNameError] = useState('');
  const [nameSaved, setNameSaved] = useState(false);

  // Name tag color state
  const [nameColors, setNameColors] = useState<Perk[]>([]);
  const [purchasedIds, setPurchasedIds] = useState<string[]>([]);
  const [equippedColorId, setEquippedColorId] = useState<string | null>(null);
  const [colorSaved, setColorSaved] = useState(false);

  useEffect(() => {
    const acc = getCurrentAccount();
    setAccount(acc);
    if (acc) {
      const accColor = getAccentColorForAccount(acc.id);
      setSelectedKey(accColor.key);
      setNewDisplayName(acc.displayName);

      const allPerks = getShopPerks();
      setNameColors(allPerks.filter((p) => p.type === 'nameColor'));

      const purchased = getPurchasedPerks(acc.id);
      setPurchasedIds(purchased);

      const equipped = getEquippedPerks(acc.id);
      setEquippedColorId(equipped.nameColorId);
    }
  }, []);

  const handleSelect = (key: AccentColorKey) => {
    setSelectedKey(key);
    setSaved(false);
  };

  const handleSave = () => {
    if (!account) return;
    setAccentColorForAccount(account.id, selectedKey);
    setSaved(true);
    window.dispatchEvent(new Event('accent-color-changed'));
    setTimeout(() => setSaved(false), 2500);
  };

  const handleSaveName = () => {
    const trimmed = newDisplayName.trim();
    if (!trimmed) {
      setNameError('Display name cannot be empty');
      return;
    }
    if (trimmed.length > 30) {
      setNameError('Display name must be 30 characters or less');
      return;
    }
    if (!account) return;
    updateAccount(account.id, { displayName: trimmed });
    setAccount((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
    setNameError('');
    setEditingName(false);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2500);
  };

  const handleSignOut = () => {
    logoutAccount();
    window.location.reload();
  };

  const handleEquipColor = (perkId: string) => {
    if (!account) return;
    if (equippedColorId === perkId) {
      // Unequip
      equipNameColor(account.id, null);
      setEquippedColorId(null);
    } else {
      equipNameColor(account.id, perkId);
      setEquippedColorId(perkId);
    }
    setColorSaved(true);
    setTimeout(() => setColorSaved(false), 2500);
  };

  const handleRemoveColor = () => {
    if (!account) return;
    equipNameColor(account.id, null);
    setEquippedColorId(null);
    setColorSaved(true);
    setTimeout(() => setColorSaved(false), 2500);
  };

  const selectedColor = ACCENT_COLORS.find((c) => c.key === selectedKey);

  // Separate purchased and locked colors
  const purchasedColors = nameColors.filter((c) => purchasedIds.includes(c.id));
  const lockedColors = nameColors.filter((c) => !purchasedIds.includes(c.id));

  const equippedColor = nameColors.find((c) => c.id === equippedColorId);

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar />
      <div className="pt-28 px-12 pb-20 max-w-3xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors cursor-pointer mb-8 text-sm"
        >
          <i className="ri-arrow-left-line text-lg"></i>
          Back
        </button>

        <h1 className="text-4xl font-bold text-white mb-2">Settings</h1>
        <p className="text-gray-400 mb-12 text-sm">
          Customize your Cinemium experience
        </p>

        {/* ── Account Info Section ─────────────────────────── */}
        {account && (
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-8 mb-6">
            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-9 h-9 flex items-center justify-center rounded-lg"
                style={{ background: 'var(--accent)' }}
              >
                <i className="ri-user-line text-white text-lg"></i>
              </div>
              <div>
                <h2 className="text-white font-semibold text-lg">Account</h2>
                <p className="text-gray-500 text-xs">Your profile information</p>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-gray-500 text-xs font-medium mb-1.5 uppercase tracking-wider">
                Username
              </label>
              <div className="flex items-center gap-3 px-4 py-3 bg-[#111] rounded-lg border border-white/5">
                <span className="text-gray-500 text-sm">@</span>
                <span className="text-gray-300 text-sm">{account.username}</span>
                <span className="ml-auto text-gray-600 text-xs">
                  Cannot be changed
                </span>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-gray-500 text-xs font-medium mb-1.5 uppercase tracking-wider">
                Display Name
              </label>
              {editingName ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={newDisplayName}
                    onChange={(e) => {
                      setNewDisplayName(e.target.value);
                      setNameError('');
                    }}
                    maxLength={30}
                    autoFocus
                    className="w-full px-4 py-3 bg-[#111] text-white rounded-lg border border-gray-700 focus:outline-none focus:border-[var(--accent)] transition-all text-sm"
                  />
                  {nameError && (
                    <p className="text-red-400 text-xs flex items-center gap-1">
                      <i className="ri-error-warning-line"></i>
                      {nameError}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveName}
                      className="px-5 py-2 rounded-lg text-white text-sm font-semibold whitespace-nowrap transition-opacity hover:opacity-80"
                      style={{ background: 'var(--accent)' }}
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setEditingName(false);
                        setNewDisplayName(account.displayName);
                        setNameError('');
                      }}
                      className="px-5 py-2 rounded-lg text-gray-400 text-sm bg-white/5 hover:text-white transition-colors whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-4 py-3 bg-[#111] rounded-lg border border-white/5">
                  <span className="text-white text-sm flex-1">
                    {account.displayName}
                  </span>
                  {nameSaved && (
                    <span className="text-green-400 text-xs flex items-center gap-1">
                      <i className="ri-check-line"></i>Saved
                    </span>
                  )}
                  <button
                    onClick={() => {
                      setEditingName(true);
                      setNewDisplayName(account.displayName);
                    }}
                    className="text-gray-500 hover:text-white text-xs flex items-center gap-1"
                  >
                    <i className="ri-edit-line"></i>Edit
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-white/5">
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-red-400 hover:text-white hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 transition-all whitespace-nowrap text-sm font-medium"
              >
                <i className="ri-logout-box-r-line text-base"></i>
                Sign Out
              </button>
              <p className="text-gray-600 text-xs mt-2">
                You&apos;ll be taken back to the profile selection screen.
              </p>
            </div>
          </div>
        )}

        {/* ── Name Tag Color Section ─────────────────────────── */}
        {account && (
          <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-8 mb-6">
            <div className="flex items-center gap-3 mb-2">
              <div
                className="w-9 h-9 flex items-center justify-center rounded-lg"
                style={{ background: 'var(--accent)' }}
              >
                <i className="ri-palette-line text-white text-lg"></i>
              </div>
              <div>
                <h2 className="text-white font-semibold text-lg">
                  Name Tag Color
                </h2>
                <p className="text-gray-500 text-xs">
                  Customize how your name appears across the platform
                </p>
              </div>
            </div>

            {/* Current preview */}
            <div className="mt-6 mb-6 p-5 bg-black/40 rounded-xl border border-white/5">
              <p className="text-gray-500 text-xs mb-3 uppercase tracking-wider font-medium">
                Current Preview
              </p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 px-5 py-3 bg-white/5 rounded-xl">
                  {equippedColor ? (
                    <NameColorPreview
                      value={equippedColor.value}
                      displayName={account.displayName}
                      size="lg"
                    />
                  ) : (
                    <span className="text-lg font-bold text-white">
                      {account.displayName}
                    </span>
                  )}
                </div>
                {equippedColor && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 text-xs">Equipped:</span>
                    <span className="text-white text-xs font-semibold">
                      {equippedColor.name}
                    </span>
                    <button
                      onClick={handleRemoveColor}
                      className="text-gray-500 hover:text-red-400 text-xs flex items-center gap-1 ml-2"
                    >
                      <i className="ri-close-circle-line text-sm"></i>
                      Remove
                    </button>
                  </div>
                )}
                {!equippedColor && (
                  <span className="text-gray-600 text-xs">
                    Default (white)
                  </span>
                )}
              </div>
            </div>

            {/* Purchased colors */}
            {purchasedColors.length > 0 && (
              <div className="mb-6">
                <p className="text-gray-400 text-xs font-medium mb-3 uppercase tracking-wider flex items-center gap-2">
                  <i className="ri-check-double-line text-green-400 text-sm"></i>
                  Unlocked ({purchasedColors.length})
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {purchasedColors.map((color) => {
                    const isEquipped = equippedColorId === color.id;
                    const isRainbow = color.value === 'rainbow';
                    return (
                      <button
                        key={color.id}
                        onClick={() => handleEquipColor(color.id)}
                        className={`relative flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer text-left overflow-hidden ${
                          isEquipped
                            ? 'border-white/60 bg-white/5'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/5'
                        }`}
                      >
                        {isRainbow && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(90deg, #ff0000, #ff8800, #ffff00, #00ff00, #0088ff, #aa00ff, #ff0000)',
                              backgroundSize: '300% 100%',
                              animation: 'rainbowShift 3s linear infinite',
                              opacity: 0.08,
                            }}
                          />
                        )}
                        <div className="relative flex-1 min-w-0">
                          <NameColorPreview
                            value={color.value}
                            displayName={account.displayName}
                            size="sm"
                          />
                          <p className="text-gray-500 text-xs mt-1">{color.name}</p>
                        </div>
                        {isEquipped && (
                          <div
                            className="relative w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ background: 'var(--accent)' }}
                          >
                            <i className="ri-check-line text-white text-sm"></i>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Locked colors */}
            {lockedColors.length > 0 && (
              <div>
                <p className="text-gray-400 text-xs font-medium mb-3 uppercase tracking-wider flex items-center gap-2">
                  <i className="ri-lock-line text-gray-500 text-sm"></i>
                  Locked ({lockedColors.length})
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {lockedColors.map((color) => {
                    const isRainbow = color.value === 'rainbow';
                    return (
                      <div
                        key={color.id}
                        className="relative flex flex-col items-center gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/5 opacity-50 overflow-hidden"
                      >
                        {isRainbow && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(90deg, #ff0000, #ff8800, #ffff00, #00ff00, #0088ff, #aa00ff, #ff0000)',
                              backgroundSize: '300% 100%',
                              animation: 'rainbowShift 3s linear infinite',
                              opacity: 0.06,
                            }}
                          />
                        )}
                        <div className="relative">
                          <NameColorPreview
                            value={color.value}
                            displayName="Abc"
                            size="sm"
                          />
                        </div>
                        <div className="relative flex items-center gap-1 text-gray-500 text-[10px]">
                          <i className="ri-flashlight-fill text-[9px]"></i>
                          {color.price.toLocaleString()}
                        </div>
                        <p className="relative text-gray-600 text-[10px]">
                          {color.name}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <p className="text-gray-600 text-xs mt-3 flex items-center gap-1.5">
                  <i className="ri-store-2-line text-sm"></i>
                  Purchase name colors in the Uranium Shop
                </p>
              </div>
            )}

            {purchasedColors.length === 0 && lockedColors.length === 0 && (
              <div className="text-center py-8 text-gray-500 text-sm">
                <i className="ri-palette-line text-3xl text-gray-600 mb-2"></i>
                <p>No name tag colors available</p>
              </div>
            )}

            {colorSaved && (
              <div className="mt-4 flex items-center gap-2 text-green-400 text-sm">
                <i className="ri-check-line"></i>
                Name tag color updated!
              </div>
            )}
          </div>
        )}

        {/* ── Accent Color Section ─────────────────────────── */}
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-8 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-9 h-9 flex items-center justify-center rounded-lg"
              style={{ background: 'var(--accent)' }}
            >
              <i className="ri-drop-line text-white text-lg"></i>
            </div>
            <div>
              <h2 className="text-white font-semibold text-lg">
                Accent Color
              </h2>
              <p className="text-gray-500 text-xs">
                Changes buttons, highlights, logos, and the playbar —
                saved to your account
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {ACCENT_COLORS.map((color) => {
              const isSelected = selectedKey === color.key;
              return (
                <button
                  key={color.key}
                  onClick={() => handleSelect(color.key)}
                  className={`relative flex items-center gap-4 p-5 rounded-xl border-2 transition-all duration-200 cursor-pointer text-left ${
                    isSelected
                      ? 'border-white/60 bg-white/5'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/5'
                  }`}
                >
                  <div
                    className="w-12 h-12 rounded-full flex-shrink-0 shadow-lg"
                    style={{
                      background: color.hex,
                      boxShadow: isSelected ? `0 0 20px ${color.hex}80` : 'none',
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm">
                      {color.label}
                    </p>
                    <p className="text-gray-500 text-xs mt-0.5 uppercase tracking-wider">
                      {color.hex}
                    </p>
                  </div>
                  {isSelected && (
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: color.hex }}
                    >
                      <i className="ri-check-line text-white text-sm"></i>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-8 p-5 bg-black/40 rounded-xl border border-white/5">
            <p className="text-gray-500 text-xs mb-4 uppercase tracking-wider font-medium">
              Preview
            </p>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded flex items-center justify-center"
                  style={{
                    background: selectedColor ? selectedColor.hex : undefined,
                  }}
                >
                  <i className="ri-play-fill text-white text-lg"></i>
                </div>
                <span
                  className="font-bold text-xl"
                  style={{
                    color: selectedColor ? selectedColor.hex : undefined,
                  }}
                >
                  Cinemium
                </span>
              </div>
              <button
                className="px-5 py-2 rounded-md text-white text-sm font-semibold whitespace-nowrap cursor-default"
                style={{
                  background: selectedColor ? selectedColor.hex : undefined,
                }}
              >
                Play Now
              </button>
              <div className="flex-1 min-w-[120px]">
                <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: '60%',
                      background: selectedColor ? selectedColor.hex : undefined,
                    }}
                  />
                </div>
              </div>
              <i
                className="ri-arrow-right-s-line text-2xl"
                style={{
                  color: selectedColor ? selectedColor.hex : undefined,
                }}
              />
            </div>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <button
              onClick={handleSave}
              className="px-8 py-3 rounded-lg text-white font-semibold transition-all duration-200 whitespace-nowrap text-sm"
              style={{
                background: selectedColor ? selectedColor.hex : undefined,
              }}
            >
              {saved ? (
                <span className="flex items-center gap-2">
                  <i className="ri-check-line"></i>
                  Saved!
                </span>
              ) : (
                'Save Changes'
              )}
            </button>
            {saved && (
              <p className="text-gray-400 text-sm flex items-center gap-1.5">
                <i className="ri-information-line"></i>
                Reload the page to see all changes applied
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
