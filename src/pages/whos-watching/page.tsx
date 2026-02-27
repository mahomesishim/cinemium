import { useState, useEffect } from 'react';
import { getAllAccounts, setCurrentAccount } from '../../utils/accountStorage';
import { getAvatars } from '../../utils/avatarStorage';
import { getAccentColor } from '../../utils/accentColor';
import { getEquippedPerks, getShopPerks } from '../../utils/shopStorage';
import { Account } from '../../types/user';
import { Perk } from '../../types/uranium';

interface Avatar {
  id: string;
  url: string;
}

interface WhosWatchingProps {
  onSelect: () => void;
}

function NameDisplay({
  value,
  displayName,
}: {
  value: string | null;
  displayName: string;
}) {
  if (!value) {
    return (
      <span className="text-gray-300 text-base font-medium group-hover:text-white transition-colors">
        {displayName}
      </span>
    );
  }

  if (value === 'rainbow') {
    return (
      <span className="text-base font-medium rainbow-text">
        {displayName}
      </span>
    );
  }

  if (value.startsWith('gradient:')) {
    const gradient = value.replace('gradient:', '');
    return (
      <span
        className="text-base font-medium"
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
      className="text-base font-medium"
      style={{ color: value, textShadow: `0 0 12px ${value}40` }}
    >
      {displayName}
    </span>
  );
}

const WhosWatching = ({ onSelect }: WhosWatchingProps) => {
  const accent = getAccentColor();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [avatarMap, setAvatarMap] = useState<Record<string, string>>({});
  const [nameColorMap, setNameColorMap] = useState<Record<string, string | null>>(
    {}
  );
  const [exclusiveAvatarMap, setExclusiveAvatarMap] = useState<
    Record<string, string>
  >({});
  const [loading, setLoading] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const allAccounts = getAllAccounts();
      setAccounts(allAccounts);

      try {
        const avatars = await getAvatars();
        const map: Record<string, string> = {};
        avatars.forEach((a: Avatar) => {
          map[a.id] = a.url;
        });
        setAvatarMap(map);
      } catch (err) {
        console.error('Failed to load avatars:', err);
      }

      // Load name colors and exclusive avatars for each account
      const allPerks = getShopPerks();
      const colorMap: Record<string, string | null> = {};
      const exclAvatarMap: Record<string, string> = {};

      allAccounts.forEach((acc) => {
        const equipped = getEquippedPerks(acc.id);

        // Name color
        if (equipped.nameColorId) {
          const perk = allPerks.find((p: Perk) => p.id === equipped.nameColorId);
          colorMap[acc.id] = perk?.value ?? null;
        } else {
          colorMap[acc.id] = null;
        }

        // Exclusive avatar
        if (equipped.avatarPerkId) {
          const perk = allPerks.find((p: Perk) => p.id === equipped.avatarPerkId);
          if (perk?.previewUrl) {
            exclAvatarMap[acc.id] = perk.previewUrl;
          }
        }
      });

      setNameColorMap(colorMap);
      setExclusiveAvatarMap(exclAvatarMap);
      setLoading(false);
    };
    load();
  }, []);

  const handleAccountClick = (account: Account) => {
    setCurrentAccount(account);
    onSelect();
  };

  const handleEditClick = (
    e: React.MouseEvent,
    accountId: string
  ) => {
    e.stopPropagation();
    const account = accounts.find((a) => a.id === accountId);
    if (account) {
      setCurrentAccount(account);
      window.REACT_APP_NAVIGATE?.('/settings');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <div
          className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2"
          style={{ borderColor: accent.hex }}
        ></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at 50% 20%, ${accent.hex}10 0%, transparent 60%)`,
        }}
      />
      <div className="relative text-center">
        <h1 className="text-5xl font-bold text-white mb-3 tracking-tight">
          Who&apos;s watching?
        </h1>
        <p className="text-gray-500 text-base mb-12">
          Select your profile to continue
        </p>

        <div className="flex flex-wrap justify-center gap-6 max-w-3xl mx-auto">
          {accounts.map((account) => {
            const exclusiveUrl = exclusiveAvatarMap[account.id];
            const avatarUrl = exclusiveUrl
              ? exclusiveUrl
              : account.avatarId
              ? avatarMap[account.avatarId] || ''
              : '';
            const nameColor = nameColorMap[account.id] ?? null;
            const isHovered = hoveredId === account.id;

            return (
              <button
                key={account.id}
                onClick={() => handleAccountClick(account)}
                onMouseEnter={() => setHoveredId(account.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="group flex flex-col items-center gap-3 cursor-pointer relative"
              >
                <div
                  className="w-36 h-36 rounded-xl overflow-visible border-4 border-transparent group-hover:scale-105 transition-all duration-200 relative"
                  style={{
                    borderColor: isHovered ? accent.hex : 'transparent',
                  }}
                >
                  <div className="w-full h-full rounded-xl overflow-hidden">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={account.displayName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ background: '#2a2a2a' }}
                      >
                        <i className="ri-user-line text-5xl text-gray-500"></i>
                      </div>
                    )}
                  </div>

                  {/* Pencil badge — bottom-right corner */}
                  <div
                    onClick={(e) => handleEditClick(e, account.id)}
                    className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center shadow-lg cursor-pointer transition-all duration-200 z-10 ${
                      isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                    }`}
                    style={{ backgroundColor: accent.hex }}
                  >
                    <i className="ri-pencil-line text-white text-sm"></i>
                  </div>
                </div>
                <div className="text-center">
                  <NameDisplay
                    value={nameColor}
                    displayName={account.displayName}
                  />
                  <p className="text-gray-600 text-xs mt-0.5">
                    @{account.username}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {accounts.length === 0 && (
          <div className="mt-8 text-gray-5

00 text-sm">
            <p>No accounts yet. Ask the admin to create one for you.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WhosWatching;
