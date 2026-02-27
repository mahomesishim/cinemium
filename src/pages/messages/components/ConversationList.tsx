import { Conversation } from '../../../types/chat';
import {
  getDMDisplayName,
  getDMUsername,
  getUnreadCount,
} from '../../../utils/chatStorage';
import { getAccountById } from '../../../utils/accountStorage';

interface Props {
  conversations: Conversation[];
  selectedId: string | null;
  currentAccountId: string;
  onSelect: (conv: Conversation) => void;
}

function formatTime(ts: number): string {
  const now = Date.now();
  const diff = now - ts;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getGroupInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

const ConversationList = ({ conversations, selectedId, currentAccountId, onSelect }: Props) => {
  return (
    <div className="flex flex-col gap-0.5 overflow-y-auto flex-1 px-2 py-1">
      {conversations.map(conv => {
        const unread = getUnreadCount(conv.id, currentAccountId);
        const isSelected = conv.id === selectedId;
        const displayName = getDMDisplayName(conv, currentAccountId);
        const username = getDMUsername(conv, currentAccountId);

        let avatarInitial = '';
        let avatarColor = 'var(--accent)';
        let nameColor: string | undefined = undefined;

        if (conv.type === 'dm') {
          const otherId = conv.participantIds.find(id => id !== currentAccountId);
          const other = otherId ? getAccountById(otherId) : null;
          avatarInitial = other ? other.displayName.charAt(0).toUpperCase() : '?';
          nameColor = other?.equippedNameColor || undefined;
        } else {
          avatarInitial = getGroupInitials(conv.name || 'G');
          avatarColor = '#6366f1';
        }

        return (
          <button
            key={conv.id}
            onClick={() => onSelect(conv)}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all cursor-pointer ${
              isSelected
                ? 'bg-white/10'
                : 'hover:bg-white/5'
            }`}
          >
            {/* Avatar */}
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 relative"
              style={{ background: avatarColor }}
            >
              {avatarInitial}
              {conv.type === 'group' && (
                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-[#1a1a1a] rounded-full flex items-center justify-center">
                  <i className="ri-group-fill text-[9px] text-gray-400"></i>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span 
                  className={`text-sm font-semibold truncate ${isSelected ? 'text-white' : 'text-gray-200'}`}
                  style={nameColor ? { color: nameColor } : {}}
                >
                  {displayName}
                </span>
                <span className="text-[11px] text-gray-600 flex-shrink-0">
                  {formatTime(conv.lastMessageAt)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <span className={`text-xs truncate ${unread > 0 ? 'text-gray-300 font-medium' : 'text-gray-600'}`}>
                  {conv.lastMessagePreview || (username || 'Start a conversation')}
                </span>
                {unread > 0 && (
                  <span
                    className="text-[10px] font-bold text-white w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--accent)' }}
                  >
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ConversationList;
