
import { ChatMessage } from '../../../types/chat';
import { useNavigate } from 'react-router-dom';
import { getAccountById } from '../../../utils/accountStorage';

interface Props {
  message: ChatMessage;
  isOwn: boolean;
  showSender: boolean;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

const MessageBubble = ({ message, isOwn, showSender }: Props) => {
  const navigate = useNavigate();

  // ── System message (admin command result) ─────────────────────────────────
  if (message.type === 'system') {
    const isSuccess = message.text?.startsWith('✅');
    const isError = message.text?.startsWith('❌');
    return (
      <div className="flex justify-center my-1">
        <div
          className={`flex items-start gap-2 max-w-sm px-4 py-2 rounded-xl border text-xs font-mono ${
            isSuccess
              ? 'bg-emerald-950/60 border-emerald-700/40 text-emerald-300'
              : isError
              ? 'bg-red-950/60 border-red-700/40 text-red-300'
              : 'bg-[#1a1a1a] border-white/10 text-cyan-300'
          }`}
        >
          <i
            className={`text-sm mt-0.5 shrink-0 ${
              isSuccess
                ? 'ri-checkbox-circle-line text-emerald-400'
                : isError
                ? 'ri-error-warning-line text-red-400'
                : 'ri-terminal-line text-cyan-400'
            }`}
          ></i>
          <pre className="whitespace-pre-wrap leading-relaxed">{message.text}</pre>
        </div>
      </div>
    );
  }

  // Get sender's name color
  const sender = getAccountById(message.senderId);
  const nameColor = sender?.equippedNameColor || undefined;

  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} gap-0.5`}>
      {showSender && !isOwn && (
        <span
          className="text-xs px-1 ml-1 font-medium"
          style={nameColor ? { color: nameColor } : { color: '#9ca3af' }}
        >
          {message.senderDisplayName}
        </span>
      )}

      {/* Text message */}
      {message.type === 'text' && (
        <div
          className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
            isOwn
              ? 'text-white rounded-br-sm'
              : 'bg-[#2a2a2a] text-gray-100 rounded-bl-sm'
          }`}
          style={isOwn ? { background: 'var(--accent)' } : {}}
        >
          {message.text}
        </div>
      )}

      {/* Clip share message */}
      {message.type === 'clip' && message.clip && (
        <div className="max-w-xs lg:max-w-sm bg-[#1e1e1e] border border-white/10 rounded-2xl overflow-hidden">
          <div className="relative w-full h-36 bg-black">
            {message.clip.thumbnailUrl ? (
              <img
                src={message.clip.thumbnailUrl}
                alt={message.clip.title}
                className="w-full h-full object-cover opacity-80"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#111]">
                <i className="ri-film-line text-4xl text-gray-700"></i>
              </div>
            )}
            <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-full">
              <i className="ri-scissors-cut-line text-[10px]" style={{ color: 'var(--accent)' }}></i>
              <span className="text-white text-[11px] font-mono font-semibold">
                {formatSeconds(message.clip.startTime)} → {formatSeconds(message.clip.endTime)}
              </span>
            </div>
          </div>

          <div className="p-3">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div>
                <p className="text-white text-sm font-semibold leading-tight">{message.clip.title}</p>
                {message.clip.episodeTitle && (
                  <p className="text-gray-500 text-xs mt-0.5">
                    S{message.clip.seasonNumber} E{message.clip.episodeNumber} ·{' '}
                    {message.clip.episodeTitle}
                  </p>
                )}
              </div>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white flex-shrink-0"
                style={{ background: 'var(--accent)' }}
              >
                CLIP
              </span>
            </div>

            {message.text && (
              <p className="text-gray-400 text-xs mb-2 italic">&ldquo;{message.text}&rdquo;</p>
            )}

            <button
              onClick={() =>
                navigate(
                  `/player/${message.clip!.contentId}?t=${message.clip!.startTime}${
                    message.clip!.episodeNumber
                      ? `&s=${message.clip!.seasonNumber}&e=${message.clip!.episodeNumber}`
                      : ''
                  }`
                )
              }
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-white text-xs font-semibold transition-all hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{ background: 'var(--accent)' }}
            >
              <i className="ri-play-fill"></i>
              Watch Clip
            </button>
          </div>
        </div>
      )}

      {/* Recommendation message */}
      {message.type === 'recommendation' && message.recommendation && (
        <div className="max-w-xs lg:max-w-sm bg-[#1e1e1e] border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex gap-3 p-3">
            <div className="w-16 h-24 rounded-lg overflow-hidden flex-shrink-0 bg-[#111]">
              {message.recommendation.coverUrl ? (
                <img
                  src={message.recommendation.coverUrl}
                  alt={message.recommendation.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <i className="ri-movie-2-line text-2xl text-gray-700"></i>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ background: 'var(--accent)' }}
                  >
                    REC
                  </span>
                  <span className="text-gray-500 text-[10px]">
                    {message.recommendation.contentType === 'tvshow' ? 'TV Show' : 'Movie'}
                  </span>
                </div>
                <p className="text-white text-sm font-semibold leading-tight truncate">
                  {message.recommendation.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-gray-500 text-xs">{message.recommendation.year}</span>
                  <span className="flex items-center gap-0.5 text-xs text-yellow-400">
                    <i className="ri-star-fill text-[10px]"></i>
                    {message.recommendation.rating.toFixed(1)}
                  </span>
                </div>
                {message.recommendation.note && (
                  <p className="text-gray-400 text-xs mt-1.5 italic leading-relaxed line-clamp-2">
                    &ldquo;{message.recommendation.note}&rdquo;
                  </p>
                )}
              </div>

              <button
                onClick={() => navigate(`/player/${message.recommendation!.contentId}`)}
                className="mt-2 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-white text-xs font-semibold transition-all hover:opacity-90 cursor-pointer whitespace-nowrap"
                style={{ background: 'var(--accent)' }}
              >
                <i className="ri-play-fill text-xs"></i>
                Watch Now
              </button>
            </div>
          </div>
        </div>
      )}

      {message.type !== 'system' && (
        <span className="text-[10px] text-gray-700 px-1">{formatTime(message.createdAt)}</span>
      )}
    </div>
  );
};

export default MessageBubble;
