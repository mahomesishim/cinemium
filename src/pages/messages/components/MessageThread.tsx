
import { useState, useEffect, useRef } from 'react';
import { ChatMessage, Conversation } from '../../../types/chat';
import {
  getMessagesForConversation,
  sendTextMessage,
  markConversationAsRead,
  getDMDisplayName,
  getDMUsername,
} from '../../../utils/chatStorage';
import { getCurrentAccount } from '../../../utils/accountStorage';
import { Account } from '../../../types/user';
import MessageBubble from './MessageBubble';
import { executeAdminCommand } from '../../manage-content/components/CommandsTab';

interface Props {
  conversation: Conversation;
  onBack?: () => void;
}

// Inject a local system message (not persisted, just shown in thread)
function makeSystemMessage(conversationId: string, text: string): ChatMessage {
  return {
    id: `sys_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    conversationId,
    senderId: 'system',
    senderUsername: 'system',
    senderDisplayName: 'System',
    type: 'system',
    text,
    createdAt: Date.now(),
    readBy: [],
  };
}

const MessageThread = ({ conversation, onBack }: Props) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [currentAccount, setCurrentAccount] = useState<Account | null>(null);
  const [showCommandHint, setShowCommandHint] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayName = currentAccount
    ? getDMDisplayName(conversation, currentAccount.id)
    : '';
  const username = currentAccount
    ? getDMUsername(conversation, currentAccount.id)
    : '';

  const isAdmin = currentAccount?.role === 'admin';

  const loadMessages = () => {
    const msgs = getMessagesForConversation(conversation.id);
    setMessages(prev => {
      // Keep any local system messages that aren't persisted
      const systemMsgs = prev.filter(m => m.type === 'system');
      return [...msgs, ...systemMsgs].sort((a, b) => a.createdAt - b.createdAt);
    });
    if (currentAccount) {
      markConversationAsRead(conversation.id, currentAccount.id);
    }
  };

  useEffect(() => {
    const account = getCurrentAccount();
    setCurrentAccount(account);
  }, []);

  useEffect(() => {
    if (currentAccount) {
      loadMessages();
    }
  }, [conversation.id, currentAccount]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Poll for new messages every 2 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentAccount) {
        const msgs = getMessagesForConversation(conversation.id);
        setMessages(prev => {
          const systemMsgs = prev.filter(m => m.type === 'system');
          return [...msgs, ...systemMsgs].sort((a, b) => a.createdAt - b.createdAt);
        });
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [conversation.id, currentAccount]);

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed || !currentAccount) return;

    // Admin command detection
    if (isAdmin && trimmed.startsWith('/')) {
      const cmdStr = trimmed.slice(1); // strip leading /
      const result = executeAdminCommand(cmdStr);
      const prefix = result.status === 'success' ? '✅' : result.status === 'error' ? '❌' : 'ℹ️';
      const systemMsg = makeSystemMessage(
        conversation.id,
        `${prefix} ${result.output}`
      );
      setMessages(prev => [...prev, systemMsg]);
      setInputText('');
      setShowCommandHint(false);
      inputRef.current?.focus();
      return;
    }

    sendTextMessage(conversation.id, {
      id: currentAccount.id,
      username: currentAccount.username,
      displayName: currentAccount.displayName,
    }, trimmed);
    setInputText('');
    loadMessages();
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape') {
      setShowCommandHint(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);
    if (isAdmin && val.startsWith('/')) {
      setShowCommandHint(true);
    } else {
      setShowCommandHint(false);
    }
  };

  const shouldShowSender = (index: number): boolean => {
    if (index === 0) return true;
    return messages[index].senderId !== messages[index - 1].senderId;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5 bg-[#141414] flex-shrink-0">
        {onBack && (
          <button
            onClick={onBack}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer mr-1"
          >
            <i className="ri-arrow-left-line text-lg"></i>
          </button>
        )}

        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
          style={{ background: conversation.type === 'group' ? '#6366f1' : 'var(--accent)' }}
        >
          {conversation.type === 'group'
            ? (conversation.name || 'G').split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('')
            : displayName.charAt(0).toUpperCase()}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm truncate">{displayName}</p>
          {username && <p className="text-gray-500 text-xs">{username}</p>}
          {conversation.type === 'group' && (
            <p className="text-gray-500 text-xs">
              {conversation.participantIds.length} members
            </p>
          )}
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/5 border border-white/10">
            <i className="ri-terminal-line text-xs text-emerald-400"></i>
            <span className="text-[10px] text-emerald-400 font-mono font-semibold">ADMIN</span>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-16">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 opacity-20"
              style={{ background: 'var(--accent)' }}
            >
              <i className="ri-chat-3-line text-3xl text-white"></i>
            </div>
            <p className="text-gray-500 text-sm font-medium">No messages yet</p>
            <p className="text-gray-700 text-xs mt-1">Say hello to {displayName}!</p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentAccount?.id}
              showSender={conversation.type === 'group' && shouldShowSender(i)}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Command hint dropdown */}
      {showCommandHint && isAdmin && (
        <div className="mx-4 mb-1 bg-[#0d0d0d] border border-emerald-800/50 rounded-xl overflow-hidden shadow-2xl">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
            <i className="ri-terminal-line text-xs text-emerald-400"></i>
            <span className="text-[11px] text-emerald-400 font-mono font-semibold">Admin Commands</span>
            <span className="text-[10px] text-gray-600 ml-auto font-mono">Press Enter to run · Esc to close</span>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {[
              { syntax: '/give/@user/uranium=1000', desc: 'Give Uranium to a user' },
              { syntax: '/give/@user/all', desc: 'Give all perks + 99,999 ⚛' },
              { syntax: '/give/@user/perks', desc: 'Unlock all shop perks' },
              { syntax: '/set/@user/role=admin', desc: 'Change user role' },
              { syntax: '/set/@user/restrict=true', desc: 'Restrict a user' },
              { syntax: '/reset/@user/uranium', desc: 'Reset Uranium balance' },
              { syntax: '/ban/@user', desc: 'Ban a user' },
              { syntax: '/unban/@user', desc: 'Unban a user' },
              { syntax: '/list/users', desc: 'List all users' },
              { syntax: '/list/perks', desc: 'List all perks' },
            ].map((cmd, i) => (
              <button
                key={i}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setInputText(cmd.syntax);
                  inputRef.current?.focus();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/5 transition-colors cursor-pointer text-left"
              >
                <span className="font-mono text-xs text-emerald-400 shrink-0">{cmd.syntax}</span>
                <span className="text-gray-600 text-xs truncate">{cmd.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 border-t border-white/5 bg-[#141414] flex-shrink-0">
        <div className={`flex items-center gap-2 bg-[#1e1e1e] border rounded-2xl px-4 py-2.5 transition-colors ${
          showCommandHint ? 'border-emerald-700/50 focus-within:border-emerald-600/70' : 'border-white/10 focus-within:border-white/20'
        }`}>
          {isAdmin && inputText.startsWith('/') && (
            <i className="ri-terminal-line text-sm text-emerald-400 shrink-0"></i>
          )}
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={isAdmin ? `Message ${displayName}… or / for commands` : `Message ${displayName}…`}
            className="flex-1 bg-transparent text-sm placeholder-gray-600 focus:outline-none font-mono"
            style={{ color: isAdmin && inputText.startsWith('/') ? '#6ee7b7' : '#fff' }}
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="w-8 h-8 flex items-center justify-center rounded-full transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 flex-shrink-0"
            style={{ background: isAdmin && inputText.startsWith('/') ? '#065f46' : 'var(--accent)' }}
          >
            <i className={
              `text-white text-sm ${isAdmin && inputText.startsWith('/') ? 'ri-terminal-line' : 'ri-send-plane-fill'}`
            }></i>
          </button>
        </div>
        {isAdmin && (
          <p className="text-[10px] text-gray-700 font-mono mt-1.5 px-1">
            Tip: Type <span className="text-emerald-700">/</span> to run admin commands directly in chat
          </p>
        )}
      </div>
    </div>
  );
};

export default MessageThread;
