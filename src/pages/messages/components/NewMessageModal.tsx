
import { useState, useEffect } from 'react';
import { getFriends } from '../../../utils/socialStorage';
import { getCurrentAccount } from '../../../utils/accountStorage';
import {
  getOrCreateDM,
  createGroupConversation,
} from '../../../utils/chatStorage';
import { Account } from '../../../types/user';
import { Conversation } from '../../../types/chat';

interface Props {
  onClose: () => void;
  onConversationCreated: (conv: Conversation) => void;
}

const NewMessageModal = ({ onClose, onConversationCreated }: Props) => {
  const [friends, setFriends] = useState<Account[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [search, setSearch] = useState('');
  const [currentAccount, setCurrentAccount] = useState<Account | null>(null);

  useEffect(() => {
    const account = getCurrentAccount();
    setCurrentAccount(account);
    if (account) {
      const f = getFriends(account.id) as Account[];
      setFriends(f);
    }
  }, []);

  const filtered = friends.filter(f =>
    f.displayName.toLowerCase().includes(search.toLowerCase()) ||
    f.username.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelect = (id: string) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const isGroup = selected.length > 1;

  const handleStart = () => {
    if (!currentAccount || selected.length === 0) return;

    let conv: Conversation;
    if (isGroup) {
      const name = groupName.trim() || selected
        .map(id => friends.find(f => f.id === id)?.displayName ?? '')
        .filter(Boolean)
        .join(', ')
        .slice(0, 30);
      conv = createGroupConversation(currentAccount.id, selected, name);
    } else {
      conv = getOrCreateDM(currentAccount.id, selected[0]);
    }

    onConversationCreated(conv);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl w-full max-w-md mx-4 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <h2 className="text-white font-semibold text-base">New Message</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Search */}
          <div className="relative">
            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm"></i>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search friends…"
              className="w-full bg-[#111] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-white/20 transition-colors"
            />
          </div>

          {/* Group name (only when 2+ selected) */}
          {isGroup && (
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Group Name (optional)</label>
              <input
                type="text"
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
                placeholder="Enter group name…"
                className="w-full bg-[#111] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-white/20 transition-colors"
              />
            </div>
          )}

          {/* Friends list */}
          <div className="max-h-64 overflow-y-auto space-y-1">
            {friends.length === 0 ? (
              <div className="text-center py-8">
                <i className="ri-group-line text-3xl text-gray-700 block mb-2"></i>
                <p className="text-gray-600 text-sm">No friends yet</p>
                <p className="text-gray-700 text-xs mt-1">Add friends first to start messaging</p>
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-gray-600 text-sm text-center py-6">No results</p>
            ) : (
              filtered.map(friend => {
                const isSelected = selected.includes(friend.id);
                return (
                  <button
                    key={friend.id}
                    onClick={() => toggleSelect(friend.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                      isSelected ? 'bg-white/10' : 'hover:bg-white/5'
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                      style={{ background: 'var(--accent)' }}
                    >
                      {friend.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-white text-sm font-medium truncate">{friend.displayName}</p>
                      <p className="text-gray-500 text-xs">@{friend.username}</p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        isSelected ? 'border-transparent' : 'border-gray-600'
                      }`}
                      style={isSelected ? { background: 'var(--accent)', borderColor: 'var(--accent)' } : {}}
                    >
                      {isSelected && <i className="ri-check-line text-white text-[10px]"></i>}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Selected chips */}
          {selected.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selected.map(id => {
                const f = friends.find(fr => fr.id === id);
                if (!f) return null;
                return (
                  <span
                    key={id}
                    className="flex items-center gap-1.5 text-xs text-white px-2.5 py-1 rounded-full"
                    style={{ background: 'var(--accent)' }}
                  >
                    {f.displayName}
                    <button
                      onClick={() => toggleSelect(id)}
                      className="hover:opacity-70 cursor-pointer"
                    >
                      <i className="ri-close-line text-[10px]"></i>
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {/* Action */}
          <button
            onClick={handleStart}
            disabled={selected.length === 0}
            className="w-full py-3 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
            style={{ background: 'var(--accent)' }}
          >
            {isGroup ? 'Create Group Chat' : 'Start Conversation'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NewMessageModal;
