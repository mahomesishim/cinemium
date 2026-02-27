
import { useEffect, useState } from 'react';
import { Account } from '../../types/user';
import { getAccountById } from '../../utils/accountStorage';
import { getAvatars } from '../../utils/avatarStorage';
import { getUraniumBalance } from '../../utils/uraniumStorage';
import { getEquippedPerks, getShopPerks, getPurchasedPerks } from '../../utils/shopStorage';
import { Perk } from '../../types/uranium';

interface Props {
  accountId: string;
  onClose: () => void;
}

function NameDisplay({ value, displayName }: { value: string | null; displayName: string }) {
  if (!value) {
    return <span className="text-2xl font-bold text-white">{displayName}</span>;
  }
  if (value === 'rainbow') {
    return <span className="text-2xl font-bold rainbow-text">{displayName}</span>;
  }
  if (value.startsWith('gradient:')) {
    const gradient = value.replace('gradient:', '');
    return (
      <span
        className="text-2xl font-bold"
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
    <span className="text-2xl font-bold" style={{ color: value, textShadow: `0 0 16px ${value}40` }}>
      {displayName}
    </span>
  );
}

const ProfileViewModal = ({ accountId, onClose }: Props) => {
  const [account, setAccount] = useState<Account | null>(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uraniumBalance, setUraniumBalance] = useState(0);
  const [nameColorValue, setNameColorValue] = useState<string | null>(null);
  const [purchasedCount, setPurchasedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      const acc = getAccountById(accountId);
      setAccount(acc);

      if (acc) {
        const balance = getUraniumBalance(acc.id);
        setUraniumBalance(balance.balance);

        const purchased = getPurchasedPerks(acc.id);
        setPurchasedCount(purchased.length);

        const equipped = getEquippedPerks(acc.id);
        const allPerks = getShopPerks();

        // Name color
        if (equipped.nameColorId) {
          const perk = allPerks.find((p: Perk) => p.id === equipped.nameColorId);
          setNameColorValue(perk?.value ?? null);
        }

        // Avatar – check exclusive first
        if (equipped.avatarPerkId) {
          const perk = allPerks.find((p: Perk) => p.id === equipped.avatarPerkId);
          if (perk?.previewUrl) {
            setAvatarUrl(perk.previewUrl);
          }
        } else if (acc.avatarId) {
          try {
            const avatars = await getAvatars();
            const avatar = avatars.find(a => a.id === acc.avatarId);
            setAvatarUrl(avatar?.url || '');
          } catch (err) {
            console.error('Failed to load avatar:', err);
          }
        }
      }
      setLoading(false);
    };

    loadProfile();
  }, [accountId]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div
          className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2"
          style={{ borderColor: 'var(--accent)' }}
        ></div>
      </div>
    );
  }

  if (!account) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="fixed inset-0" onClick={onClose}></div>

      <div className="relative bg-[#1a1a1a] rounded-2xl border border-white/10 w-full max-w-md overflow-hidden shadow-2xl">
        {/* Header with gradient */}
        <div
          className="relative h-32 flex items-end justify-center pb-16"
          style={{
            background: `linear-gradient(135deg, ${account.accentColor}40, ${account.accentColor}20)`,
          }}
        >
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
            <div
              className="w-24 h-24 rounded-full border-4 overflow-hidden"
              style={{ borderColor: account.accentColor }}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={account.displayName} className="w-full h-full object-cover object-top" />
              ) : (
                <div className="w-full h-full bg-[#2a2a2a] flex items-center justify-center">
                  <i className="ri-user-line text-4xl text-gray-500"></i>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        <div className="px-6 pt-16 pb-6">
          <div className="text-center mb-6">
            <NameDisplay value={nameColorValue} displayName={account.displayName} />
            <p className="text-gray-500 text-sm mt-1">@{account.username}</p>
            {account.role === 'admin' && (
              <div className="flex items-center justify-center gap-1.5 mt-2">
                <div
                  className="px-3 py-1 rounded-full text-xs font-bold text-white flex items-center gap-1.5"
                  style={{ background: account.accentColor }}
                >
                  <i className="ri-shield-user-line text-xs"></i>
                  Admin
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-[#0f0f0f] rounded-xl p-4 border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${account.accentColor}, ${account.accentColor}dd)`,
                    boxShadow: `0 0 12px ${account.accentColor}40`,
                  }}
                >
                  <i className="ri-flashlight-fill text-white text-xs"></i>
                </div>
                <span className="text-gray-500 text-xs font-medium">Uranium</span>
              </div>
              <p className="text-white text-xl font-bold tabular-nums">
                {uraniumBalance.toLocaleString()}
              </p>
            </div>

            <div className="bg-[#0f0f0f] rounded-xl p-4 border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center"
                  style={{ background: account.accentColor }}
                >
                  <i className="ri-group-line text-white text-xs"></i>
                </div>
                <span className="text-gray-5 00 text-xs font-medium">Friends</span>
                {/* Fixed typo in class name */}
                <span className="text-gray-500 text-xs font-medium">Friends</span>
              </div>
              <p className="text-white text-xl font-bold tabular-nums">
                {account.friends.length}
              </p>
            </div>

            <div className="bg-[#0f0f0f] rounded-xl p-4 border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center"
                  style={{ background: '#F59E0B' }}
                >
                  <i className="ri-vip-crown-fill text-white text-xs"></i>
                </div>
                <span className="text-gray-500 text-xs font-medium">Perks</span>
              </div>
              <p className="text-white text-xl font-bold tabular-nums">
                {purchasedCount}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-600">
            <span>Accent Color</span>
            <div
              className="w-5 h-5 rounded-full border-2 border-white/20"
              style={{ background: account.accentColor }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileViewModal;
