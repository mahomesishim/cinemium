
import { useState, useEffect, useCallback } from 'react';
import Navbar from '../../components/feature/Navbar';
import ProfileViewModal from '../../components/feature/ProfileViewModal';
import {
  searchUsers,
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  cancelFriendRequest,
  removeFriend,
  getFriends,
  getIncomingRequests,
  getOutgoingRequests,
  getFriendshipStatus,
} from '../../utils/socialStorage';
import { getCurrentAccount } from '../../utils/accountStorage';
import { Account } from '../../types/user';

type Tab = 'friends' | 'requests' | 'search';

const FriendsPage = () => {
  const [activeTab, setActiveTab] = useState<Tab>('friends');
  const [currentAccount, setCurrentAccount] = useState<Account | null>(null);
  const [friends, setFriends] = useState<Account[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<
    { request: { id: string; fromAccountId: string; toAccountId: string; createdAt: number }; fromAccount: Account }[]
  >([]);
  const [outgoingRequests, setOutgoingRequests] = useState<
    { request: { id: string; fromAccountId: string; toAccountId: string; createdAt: number }; toAccount: Account }[]
  >([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Account[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(() => {
    const account = getCurrentAccount();
    setCurrentAccount(account);
    if (!account) return;

    const friendsList = getFriends(account.id) as Account[];
    setFriends(friendsList);

    const incoming = getIncomingRequests(account.id) as {
      request: { id: string; fromAccountId: string; toAccountId: string; createdAt: number };
      fromAccount: Account;
    }[];
    setIncomingRequests(incoming);

    const outgoing = getOutgoingRequests(account.id) as {
      request: { id: string; fromAccountId: string; toAccountId: string; createdAt: number };
      toAccount: Account;
    }[];
    setOutgoingRequests(outgoing);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!currentAccount || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const results = searchUsers(searchQuery, currentAccount.id) as Account[];
    setSearchResults(results);
  }, [searchQuery, currentAccount]);

  const handleSendRequest = (toAccountId: string) => {
    if (!currentAccount) return;
    const result = sendFriendRequest(currentAccount.id, toAccountId);
    if (result.success) {
      showToast('Friend request sent!');
      loadData();
      // Re-run search to update statuses
      if (currentAccount && searchQuery.trim()) {
        const results = searchUsers(searchQuery, currentAccount.id) as Account[];
        setSearchResults(results);
      }
    } else {
      showToast(result.error || 'Failed to send request', 'error');
    }
  };

  const handleAccept = (requestId: string) => {
    if (!currentAccount) return;
    const result = acceptFriendRequest(requestId, currentAccount.id);
    if (result.success) {
      showToast('Friend request accepted!');
      loadData();
    } else {
      showToast(result.error || 'Failed to accept', 'error');
    }
  };

  const handleDecline = (requestId: string) => {
    if (!currentAccount) return;
    const result = declineFriendRequest(requestId, currentAccount.id);
    if (result.success) {
      showToast('Request declined.');
      loadData();
    } else {
      showToast(result.error || 'Failed to decline', 'error');
    }
  };

  const handleCancel = (requestId: string) => {
    if (!currentAccount) return;
    const result = cancelFriendRequest(requestId, currentAccount.id);
    if (result.success) {
      showToast('Request cancelled.');
      loadData();
    } else {
      showToast(result.error || 'Failed to cancel', 'error');
    }
  };

  const handleRemoveFriend = (friendId: string) => {
    if (!currentAccount) return;
    setRemovingId(friendId);
  };

  const confirmRemove = (friendId: string) => {
    if (!currentAccount) return;
    const result = removeFriend(currentAccount.id, friendId);
    if (result.success) {
      showToast('Friend removed.');
      loadData();
    } else {
      showToast(result.error || 'Failed to remove', 'error');
    }
    setRemovingId(null);
  };

  const totalRequests = incomingRequests.length + outgoingRequests.length;

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      <Navbar />

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-20 right-6 z-50 px-5 py-3 rounded-lg shadow-xl text-sm font-medium transition-all duration-300 flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-[#1a1a1a] border border-white/10' : 'bg-[#2a1a1a] border border-red-500/30'
          }`}
        >
          <i
            className={`text-base ${toast.type === 'success' ? 'ri-checkbox-circle-line' : 'ri-error-warning-line'}`}
            style={{ color: toast.type === 'success' ? 'var(--accent)' : '#ef4444' }}
          ></i>
          {toast.message}
        </div>
      )}

      <div className="pt-24 pb-16 px-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">Friends</h1>
          <p className="text-gray-500 text-sm">Connect with other Cinemium users</p>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-8 bg-[#1a1a1a] rounded-xl p-1 w-fit">
          {(
            [
              { key: 'friends', label: 'Friends', icon: 'ri-group-line', count: friends.length },
              { key: 'requests', label: 'Requests', icon: 'ri-user-add-line', count: totalRequests },
              { key: 'search', label: 'Find People', icon: 'ri-search-line', count: 0 },
            ] as { key: Tab; label: string; icon: string; count: number }[]
          ).map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                activeTab === tab.key
                  ? 'text-white shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
              style={activeTab === tab.key ? { background: 'var(--accent)' } : {}}
            >
              <i className={tab.icon}></i>
              {tab.label}
              {tab.count > 0 && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                    activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-white/10 text-gray-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── FRIENDS TAB ── */}
        {activeTab === 'friends' && (
          <div>
            {friends.length === 0 ? (
              <EmptyState
                icon="ri-group-line"
                title="No friends yet"
                description="Search for people to add as friends and start connecting."
                actionLabel="Find People"
                onAction={() => setActiveTab('search')}
              />
            ) : (
              <div className="space-y-2">
                {friends.map(friend => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between bg-[#1a1a1a] rounded-xl px-5 py-4 border border-white/5 hover:border-white/10 transition-all"
                  >
                    <button
                      onClick={() => setViewingProfileId(friend.id)}
                      className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-opacity"
                    >
                      <AvatarInitial name={friend.displayName} color={friend.accentColor} />
                      <div>
                        <p 
                          className="text-white font-semibold text-sm"
                          style={friend.equippedNameColor ? { color: friend.equippedNameColor } : {}}
                        >
                          {friend.displayName}
                        </p>
                        <p className="text-gray-500 text-xs mt-0.5">@{friend.username}</p>
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      {removingId === friend.id ? (
                        <>
                          <span className="text-gray-400 text-xs mr-2">Remove friend?</span>
                          <button
                            onClick={() => confirmRemove(friend.id)}
                            className="px-3 py-1.5 bg-red-600/20 text-red-400 border border-red-500/30 rounded-lg text-xs font-medium hover:bg-red-600/30 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setRemovingId(null)}
                            className="px-3 py-1.5 bg-white/5 text-gray-400 border border-white/10 rounded-lg text-xs font-medium hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleRemoveFriend(friend.id)}
                          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 text-gray-400 hover:bg-red-600/20 hover:text-red-400 transition-colors cursor-pointer border border-white/5"
                          title="Remove friend"
                        >
                          <i className="ri-user-unfollow-line text-sm"></i>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── REQUESTS TAB ── */}
        {activeTab === 'requests' && (
          <div className="space-y-8">
            {/* Incoming */}
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                <i className="ri-arrow-down-circle-line"></i>
                Incoming Requests
                {incomingRequests.length > 0 && (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-bold text-white"
                    style={{ background: 'var(--accent)' }}
                  >
                    {incomingRequests.length}
                  </span>
                )}
              </h2>
              {incomingRequests.length === 0 ? (
                <div className="bg-[#1a1a1a] rounded-xl px-5 py-6 border border-white/5 text-center">
                  <p className="text-gray-600 text-sm">No incoming requests</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {incomingRequests.map(({ request, fromAccount }) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between bg-[#1a1a1a] rounded-xl px-5 py-4 border border-white/5"
                    >
                      <button
                        onClick={() => setViewingProfileId(fromAccount.id)}
                        className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <AvatarInitial name={fromAccount.displayName} color={fromAccount.accentColor} />
                        <div>
                          <p 
                            className="text-white font-semibold text-sm"
                            style={fromAccount.equippedNameColor ? { color: fromAccount.equippedNameColor } : {}}
                          >
                            {fromAccount.displayName}
                          </p>
                          <p className="text-gray-500 text-xs mt-0.5">@{fromAccount.username}</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAccept(request.id)}
                          className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap hover:opacity-90"
                          style={{ background: 'var(--accent)' }}
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleDecline(request.id)}
                          className="px-4 py-1.5 rounded-lg text-sm font-medium text-gray-400 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Outgoing */}
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                <i className="ri-arrow-up-circle-line"></i>
                Sent Requests
              </h2>
              {outgoingRequests.length === 0 ? (
                <div className="bg-[#1a1a1a] rounded-xl px-5 py-6 border border-white/5 text-center">
                  <p className="text-gray-600 text-sm">No pending sent requests</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {outgoingRequests.map(({ request, toAccount }) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between bg-[#1a1a1a] rounded-xl px-5 py-4 border border-white/5"
                    >
                      <button
                        onClick={() => setViewingProfileId(toAccount.id)}
                        className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <AvatarInitial name={toAccount.displayName} color={toAccount.accentColor} />
                        <div>
                          <p 
                            className="text-white font-semibold text-sm"
                            style={toAccount.equippedNameColor ? { color: toAccount.equippedNameColor } : {}}
                          >
                            {toAccount.displayName}
                          </p>
                          <p className="text-gray-500 text-xs mt-0.5">@{toAccount.username}</p>
                          <p className="text-gray-600 text-xs mt-0.5 flex items-center gap-1">
                            <i className="ri-time-line text-[10px]"></i>
                            Pending
                          </p>
                        </div>
                      </button>
                      <button
                        onClick={() => handleCancel(request.id)}
                        className="px-4 py-1.5 rounded-lg text-sm font-medium text-gray-400 bg-white/5 border border-white/10 hover:bg-red-600/20 hover:text-red-400 hover:border-red-500/30 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── SEARCH TAB ── */}
        {activeTab === 'search' && (
          <div>
            {/* Search Input */}
            <div className="relative mb-6">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                <i className="ri-search-line text-gray-500 text-base"></i>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by username or display name…"
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-white/20 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-500 hover:text-white transition-colors cursor-pointer"
                >
                  <i className="ri-close-line text-base"></i>
                </button>
              )}
            </div>

            {/* Results */}
            {!searchQuery.trim() ? (
              <EmptyState
                icon="ri-user-search-line"
                title="Search for people"
                description="Type a username or display name to find people on Cinemium."
              />
            ) : searchResults.length === 0 ? (
              <EmptyState
                icon="ri-user-unfollow-line"
                title="No users found"
                description={`No results for "${searchQuery}". Try a different name.`}
              />
            ) : (
              <div className="space-y-2">
                {searchResults.map(user => {
                  const status = currentAccount
                    ? getFriendshipStatus(currentAccount.id, user.id)
                    : 'none';
                  return (
                    <SearchResultCard
                      key={user.id}
                      user={user}
                      status={status}
                      onSendRequest={() => handleSendRequest(user.id)}
                      onViewProfile={() => setViewingProfileId(user.id)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Profile View Modal */}
      {viewingProfileId && (
        <ProfileViewModal
          accountId={viewingProfileId}
          onClose={() => setViewingProfileId(null)}
        />
      )}
    </div>
  );
};

/* ── Sub-components ── */

const AvatarInitial = ({ name, color }: { name: string; color?: string }) => (
  <div
    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
    style={{ background: color || 'var(--accent)' }}
  >
    {name.charAt(0).toUpperCase()}
  </div>
);

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState = ({ icon, title, description, actionLabel, onAction }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div
      className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 opacity-30"
      style={{ background: 'var(--accent)' }}
    >
      <i className={`${icon} text-3xl text-white`}></i>
    </div>
    <p className="text-white font-semibold text-base mb-1">{title}</p>
    <p className="text-gray-600 text-sm max-w-xs">{description}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="mt-5 px-5 py-2 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 cursor-pointer whitespace-nowrap"
        style={{ background: 'var(--accent)' }}
      >
        {actionLabel}
      </button>
    )}
  </div>
);

interface SearchResultCardProps {
  user: Account;
  status: 'friends' | 'request_sent' | 'request_received' | 'none';
  onSendRequest: () => void;
  onViewProfile: () => void;
}

const SearchResultCard = ({ user, status, onSendRequest, onViewProfile }: SearchResultCardProps) => (
  <div className="flex items-center justify-between bg-[#1a1a1a] rounded-xl px-5 py-4 border border-white/5 hover:border-white/10 transition-all">
    <button
      onClick={onViewProfile}
      className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-opacity"
    >
      <AvatarInitial name={user.displayName} color={user.accentColor} />
      <div>
        <p 
          className="text-white font-semibold text-sm"
          style={user.equippedNameColor ? { color: user.equippedNameColor } : {}}
        >
          {user.displayName}
        </p>
        <p className="text-gray-500 text-xs mt-0.5">@{user.username}</p>
      </div>
    </button>
    <div>
      {status === 'friends' && (
        <span className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-400">
          <i className="ri-user-follow-line"></i>
          Friends
        </span>
      )}
      {status === 'request_sent' && (
        <span className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-400">
          <i className="ri-time-line"></i>
          Request Sent
        </span>
      )}
      {status === 'request_received' && (
        <span className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border text-white" style={{ background: 'var(--accent)', borderColor: 'var(--accent)' }}>
          <i className="ri-user-add-line"></i>
          Respond
        </span>
      )}
      {status === 'none' && (
        <button
          onClick={onSendRequest}
          className="flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 rounded-lg text-white transition-all hover:opacity-90 cursor-pointer whitespace-nowrap"
          style={{ background: 'var(--accent)' }}
        >
          <i className="ri-user-add-line"></i>
          Add Friend
        </button>
      )}
    </div>
  </div>
);

export default FriendsPage;
