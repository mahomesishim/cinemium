import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../../components/feature/Navbar';
import { getCurrentAccount, getAccountByUsername } from '../../utils/accountStorage';
import { getAvatars } from '../../utils/avatarStorage';
import { getFriends, sendFriendRequest, getIncomingRequests, getOutgoingRequests } from '../../utils/socialStorage';
import { getEquippedPerks, getShopPerks } from '../../utils/shopStorage';
import { Account } from '../../types/user';
import { Perk } from '../../types/uranium';
import EditProfileModal from '../../components/feature/EditProfileModal';

const ProfilePage = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const [currentAccount, setCurrentAccount] = useState<Account | null>(null);
  const [profileAccount, setProfileAccount] = useState<Account | null>(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [nameColorValue, setNameColorValue] = useState<string | null>(null);
  const [friendsCount, setFriendsCount] = useState(0);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [isFriend, setIsFriend] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [requestReceived, setRequestReceived] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, [username]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const current = getCurrentAccount();
      setCurrentAccount(current);

      if (!username) {
        navigate('/');
        return;
      }

      const profile = getAccountByUsername(username);
      if (!profile) {
        navigate('/');
        return;
      }

      setProfileAccount(profile);
      setIsOwnProfile(current?.id === profile.id);

      // Load avatar
      if (profile.avatarId) {
        const pictures = await getAvatars();
        const avatar = pictures.find(p => p.id === profile.avatarId);
        setAvatarUrl(avatar?.url ?? '');
      } else {
        setAvatarUrl('');
      }

      // Load name color
      const equipped = getEquippedPerks(profile.id);
      if (equipped.nameColorId) {
        const allPerks = getShopPerks();
        const perk = allPerks.find((p: Perk) => p.id === equipped.nameColorId);
        setNameColorValue(perk?.value ?? null);
      } else {
        setNameColorValue(null);
      }

      // Load friends count
      const friends = getFriends(profile.id);
      setFriendsCount(friends.length);

      // Check relationship status
      if (current && current.id !== profile.id) {
        const friends = getFriends(current.id);
        setIsFriend(friends.some(f => f.id === profile.id));

        const outgoing = getOutgoingRequests(current.id);
        setRequestSent(outgoing.some(r => r.toUserId === profile.id));

        const incoming = getIncomingRequests(current.id);
        setRequestReceived(incoming.some(r => r.fromUserId === profile.id));
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = () => {
    if (!currentAccount || !profileAccount) return;
    sendFriendRequest(currentAccount.id, profileAccount.id);
    setRequestSent(true);
  };

  const handleMessage = () => {
    if (!profileAccount) return;
    navigate(`/messages?user=${profileAccount.id}`);
  };

  const handleEditProfileSave = () => {
    setShowEditProfile(false);
    loadProfile();
  };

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414]">
        <Navbar />
        <div className="pt-24 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2" style={{ borderColor: 'var(--accent)' }}></div>
        </div>
      </div>
    );
  }

  if (!profileAccount) {
    return null;
  }

  const joinDate = new Date(profileAccount.createdAt || Date.now()).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar />
      
      <div className="pt-24 pb-16 px-8">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <div className="bg-[#1a1a1a] rounded-2xl border border-gray-800 overflow-hidden">
            {/* Cover gradient */}
            <div 
              className="h-32 relative"
              style={{ 
                background: `linear-gradient(135deg, var(--accent), ${profileAccount.accentColor || 'var(--accent)'})`,
                opacity: 0.3
              }}
            ></div>

            {/* Profile content */}
            <div className="px-8 pb-8 -mt-16 relative">
              {/* Avatar */}
              <div className="mb-6">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={profileAccount.displayName}
                    className="w-32 h-32 rounded-2xl object-cover border-4 border-[#1a1a1a] shadow-2xl"
                  />
                ) : (
                  <div className="w-32 h-32 bg-gray-700 rounded-2xl flex items-center justify-center border-4 border-[#1a1a1a] shadow-2xl">
                    <i className="ri-user-line text-white text-5xl"></i>
                  </div>
                )}
              </div>

              {/* Name and username */}
              <div className="mb-6">
                <NameDisplay 
                  name={profileAccount.displayName} 
                  className="text-3xl font-bold block mb-1"
                />
                <p className="text-gray-400 text-base">@{profileAccount.username}</p>
                {profileAccount.role === 'admin' && (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10">
                    <i className="ri-shield-user-line text-sm" style={{ color: 'var(--accent)' }}></i>
                    <span className="text-sm font-medium" style={{ color: 'var(--accent)' }}>Admin</span>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 mb-6 pb-6 border-b border-gray-800">
                <div>
                  <p className="text-2xl font-bold text-white">{friendsCount}</p>
                  <p className="text-gray-400 text-sm">Friends</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Joined</p>
                  <p className="text-white text-base font-medium">{joinDate}</p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-3">
                {isOwnProfile ? (
                  <button
                    onClick={() => setShowEditProfile(true)}
                    className="px-6 py-2.5 rounded-lg font-semibold text-white text-sm transition-all hover:opacity-90 cursor-pointer whitespace-nowrap flex items-center gap-2"
                    style={{ background: 'var(--accent)' }}
                  >
                    <i className="ri-edit-line text-base"></i>
                    Edit Profile
                  </button>
                ) : (
                  <>
                    {isFriend ? (
                      <button
                        onClick={handleMessage}
                        className="px-6 py-2.5 rounded-lg font-semibold text-white text-sm transition-all hover:opacity-90 cursor-pointer whitespace-nowrap flex items-center gap-2"
                        style={{ background: 'var(--accent)' }}
                      >
                        <i className="ri-chat-3-line text-base"></i>
                        Message
                      </button>
                    ) : requestSent ? (
                      <button
                        disabled
                        className="px-6 py-2.5 rounded-lg font-semibold text-gray-400 text-sm bg-white/5 border border-gray-700 cursor-not-allowed whitespace-nowrap flex items-center gap-2"
                      >
                        <i className="ri-time-line text-base"></i>
                        Request Sent
                      </button>
                    ) : requestReceived ? (
                      <button
                        onClick={() => navigate('/friends')}
                        className="px-6 py-2.5 rounded-lg font-semibold text-white text-sm transition-all hover:opacity-90 cursor-pointer whitespace-nowrap flex items-center gap-2"
                        style={{ background: 'var(--accent)' }}
                      >
                        <i className="ri-user-add-line text-base"></i>
                        Accept Request
                      </button>
                    ) : (
                      <button
                        onClick={handleSendRequest}
                        className="px-6 py-2.5 rounded-lg font-semibold text-white text-sm transition-all hover:opacity-90 cursor-pointer whitespace-nowrap flex items-center gap-2"
                        style={{ background: 'var(--accent)' }}
                      >
                        <i className="ri-user-add-line text-base"></i>
                        Add Friend
                      </button>
                    )}
                    
                    {isFriend && (
                      <button
                        onClick={() => navigate('/friends')}
                        className="px-6 py-2.5 rounded-lg font-semibold text-gray-300 text-sm bg-white/5 border border-gray-700 hover:bg-white/10 transition-all cursor-pointer whitespace-nowrap flex items-center gap-2"
                      >
                        <i className="ri-user-line text-base"></i>
                        Friends
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditProfile && (
        <EditProfileModal onClose={() => setShowEditProfile(false)} onSave={handleEditProfileSave} />
      )}
    </div>
  );
};

export default ProfilePage;
