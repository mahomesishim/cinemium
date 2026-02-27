import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../../utils/auth';
import { getAvatars } from '../../utils/avatarStorage';
import EditProfileModal from './EditProfileModal';
import { getCurrentAccount, logoutAccount } from '../../utils/accountStorage';
import { getIncomingRequests } from '../../utils/socialStorage';
import { getTotalUnreadCount } from '../../utils/chatStorage';
import { getUraniumBalance, canClaimDaily, claimDailyUranium } from '../../utils/uraniumStorage';
import { getEquippedPerks, getShopPerks } from '../../utils/shopStorage';
import { Account } from '../../types/user';
import { Perk } from '../../types/uranium';

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [currentAccount, setCurrentAccount] = useState<Account | null>(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [pendingRequests, setPendingRequests] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [uraniumBalance, setUraniumBalance] = useState(0);
  const [canClaim, setCanClaim] = useState(false);
  const [showClaimSuccess, setShowClaimSuccess] = useState(false);
  const [nameColorValue, setNameColorValue] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const loadProfile = async () => {
    try {
      const account = getCurrentAccount();
      setCurrentAccount(account);

      if (account?.avatarId) {
        const pictures = await getAvatars();
        const avatar = pictures.find(p => p.id === account.avatarId);
        setAvatarUrl(avatar?.url ?? '');
      } else {
        setAvatarUrl('');
      }

      if (account) {
        const incoming = getIncomingRequests(account.id);
        setPendingRequests(incoming.length);
        setUnreadMessages(getTotalUnreadCount(account.id));
        
        // Load Uranium balance
        const balance = getUraniumBalance(account.id);
        setUraniumBalance(balance.balance);
        setCanClaim(canClaimDaily(account.id));

        // Load equipped name color
        const equipped = getEquippedPerks(account.id);
        if (equipped.nameColorId) {
          const allPerks = getShopPerks();
          const perk = allPerks.find((p: Perk) => p.id === equipped.nameColorId);
          setNameColorValue(perk?.value ?? null);
        } else {
          setNameColorValue(null);
        }
      }
    } catch (error) {
      console.error('Failed to load account:', error);
      setCurrentAccount(null);
      setAvatarUrl('');
      setNameColorValue(null);
    }
  };

  useEffect(() => {
    loadProfile();
    // Poll for unread counts and uranium every 5 seconds
    const interval = setInterval(() => {
      const account = getCurrentAccount();
      if (account) {
        const incoming = getIncomingRequests(account.id);
        setPendingRequests(incoming.length);
        setUnreadMessages(getTotalUnreadCount(account.id));
        
        const balance = getUraniumBalance(account.id);
        setUraniumBalance(balance.balance);
        setCanClaim(canClaimDaily(account.id));
      }
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 0);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignOut = () => {
    try {
      logout();
      logoutAccount();
      window.location.reload();
    } catch (error) {
      console.error('Error during sign out:', error);
    }
  };

  const handleEditProfileSave = () => {
    setShowEditProfile(false);
    loadProfile();
  };

  const handleClaimUranium = () => {
    if (!currentAccount || !canClaim) return;
    
    const result = claimDailyUranium(currentAccount.id);
    if (result.success && result.balance) {
      setUraniumBalance(result.balance.balance);
      setCanClaim(false);
      setShowClaimSuccess(true);
      setTimeout(() => setShowClaimSuccess(false), 3000);
    }
  };

  const isActive = (path: string) => location.pathname === path;
  const isAdmin = currentAccount?.role === 'admin';

  // Name display component
  const NameDisplay = ({ name, className = '' }: { name: string; className?: string }) => {
    if (!nameColorValue) {
      return <span className={className}>{name}</span>;
    }
    if (nameColorValue === 'rainbow') {
      return <span className={`rainbow-text ${className}`}>{name}</span>;
    }
    if (nameColorValue.startsWith('gradient:')) {
      const gradient = nameColorValue.replace('gradient:', '');
      return (
        <span
          className={className}
          style={{
            background: gradient,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {name}
        </span>
      );
    }
    return (
      <span className={className} style={{ color: nameColorValue, textShadow: `0 0 16px ${nameColorValue}40` }}>
        {name}
      </span>
    );
  };

  return (
    <>
      <nav
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          isScrolled ? 'bg-[#141414]' : 'bg-gradient-to-b from-black/80 to-transparent'
        }`}
      >
        <div className="px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded flex items-center justify-center" style={{ background: 'var(--accent)' }}>
                <i className="ri-play-fill text-white text-xl"></i>
              </div>
              <span className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                Cinemium
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-6">
              <Link
                to="/"
                className={`text-sm transition-colors whitespace-nowrap ${isActive('/') ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`}
              >
                Home
              </Link>
              <Link
                to="/browse"
                className={`text-sm transition-colors whitespace-nowrap ${isActive('/browse') ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`}
              >
                Browse
              </Link>
              <Link
                to="/friends"
                className={`text-sm transition-colors relative flex items-center gap-1.5 whitespace-nowrap ${isActive('/friends') ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`}
              >
                Friends
                {pendingRequests > 0 && (
                  <span
                    className="text-[10px] font-bold text-white w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--accent)' }}
                  >
                    {pendingRequests}
                  </span>
                )}
              </Link>
              <Link
                to="/messages"
                className={`text-sm transition-colors relative flex items-center gap-1.5 whitespace-nowrap ${isActive('/messages') ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`}
              >
                Messages
                {unreadMessages > 0 && (
                  <span
                    className="text-[10px] font-bold text-white w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--accent)' }}
                  >
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </Link>
              <Link
                to="/shop"
                className={`text-sm transition-colors flex items-center gap-1.5 whitespace-nowrap ${isActive('/shop') ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`}
              >
                <i className="ri-store-2-line text-sm"></i>
                Shop
              </Link>
              {isAdmin && (
                <Link
                  to="/manage-content"
                  className={`text-sm transition-colors whitespace-nowrap ${isActive('/manage-content') ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`}
                >
                  Manage Content
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Uranium Balance Display */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 backdrop-blur-sm border border-white/10">
              <div 
                className="w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300"
                style={{ 
                  background: `linear-gradient(135deg, var(--accent), ${currentAccount?.accentColor || 'var(--accent)'})`,
                  boxShadow: `0 0 12px ${currentAccount?.accentColor || 'var(--accent)'}40`
                }}
              >
                <i className="ri-flashlight-fill text-white text-xs"></i>
              </div>
              <span className="text-white text-sm font-semibold tabular-nums">
                {uraniumBalance.toLocaleString()}
              </span>
              {canClaim && (
                <button
                  onClick={handleClaimUranium}
                  className="ml-1 px-2 py-0.5 rounded text-[10px] font-bold text-white whitespace-nowrap transition-all hover:scale-105 cursor-pointer"
                  style={{ background: 'var(--accent)' }}
                >
                  +250
                </button>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={currentAccount?.displayName || 'Profile'}
                    className="w-9 h-9 rounded object-cover"
                  />
                ) : (
                  <div className="w-9 h-9 bg-gray-700 rounded flex items-center justify-center">
                    <i className="ri-user-line text-white text-lg"></i>
                  </div>
                )}
                <NameDisplay 
                  name={currentAccount?.displayName || 'User'} 
                  className="text-sm font-medium hidden sm:block"
                />
                <i
                  className={`ri-arrow-down-s-line text-white transition-transform ${showProfileMenu ? 'rotate-180' : ''}`}
                ></i>
              </button>

              {showProfileMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowProfileMenu(false)}></div>

                  <div className="absolute right-0 top-full mt-2 w-52 bg-[#1a1a1a] border border-gray-800 rounded-md shadow-xl z-50 overflow-hidden">
                    <div className="p-3 border-b border-gray-800">
                      <NameDisplay 
                        name={currentAccount?.displayName || 'User'} 
                        className="text-sm font-medium truncate block"
                      />
                      <p className="text-gray-500 text-xs mt-0.5">@{currentAccount?.username}</p>
                      {isAdmin && (
                        <p className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--accent)' }}>
                          <i className="ri-shield-user-line text-[10px]"></i>
                          Admin
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => { setShowProfileMenu(false); setShowEditProfile(true); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5 transition-colors flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <i className="ri-edit-line text-base"></i>
                      Edit Profile
                    </button>

                    <button
                      onClick={() => { setShowProfileMenu(false); navigate(`/profile/${currentAccount?.username}`); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5 transition-colors flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <i className="ri-user-line text-base"></i>
                      View Profile
                    </button>

                    <button
                      onClick={() => { setShowProfileMenu(false); navigate('/friends'); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5 transition-colors flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <i className="ri-group-line text-base"></i>
                      Friends
                      {pendingRequests > 0 && (
                        <span
                          className="ml-auto text-[10px] font-bold text-white w-4 h-4 rounded-full flex items-center justify-center"
                          style={{ background: 'var(--accent)' }}
                        >
                          {pendingRequests}
                        </span>
                      )}
                    </button>

                    <button
                      onClick={() => { setShowProfileMenu(false); navigate('/messages'); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5 transition-colors flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <i className="ri-chat-3-line text-base"></i>
                      Messages
                      {unreadMessages > 0 && (
                        <span
                          className="ml-auto text-[10px] font-bold text-white w-4 h-4 rounded-full flex items-center justify-center"
                          style={{ background: 'var(--accent)' }}
                        >
                          {unreadMessages > 9 ? '9+' : unreadMessages}
                        </span>
                      )}
                    </button>

                    <button
                      onClick={() => { setShowProfileMenu(false); navigate('/shop'); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5 transition-colors flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <i className="ri-store-2-line text-base"></i>
                      Uranium Shop
                    </button>

                    <button
                      onClick={() => { setShowProfileMenu(false); navigate('/settings'); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5 transition-colors flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <i className="ri-settings-3-line text-base"></i>
                      Settings
                    </button>

                    <div className="border-t border-gray-800">
                      <button
                        onClick={handleSignOut}
                        className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5 transition-colors flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                      >
                        <i className="ri-logout-box-line text-base"></i>
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Daily Claim Success Toast */}
      {showClaimSuccess && (
        <div className="fixed top-20 right-8 z-[60] animate-[slideInRight_0.3s_ease-out]">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-lg px-4 py-3 shadow-2xl flex items-center gap-3">
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ 
                background: `linear-gradient(135deg, var(--accent), ${currentAccount?.accentColor || 'var(--accent)'})`,
                boxShadow: `0 0 16px ${currentAccount?.accentColor || 'var(--accent)'}60`
              }}
            >
              <i className="ri-flashlight-fill text-white text-lg"></i>
            </div>
            <div>
              <p className="text-white text-sm font-semibold">+250 Uranium claimed!</p>
              <p className="text-gray-400 text-xs">Come back tomorrow for more</p>
            </div>
          </div>
        </div>
      )}

      {showEditProfile && (
        <EditProfileModal onClose={() => setShowEditProfile(false)} onSave={handleEditProfileSave} />
      )}
    </>
  );
};

export default Navbar;
