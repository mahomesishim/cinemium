
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/feature/Navbar';
import { Perk } from '../../types/uranium';
import {
  getUraniumBalance,
  canClaimDaily,
  claimDailyUranium,
} from '../../utils/uraniumStorage';
import {
  getShopPerks,
  getPurchasedPerks,
  getEquippedPerks,
  equipNameColor,
  equipAvatarPerk,
} from '../../utils/shopStorage';
import { getCurrentAccount } from '../../utils/accountStorage';
import { Account } from '../../types/user';
import PurchaseModal from './components/PurchaseModal';
import AvatarCard from './components/AvatarCard';
import NameColorCard from './components/NameColorCard';

type ShopTab = 'avatars' | 'nameColors';

const ShopPage = () => {
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null>(null);
  const [balance, setBalance] = useState(0);
  const [canClaim, setCanClaim] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<ShopTab>('avatars');
  const [allPerks, setAllPerks] = useState<Perk[]>([]);
  const [purchasedIds, setPurchasedIds] = useState<string[]>([]);
  const [equippedNameColorId, setEquippedNameColorId] = useState<string | null>(null);
  const [equippedAvatarPerkId, setEquippedAvatarPerkId] = useState<string | null>(null);
  const [purchaseTarget, setPurchaseTarget] = useState<Perk | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Show a temporary toast message
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Load all required data for the shop page
  const loadData = useCallback(() => {
    try {
      const acc = getCurrentAccount();
      if (!acc) {
        navigate('/login');
        return;
      }
      setAccount(acc);

      const bal = getUraniumBalance(acc.id);
      setBalance(bal.balance);
      setCanClaim(canClaimDaily(acc.id));

      const perks = getShopPerks();
      setAllPerks(perks);

      const purchased = getPurchasedPerks(acc.id);
      setPurchasedIds(purchased);

      const equipped = getEquippedPerks(acc.id);
      setEquippedNameColorId(equipped.nameColorId);
      setEquippedAvatarPerkId(equipped.avatarPerkId);
    } catch (error) {
      console.error('Failed to load shop data:', error);
      showToast('An error occurred while loading data.');
    }
  }, [navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle daily uranium claim
  const handleClaimDaily = () => {
    if (!account || !canClaim) return;
    try {
      const result = claimDailyUranium(account.id);
      if (result.success && result.balance) {
        setBalance(result.balance.balance);
        setCanClaim(false);
        setClaimSuccess(true);
        setTimeout(() => setClaimSuccess(false), 3000);
      } else {
        showToast('Failed to claim daily uranium.');
      }
    } catch (error) {
      console.error('Claim daily error:', error);
      showToast('An unexpected error occurred.');
    }
  };

  // After a successful purchase, refresh data and notify the user
  const handlePurchaseSuccess = (perkId: string) => {
    setPurchaseTarget(null);
    loadData();
    showToast('Item unlocked! You can now equip it.');
  };

  // Equip / unequip name color
  const handleEquipNameColor = (perkId: string) => {
    if (!account) return;
    try {
      equipNameColor(account.id, perkId);
      setEquippedNameColorId(perkId);
      showToast('Name color equipped!');
    } catch (error) {
      console.error('Equip name color error:', error);
      showToast('Failed to equip name color.');
    }
  };

  const handleUnequipNameColor = () => {
    if (!account) return;
    try {
      equipNameColor(account.id, null);
      setEquippedNameColorId(null);
      showToast('Name color removed.');
    } catch (error) {
      console.error('Unequip name color error:', error);
      showToast('Failed to remove name color.');
    }
  };

  // Equip / unequip avatar perk
  const handleEquipAvatar = (perkId: string) => {
    if (!account) return;
    try {
      equipAvatarPerk(account.id, perkId);
      setEquippedAvatarPerkId(perkId);
      showToast('Avatar equipped!');
    } catch (error) {
      console.error('Equip avatar error:', error);
      showToast('Failed to equip avatar.');
    }
  };

  const handleUnequipAvatar = () => {
    if (!account) return;
    try {
      equipAvatarPerk(account.id, null);
      setEquippedAvatarPerkId(null);
      showToast('Avatar unequipped.');
    } catch (error) {
      console.error('Unequip avatar error:', error);
      showToast('Failed to unequip avatar.');
    }
  };

  // Separate perks by type for rendering
  const exclusiveAvatars = allPerks.filter((p) => p.type === 'exclusiveAvatar');
  const nameColors = allPerks.filter((p) => p.type === 'nameColor');

  return (
    <div className="min-h-screen" style={{ background: '#0d0d0f' }}>
      <Navbar />

      {/* Toast */}
      {toast && (
        <div className="fixed top-24 right-8 z-[200] px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-medium flex items-center gap-2 bg-[#1a1a1a] border border-white/10 animate-[slideInRight_0.3s_ease-out]">
          <i className="ri-check-circle-line text-green-400"></i>
          {toast}
        </div>
      )}

      {/* Claim success toast */}
      {claimSuccess && (
        <div className="fixed top-24 right-8 z-[200] px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-medium flex items-center gap-3 bg-[#1a1a1a] border border-white/10 animate-[slideInRight_0.3s_ease-out]">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--accent)', boxShadow: '0 0 16px var(--accent)60' }}
          >
            <i className="ri-flashlight-fill text-white"></i>
          </div>
          <div>
            <p className="font-semibold">+250 Uranium claimed!</p>
            <p className="text-gray-400 text-xs">Come back tomorrow for more</p>
          </div>
        </div>
      )}

      <div className="pt-24 pb-20 px-8 max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
                  boxShadow: '0 0 24px var(--accent)40',
                }}
              >
                <i className="ri-store-2-line text-white text-xl"></i>
              </div>
              <h1 className="text-3xl font-bold text-white">Uranium Shop</h1>
            </div>
            <p className="text-gray-500 text-sm">
              Spend your Uranium on exclusive profile pictures and name tag colors
            </p>
          </div>

          {/* Balance + Claim */}
          <div
            className="flex items-center gap-4 px-5 py-3 rounded-2xl"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
                  boxShadow: '0 0 20px var(--accent)50',
                }}
              >
                <i className="ri-flashlight-fill text-white text-base"></i>
              </div>
              <div>
                <p className="text-white text-xl font-bold tabular-nums leading-none">
                  {balance.toLocaleString()}
                </p>
                <p className="text-gray-500 text-xs">Uranium</p>
              </div>
            </div>

            {canClaim && (
              <button
                onClick={handleClaimDaily}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-semibold transition-all cursor-pointer whitespace-nowrap hover:opacity-90 active:scale-[0.97]"
                style={{
                  background: 'var(--accent)',
                  boxShadow: '0 0 16px var(--accent)40',
                }}
              >
                <i className="ri-gift-line text-sm"></i>
                Claim +250
              </button>
            )}
          </div>
        </div>

        {/* How to earn banner */}
        <div
          className="flex items-center gap-4 px-5 py-4 rounded-2xl mb-8"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
            <i className="ri-information-line text-2xl" style={{ color: 'var(--accent)' }}></i>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-1">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <i className="ri-play-circle-line" style={{ color: 'var(--accent)' }}></i>
              <span>
                Earn <strong className="text-white">10 Uranium</strong> per minute watched
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <i className="ri-calendar-check-line" style={{ color: 'var(--accent)' }}></i>
              <span>
                Claim <strong className="text-white">250 free Uranium</strong> every day
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <i className="ri-shield-check-line" style={{ color: 'var(--accent)' }}></i>
              <span>
                Must <strong className="text-white">actually watch</strong> — skipping doesn&apos;t count
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div
          className="flex items-center gap-1 p-1 rounded-xl mb-8 w-fit"
          style={{ background: 'rgba(255,255,255,0.05)' }}
        >
          <button
            onClick={() => setActiveTab('avatars')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'avatars' ? 'text-white' : 'text-gray-500 hover:text-gray-300'
            }`}
            style={activeTab === 'avatars' ? { background: 'var(--accent)' } : {}}
          >
            <i className="ri-user-star-line"></i>
            Exclusive Avatars
            {exclusiveAvatars.length > 0 && (
              <span className="text-xs opacity-70">({exclusiveAvatars.length})</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('nameColors')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'nameColors' ? 'text-white' : 'text-gray-500 hover:text-gray-300'
            }`}
            style={activeTab === 'nameColors' ? { background: 'var(--accent)' } : {}}
          >
            <i className="ri-palette-line"></i>
            Name Tag Colors
            <span className="text-xs opacity-70">({nameColors.length})</span>
          </button>
        </div>

        {/* Exclusive Avatars */}
        {activeTab === 'avatars' && (
          <div>
            <div className="mb-6">
              <h2 className="text-white text-xl font-bold mb-1">Exclusive Avatars</h2>
              <p className="text-gray-500 text-sm">
                Unlock premium profile pictures that stand out from the crowd
              </p>
            </div>

            {exclusiveAvatars.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center py-24 rounded-2xl"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px dashed rgba(255,255,255,0.08)',
                }}
              >
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                  <i className="ri-image-add-line text-3xl text-gray-600"></i>
                </div>
                <p className="text-gray-400 font-semibold mb-1">No exclusive avatars yet</p>
                <p className="text-gray-600 text-sm">
                  Admins can add exclusive avatars in Manage Content
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {exclusiveAvatars.map((perk) => (
                  <AvatarCard
                    key={perk.id}
                    perk={perk}
                    purchased={purchasedIds.includes(perk.id)}
                    equipped={equippedAvatarPerkId === perk.id}
                    onPurchase={setPurchaseTarget}
                    onEquip={handleEquipAvatar}
                    onUnequip={handleUnequipAvatar}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Name Tag Colors */}
        {activeTab === 'nameColors' && (
          <div>
            <div className="mb-6">
              <h2 className="text-white text-xl font-bold mb-1">Name Tag Colors</h2>
              <p className="text-gray-500 text-sm">
                Customize your display name color across the platform — in Who&apos;s Watching,
                messages, and profiles
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {nameColors.map((perk) => (
                <NameColorCard
                  key={perk.id}
                  perk={perk}
                  purchased={purchasedIds.includes(perk.id)}
                  equipped={equippedNameColorId === perk.id}
                  displayName={account?.displayName || 'YourName'}
                  onPurchase={setPurchaseTarget}
                  onEquip={handleEquipNameColor}
                  onUnequip={handleUnequipNameColor}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Purchase Modal */}
      {purchaseTarget && account && (
        <PurchaseModal
          perk={purchaseTarget}
          accountId={account.id}
          onClose={() => setPurchaseTarget(null)}
          onSuccess={handlePurchaseSuccess}
        />
      )}
    </div>
  );
};

export default ShopPage;
