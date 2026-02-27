import { useState, useEffect } from 'react';
import { Content } from '../../../types/content';
import { MovieRecommendation, Conversation } from '../../../types/chat';
import { getCurrentAccount } from '../../../utils/accountStorage';
import { getFriends } from '../../../utils/socialStorage';
import {
  getConversationsForAccount,
  getOrCreateDM,
  getDMDisplayName,
  sendRecommendationToConversations,
} from '../../../utils/chatStorage';
import { getImageUrl } from '../../../utils/videoStorage';

interface RecommendModalProps {
  content: Content;
  onClose: () => void;
}

const RecommendModal = ({ content, onClose }: RecommendModalProps) => {
  const account = getCurrentAccount();

  const [note, setNote] = useState('');
  const [selectedConvIds, setSelectedConvIds] = useState<string[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [sent, setSent] = useState(false);
  const [coverUrl, setCoverUrl] = useState('');

  useEffect(() => {
    if (!account) return;

    const friends = getFriends(account.id) as Array<{ id: string }>;
    friends.forEach(friend => getOrCreateDM(account.id, friend.id));
    setConversations(getConversationsForAccount(account.id));
  }, [account?.id]);

  useEffect(() => {
    const resolve = async () => {
      if (!content.coverUrl) return;
      try {
        const resolved = await getImageUrl(content.coverUrl);
        setCoverUrl(resolved || content.coverUrl);
      } catch {
        setCoverUrl(content.coverUrl);
      }
    };
    resolve();
  }, [content.coverUrl]);

  const toggleConv = (id: string) => {
    setSelectedConvIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSend = () => {
    if (!account || selectedConvIds.length === 0) return;

    const recommendation: MovieRecommendation = {
      contentId: content.id,
      contentType: content.type,
      title: content.title,
      coverUrl: coverUrl || content.coverUrl,
      year: content.year,
      rating: content.rating,
      note: note.trim() || undefined,
    };

    sendRecommendationToConversations(
      selectedConvIds,
      { id: account.id, username: account.username, displayName: account.displayName },
      recommendation
    );

    setSent(true);
    setTimeout(onClose, 1200);
  };

  if (!account) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-[#1a1a1a] rounded-2xl w-full max-w-md mx-4 overflow-hidden shadow-2xl border border-white/10"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center" style={{ color: 'var(--accent)' }}>
              <i className="ri-star-line text-xl"></i>
            </div>
            <h2 className="text-white font-bold text-lg">Recommend</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer rounded-full hover:bg-white/10"
          >
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Content preview */}
          <div className="flex gap-4 items-center bg-white/5 rounded-xl p-3">
            {coverUrl ? (
              <div className="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0">
                <img src={coverUrl} alt={content.title} className="w-full h-full object-cover object-top" />
              </div>
            ) : (
              <div className="w-12 h-16 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                <i className="ri-film-line text-gray-500 text-xl"></i>
              </div>
            )}
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm truncate">{content.title}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-green-400 text-xs font-semibold">{content.rating}%</span>
                <span className="text-gray-500 text-xs">{content.year}</span>
                <span className="px-1.5 py-0.5 bg-white/10 text-gray-400 text-xs rounded capitalize">
                  {content.type === 'tvshow' ? 'TV Show' : 'Movie'}
                </span>
              </div>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="text-gray-300 text-sm font-medium mb-2 block">
              Why do you recommend it? <span className="text-gray-600">(optional)</span>
            </label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="This is a must-watch because..."
              rows={2}
              maxLength={200}
              className="w-full bg-white/10 text-white text-sm rounded-xl px-4 py-2.5 border border-white/10 focus:outline-none focus:border-white/30 placeholder-gray-600 resize-none"
            />
            <p className="text-gray-600 text-xs text-right mt-1">{note.length}/200</p>
          </div>

          {/* Conversation picker */}
          <div>
            <p className="text-gray-300 text-sm font-medium mb-2">Send to</p>
            {conversations.length === 0 ? (
              <div className="text-center py-6 text-gray-500 text-sm">
                <i className="ri-user-add-line text-2xl mb-2 block"></i>
                Add friends to share recommendations
              </div>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {conversations.map(conv => {
                  const name = getDMDisplayName(conv, account.id);
                  const isGroup = conv.type === 'group';
                  const selected = selectedConvIds.includes(conv.id);
                  return (
                    <button
                      key={conv.id}
                      onClick={() => toggleConv(conv.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer text-left ${
                        selected
                          ? 'bg-white/15 border border-white/20'
                          : 'bg-white/5 hover:bg-white/10 border border-transparent'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{ backgroundColor: selected ? 'var(--accent)' : 'rgba(255,255,255,0.15)' }}
                      >
                        {isGroup ? (
                          <i className="ri-group-line text-sm"></i>
                        ) : (
                          name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <span className="text-white text-sm flex-1 truncate">{name}</span>
                      {selected && (
                        <div
                          className="w-5 h-5 flex items-center justify-center flex-shrink-0"
                          style={{ color: 'var(--accent)' }}
                        >
                          <i className="ri-check-line text-base"></i>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-gray-500 text-sm">
            {selectedConvIds.length > 0
              ? `${selectedConvIds.length} selected`
              : 'Select conversations'}
          </span>
          <button
            onClick={handleSend}
            disabled={selectedConvIds.length === 0 || sent}
            className="px-6 py-2.5 rounded-xl text-white font-semibold text-sm transition-all cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
            style={{ backgroundColor: sent ? '#22c55e' : 'var(--accent)' }}
          >
            {sent ? (
              <><i className="ri-check-line"></i> Sent!</>
            ) : (
              <><i className="ri-send-plane-fill"></i> Recommend</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecommendModal;