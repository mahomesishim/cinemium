
export type MessageType = 'text' | 'clip' | 'recommendation' | 'system';

export interface ClipShare {
  contentId: string;
  contentType: 'movie' | 'tvshow';
  title: string;
  startTime: number; // seconds
  endTime: number;   // seconds
  thumbnailUrl: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
}

export interface MovieRecommendation {
  contentId: string;
  contentType: 'movie' | 'tvshow';
  title: string;
  coverUrl: string;
  year: number;
  rating: number;
  note?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;       // Account ID
  senderUsername: string;
  senderDisplayName: string;
  type: MessageType;
  text?: string;
  clip?: ClipShare;
  recommendation?: MovieRecommendation;
  createdAt: number;
  readBy: string[];       // Array of Account IDs who have read this message
}

export type ConversationType = 'dm' | 'group';

export interface Conversation {
  id: string;
  type: ConversationType;
  name?: string;           // Only for group chats
  participantIds: string[]; // Account IDs
  createdBy: string;       // Account ID
  createdAt: number;
  lastMessageAt: number;
  lastMessagePreview?: string;
}
