
import { useState, useEffect } from 'react';
import { Content, TVShow, Episode } from '../../../types/content';
import { ClipShare } from '../../../types/chat';
import { Conversation } from '../../../types/chat';
import { getCurrentAccount } from '../../../utils/accountStorage';
import { getFriends } from '../../../utils/socialStorage';
import {
  getConversationsForAccount,
  getOrCreateDM,
  getDMDisplayName,
  sendClipToConversations,
} from '../../../utils/chatStorage';
import { getImageUrl } from '../../../utils/videoStorage';

interface ShareClipModalProps {
  content: Content;
  currentTime: number;
  duration: number;
  selectedEpisode?: Episode | null;
  selectedSeason?: number;
  onClose: () => void;
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function parseTimeInput(value: string): number {
  const parts = value.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(value) || 0;
}

const ShareClipModal = ({
  content,
  currentTime,
  duration,
  selectedEpisode,
  selectedSeason,
  onClose,
}: ShareClipModalProps) => {
  const account = getCurrentAccount();

  const [startTime, setStartTime] = useState(Math.max(0, currentTime - 5));
  const [endTime, setEndTime] = useState(Math.min(duration, currentTime + 30));
  const [startInput, setStartInput] = useState(formatTime(Math.max(0, currentTime - 5)));
  const [endInput, setEndInput] = useState(formatTime(Math.min(duration, currentTime + 30)));
  const [note, setNote] = useState('');
  const [selectedConvIds, setSelectedConvIds] = useState<string[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [sent, setSent] = useState(false);
  const [coverUrl, setCoverUrl] = useState('');

  useEffect(() => {
    if (!account) return;

    // Load existing conversations
    const convs = getConversationsForAccount(account.id);

    // Also create DM conversations for friends who don't have one yet
    const friends = getFriends(account.id) as Array<{ id: string }>;
    const dmConvs: Conversation[] = [];
    friends.forEach(friend => {
      const dm = getOrCreateDM(account.id, friend.id);
      dmConvs.push(dm);
    });

    // Merge and deduplicate
    const allConvIds = new Set(convs.map(c => c.id));
    dmConvs.forEach(c => { if (!allConvIds.has(c.id)) convs.push(c); });

    setConversations(getConversationsForAccount(account.id));
  }, [account?.id]);

  useEffect(() => {
    const resolve = async () => {
      const url = content.coverUrl;
      if (!url) return;
      try {
        const resolved = await getImageUrl(url);
        if (resolved) setCoverUrl(resolved);
      } catch {
        setCoverUrl(url);
      }
    };
    resolve();
  }, [content.coverUrl]);

  const handleStartBlur = () => {
    const t = parseTimeInput(startInput);
    const clamped = Math.max(0, Math.min(t, endTime - 1));
    setStartTime(clamped);
    setStartInput(formatTime(clamped));
  };

  const handleEndBlur = () => {
    const t = parseTimeInput(endInput);
    const clamped = Math.max(startTime + 1, Math.min(t, duration));
    setEndTime(clamped);
    setEndInput(formatTime(clamped));
  };

  const nudge = (field: 'start' | 'end', delta: number) => {
    if (field === 'start') {
      const v = Math.max(0, Math.min(startTime + delta, endTime - 1));
      setStartTime(v);
      setStartInput(formatTime(v));
    } else {
      const v = Math.max(startTime + 1, Math.min(endTime + delta, duration));
      setEndTime(v);
      setEndInput(formatTime(v));
    }
  };

  const toggleConv = (id: string) => {
    setSelectedConvIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSend = () => {
    if (!account || selectedConvIds.length === 0) return;

    const clip: ClipShare = {
      contentId: content.id,
      contentType: content.type,
      title: content.title,
      startTime,
      endTime,
      thumbnailUrl: coverUrl || content.coverUrl,
      seasonNumber: selectedSeason,
      episodeNumber: selectedEpisode?.episodeNumber,
      episodeTitle: selectedEpisode?.title,
    };

    sendClipToConversations(
      selectedConvIds,
      { id: account.id, username: account.username, displayName: account.displayName },
      clip,
      note.trim() || undefined
    );

    setSent(true);
    setTimeout(onClose, 1200);
  };

  if (!account) return null;

  const clipDuration = endTime - startTime;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-[#1a1a1a] rounded-2xl w-full max-w-lg mx-4 overflow-hidden shadow-2xl border border-white/10"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center" style={{ color: 'var(--accent)' }}>
              <i className="ri-scissors-cut-line text-xl"></i>
            </div>
            <h2 className="text-white font-bold text-lg">Share Clip</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer rounded-full hover:bg-white/10">
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Content info */}
          <div className="flex gap-3 items-center bg-white/5 rounded-xl p-3">
            {coverUrl && (
              <div className="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0">
                <img src={coverUrl} alt={content.title} className="w-full h-full object-cover object-top" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm truncate">{content.title}</p>
              {selectedEpisode && (
                <p className="text-gray-400 text-xs mt-0.5">
                  S{selectedSeason} E{selectedEpisode.episodeNumber}: {selectedEpisode.title}
                </p>
              )}
            </div>
          </div>

          {/* Time range */}
          <div>
            <p className="text-gray-300 text-sm font-medium mb-3">Clip Range</p>
            <div className="grid grid-cols-2 gap-4">
              {/* Start */}
              <div>
                <label className="text-gray-500 text-xs mb-1.5 block">Start</label>
                <div className="flex items-center gap-1">
                  <button onClick={() => nudge('start', -5)} className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer text-white text-xs">-5</button>
                  <input
                    type="text"
                    value={startInput}
                    onChange={e => setStartInput(e.target.value)}
                    onBlur={handleStartBlur}
                    className="flex-1 bg-white/10 text-white text-sm text-center rounded-lg px-2 py-1.5 border border-white/10 focus:outline-none focus:border-white/30 min-w-0"
                  />
                  <button onClick={() => nudge('start', 5)} className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer text-white text-xs">+5</button>
                </div>
              </div>
              {/* End */}
              <div>
                <label className="text-gray-500 text-xs mb-1.5 block">End</label>
                <div className="flex items-center gap-1">
                  <button onClick={() => nudge('end', -5)} className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer text-white text-xs">-5</button>
                  <input
                    type="text"
                    value={endInput}
                    onChange={e => setEndInput(e.target.value)}
                    onBlur={handleEndBlur}
                    className="flex-1 bg-white/10 text-white text-sm text-center rounded-lg px-2 py-1.5 border border-white/10 focus:outline-none focus:border-white/30 min-w-0"
                  />
                  <button onClick={() => nudge('end', 5)} className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer text-white text-xs">+5</button>
                </div>
              </div>
            </div>
            {/* Preview label */}
            <div className="mt-3 flex items-center justify-center gap-2 bg-white/5 rounded-lg py-2 px-4">
              <i className="ri-time-line text-gray-400 text-sm"></i>
              <span className="text-gray-300 text-sm font-mono">
                {formatTime(startTime)} → {formatTime(endTime)}
              </span>
              <span className="text-gray-500 text-xs">({formatTime(clipDuration)} clip)</span>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="text-gray-300 text-sm font-medium mb-2 block">Add a note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="What's great about this clip?"
              className="w-full bg-white/10 text-white text-sm rounded-xl px-4 py-2.5 border border-white/10 focus:outline-none focus:border-white/30 placeholder-gray-600"
            />
          </div>

          {/* Conversation picker */}
          <div>
            <p className="text-gray-300 text-sm font-medium mb-2">Send to</p>
            {conversations.length === 0 ? (
              <div className="text-center py-6 text-gray-500 text-sm">
                <i className="ri-user-add-line text-2xl mb-2 block"></i>
                Add friends to share clips with them
              </div>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {conversations.map(conv => {
                  const name = getDMDisplayName(conv, account.id);
                  const isGroup = conv.type === 'group';
                  const selected = selectedConvIds.includes(conv.id);
                  return (
                    <button
                      key={conv.id}
                      onClick={() => toggleConv(conv.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer text-left ${
                        selected ? 'bg-white/15 border border-white/20' : 'bg-white/5 hover:bg-white/10 border border-transparent'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{ backgroundColor: selected ? 'var(--accent)' : 'rgba(255,255,255,0.15)' }}
                      >
                        {isGroup ? <i className="ri-group-line text-sm"></i> : name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-white text-sm flex-1 truncate">{name}</span>
                      {selected && (
                        <div className="w-5 h-5 flex items-center justify-center flex-shrink-0" style={{ color: 'var(--accent)' }}>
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
            {selectedConvIds.length > 0 ? `${selectedConvIds.length} selected` : 'Select conversations'}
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
              <><i className="ri-send-plane-fill"></i> Send Clip</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareClipModal;
