
import { useState, useEffect } from 'react';
import Navbar from '../../components/feature/Navbar';
import ConversationList from './components/ConversationList';
import MessageThread from './components/MessageThread';
import NewMessageModal from './components/NewMessageModal';
import { Conversation } from '../../types/chat';
import {
  getConversationsForAccount,
  getTotalUnreadCount,
} from '../../utils/chatStorage';
import { getCurrentAccount } from '../../utils/accountStorage';
import { Account } from '../../types/user';

const MessagesPage = () => {
  const [currentAccount, setCurrentAccount] = useState<Account | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [totalUnread, setTotalUnread] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const loadConversations = () => {
    const account = getCurrentAccount();
    setCurrentAccount(account);
    if (!account) return;
    const convs = getConversationsForAccount(account.id);
    setConversations(convs);
    setTotalUnread(getTotalUnreadCount(account.id));
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Poll every 3 seconds for new messages
  useEffect(() => {
    const interval = setInterval(loadConversations, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConv(conv);
    // Refresh after selecting to clear unread badge
    setTimeout(loadConversations, 300);
  };

  const handleConversationCreated = (conv: Conversation) => {
    loadConversations();
    setSelectedConv(conv);
  };

  const filteredConversations = conversations.filter(conv => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    if (conv.type === 'group') {
      return conv.name?.toLowerCase().includes(q);
    }
    // For DMs, check the other participant's name
    const otherId = conv.participantIds.find(id => id !== currentAccount?.id);
    if (!otherId) return false;
    // We'll just check the lastMessagePreview and name
    return conv.lastMessagePreview?.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col">
      <Navbar />

      <div className="flex flex-1 pt-16" style={{ height: 'calc(100vh - 64px)' }}>
        {/* ── Left Sidebar ── */}
        <div
          className={`flex flex-col border-r border-white/5 bg-[#111] flex-shrink-0 ${
            selectedConv ? 'hidden md:flex' : 'flex'
          } w-full md:w-80 lg:w-96`}
          style={{ height: 'calc(100vh - 64px)' }}
        >
          {/* Sidebar Header */}
          <div className="px-4 pt-5 pb-3 flex-shrink-0">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h1 className="text-white font-bold text-lg">Messages</h1>
                {totalUnread > 0 && (
                  <span
                    className="text-xs font-bold text-white px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--accent)' }}
                  >
                    {totalUnread}
                  </span>
                )}
              </div>
              <button
                onClick={() => setShowNewMessage(true)}
                className="w-9 h-9 flex items-center justify-center rounded-xl transition-all hover:opacity-90 cursor-pointer"
                style={{ background: 'var(--accent)' }}
                title="New Message"
              >
                <i className="ri-edit-line text-white text-base"></i>
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 text-sm"></i>
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search conversations…"
                className="w-full bg-[#1a1a1a] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-white/15 transition-colors"
              />
            </div>
          </div>

          {/* Conversation List */}
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 text-center px-6 pb-16">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 opacity-20"
                style={{ background: 'var(--accent)' }}
              >
                <i className="ri-chat-3-line text-3xl text-white"></i>
              </div>
              <p className="text-gray-500 text-sm font-medium">
                {searchQuery ? 'No conversations found' : 'No messages yet'}
              </p>
              {!searchQuery && (
                <>
                  <p className="text-gray-700 text-xs mt-1 mb-5">
                    Start a conversation with a friend
                  </p>
                  <button
                    onClick={() => setShowNewMessage(true)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90 cursor-pointer whitespace-nowrap"
                    style={{ background: 'var(--accent)' }}
                  >
                    <i className="ri-edit-line"></i>
                    New Message
                  </button>
                </>
              )}
            </div>
          ) : (
            currentAccount && (
              <ConversationList
                conversations={filteredConversations}
                selectedId={selectedConv?.id ?? null}
                currentAccountId={currentAccount.id}
                onSelect={handleSelectConversation}
              />
            )
          )}
        </div>

        {/* ── Right Panel ── */}
        <div
          className={`flex-1 flex flex-col ${
            selectedConv ? 'flex' : 'hidden md:flex'
          }`}
          style={{ height: 'calc(100vh - 64px)' }}
        >
          {selectedConv ? (
            <MessageThread
              key={selectedConv.id}
              conversation={selectedConv}
              onBack={() => setSelectedConv(null)}
            />
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-center px-8">
              <div
                className="w-20 h-20 rounded-3xl flex items-center justify-center mb-5 opacity-10"
                style={{ background: 'var(--accent)' }}
              >
                <i className="ri-chat-3-line text-4xl text-white"></i>
              </div>
              <p className="text-gray-500 font-semibold text-base">Select a conversation</p>
              <p className="text-gray-700 text-sm mt-1 mb-6">
                Choose from your existing conversations or start a new one
              </p>
              <button
                onClick={() => setShowNewMessage(true)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90 cursor-pointer whitespace-nowrap"
                style={{ background: 'var(--accent)' }}
              >
                <i className="ri-edit-line"></i>
                New Message
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Message Modal */}
      {showNewMessage && (
        <NewMessageModal
          onClose={() => setShowNewMessage(false)}
          onConversationCreated={handleConversationCreated}
        />
      )}
    </div>
  );
};

export default MessagesPage;
