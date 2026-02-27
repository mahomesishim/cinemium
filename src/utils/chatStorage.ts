
import { Conversation, ChatMessage, ClipShare, MovieRecommendation } from '../types/chat';
import { getAccountById } from './accountStorage';

const CONVERSATIONS_KEY = 'cinemium_conversations';
const MESSAGES_KEY = 'cinemium_messages';

// ─── Helpers ────────────────────────────────────────────────────────────────

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getAllConversations(): Conversation[] {
  try {
    const data = localStorage.getItem(CONVERSATIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveConversations(conversations: Conversation[]): void {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
}

function getAllMessages(): ChatMessage[] {
  try {
    const data = localStorage.getItem(MESSAGES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveMessages(messages: ChatMessage[]): void {
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
}

function formatPreview(message: ChatMessage): string {
  if (message.type === 'text') return message.text || '';
  if (message.type === 'clip') return `🎬 Shared a clip from "${message.clip?.title}"`;
  if (message.type === 'recommendation') return `⭐ Recommended "${message.recommendation?.title}"`;
  return '';
}

// ─── Conversations ───────────────────────────────────────────────────────────

/** Get or create a DM conversation between two users */
export function getOrCreateDM(
  currentAccountId: string,
  otherAccountId: string
): Conversation {
  const conversations = getAllConversations();

  const existing = conversations.find(
    c =>
      c.type === 'dm' &&
      c.participantIds.includes(currentAccountId) &&
      c.participantIds.includes(otherAccountId) &&
      c.participantIds.length === 2
  );

  if (existing) return existing;

  const newConv: Conversation = {
    id: generateId('conv'),
    type: 'dm',
    participantIds: [currentAccountId, otherAccountId],
    createdBy: currentAccountId,
    createdAt: Date.now(),
    lastMessageAt: Date.now(),
  };

  conversations.push(newConv);
  saveConversations(conversations);
  return newConv;
}

/** Create a new group conversation */
export function createGroupConversation(
  creatorId: string,
  participantIds: string[],
  name: string
): Conversation {
  const conversations = getAllConversations();

  const allParticipants = Array.from(new Set([creatorId, ...participantIds]));

  const newConv: Conversation = {
    id: generateId('grp'),
    type: 'group',
    name,
    participantIds: allParticipants,
    createdBy: creatorId,
    createdAt: Date.now(),
    lastMessageAt: Date.now(),
  };

  conversations.push(newConv);
  saveConversations(conversations);
  return newConv;
}

/** Get all conversations for a given account, sorted by latest message */
export function getConversationsForAccount(accountId: string): Conversation[] {
  const conversations = getAllConversations();
  return conversations
    .filter(c => c.participantIds.includes(accountId))
    .sort((a, b) => b.lastMessageAt - a.lastMessageAt);
}

/** Get a single conversation by ID */
export function getConversationById(id: string): Conversation | null {
  const conversations = getAllConversations();
  return conversations.find(c => c.id === id) || null;
}

/** Get the display name for a DM conversation (the other person's name) */
export function getDMDisplayName(
  conversation: Conversation,
  currentAccountId: string
): string {
  if (conversation.type === 'group') return conversation.name || 'Group Chat';
  const otherId = conversation.participantIds.find(id => id !== currentAccountId);
  if (!otherId) return 'Unknown';
  const account = getAccountById(otherId);
  return account ? account.displayName : 'Unknown';
}

/** Get the display username for a DM conversation */
export function getDMUsername(
  conversation: Conversation,
  currentAccountId: string
): string {
  if (conversation.type === 'group') return '';
  const otherId = conversation.participantIds.find(id => id !== currentAccountId);
  if (!otherId) return '';
  const account = getAccountById(otherId);
  return account ? `@${account.username}` : '';
}

/** Update group conversation name */
export function updateGroupName(conversationId: string, name: string): boolean {
  const conversations = getAllConversations();
  const idx = conversations.findIndex(c => c.id === conversationId);
  if (idx === -1) return false;
  conversations[idx].name = name;
  saveConversations(conversations);
  return true;
}

/** Add participant to group */
export function addParticipantToGroup(
  conversationId: string,
  accountId: string
): boolean {
  const conversations = getAllConversations();
  const idx = conversations.findIndex(c => c.id === conversationId);
  if (idx === -1) return false;
  if (!conversations[idx].participantIds.includes(accountId)) {
    conversations[idx].participantIds.push(accountId);
    saveConversations(conversations);
  }
  return true;
}

/** Leave / delete a conversation for a user */
export function leaveConversation(
  conversationId: string,
  accountId: string
): void {
  const conversations = getAllConversations();
  const idx = conversations.findIndex(c => c.id === conversationId);
  if (idx === -1) return;

  const conv = conversations[idx];
  if (conv.type === 'dm') {
    // Remove the whole DM
    conversations.splice(idx, 1);
  } else {
    conv.participantIds = conv.participantIds.filter(id => id !== accountId);
    if (conv.participantIds.length === 0) {
      conversations.splice(idx, 1);
    }
  }
  saveConversations(conversations);
}

// ─── Messages ────────────────────────────────────────────────────────────────

/** Send a text message */
export function sendTextMessage(
  conversationId: string,
  sender: { id: string; username: string; displayName: string },
  text: string
): ChatMessage {
  const messages = getAllMessages();

  const msg: ChatMessage = {
    id: generateId('msg'),
    conversationId,
    senderId: sender.id,
    senderUsername: sender.username,
    senderDisplayName: sender.displayName,
    type: 'text',
    text,
    createdAt: Date.now(),
    readBy: [sender.id],
  };

  messages.push(msg);
  saveMessages(messages);
  _updateConversationLastMessage(conversationId, msg);
  return msg;
}

/** Send a clip share message */
export function sendClipMessage(
  conversationId: string,
  sender: { id: string; username: string; displayName: string },
  clip: ClipShare,
  note?: string
): ChatMessage {
  const messages = getAllMessages();

  const msg: ChatMessage = {
    id: generateId('msg'),
    conversationId,
    senderId: sender.id,
    senderUsername: sender.username,
    senderDisplayName: sender.displayName,
    type: 'clip',
    text: note,
    clip,
    createdAt: Date.now(),
    readBy: [sender.id],
  };

  messages.push(msg);
  saveMessages(messages);
  _updateConversationLastMessage(conversationId, msg);
  return msg;
}

/** Send a movie/show recommendation message */
export function sendRecommendationMessage(
  conversationId: string,
  sender: { id: string; username: string; displayName: string },
  recommendation: MovieRecommendation
): ChatMessage {
  const messages = getAllMessages();

  const msg: ChatMessage = {
    id: generateId('msg'),
    conversationId,
    senderId: sender.id,
    senderUsername: sender.username,
    senderDisplayName: sender.displayName,
    type: 'recommendation',
    recommendation,
    createdAt: Date.now(),
    readBy: [sender.id],
  };

  messages.push(msg);
  saveMessages(messages);
  _updateConversationLastMessage(conversationId, msg);
  return msg;
}

/** Send a clip to multiple conversations at once */
export function sendClipToConversations(
  conversationIds: string[],
  sender: { id: string; username: string; displayName: string },
  clip: ClipShare,
  note?: string
): void {
  conversationIds.forEach(convId => {
    sendClipMessage(convId, sender, clip, note);
  });
}

/** Send a recommendation to multiple conversations at once */
export function sendRecommendationToConversations(
  conversationIds: string[],
  sender: { id: string; username: string; displayName: string },
  recommendation: MovieRecommendation
): void {
  conversationIds.forEach(convId => {
    sendRecommendationMessage(convId, sender, recommendation);
  });
}

/** Get all messages for a conversation */
export function getMessagesForConversation(conversationId: string): ChatMessage[] {
  const messages = getAllMessages();
  return messages
    .filter(m => m.conversationId === conversationId)
    .sort((a, b) => a.createdAt - b.createdAt);
}

/** Mark all messages in a conversation as read by a user */
export function markConversationAsRead(
  conversationId: string,
  accountId: string
): void {
  const messages = getAllMessages();
  let changed = false;

  messages.forEach(msg => {
    if (msg.conversationId === conversationId && !msg.readBy.includes(accountId)) {
      msg.readBy.push(accountId);
      changed = true;
    }
  });

  if (changed) saveMessages(messages);
}

/** Get unread message count for a conversation for a specific user */
export function getUnreadCount(conversationId: string, accountId: string): number {
  const messages = getAllMessages();
  return messages.filter(
    m => m.conversationId === conversationId && !m.readBy.includes(accountId)
  ).length;
}

/** Get total unread count across all conversations for a user */
export function getTotalUnreadCount(accountId: string): number {
  const conversations = getConversationsForAccount(accountId);
  return conversations.reduce(
    (total, conv) => total + getUnreadCount(conv.id, accountId),
    0
  );
}

/** Delete a message by ID (only sender can delete) */
export function deleteMessage(messageId: string, requesterId: string): boolean {
  const messages = getAllMessages();
  const idx = messages.findIndex(m => m.id === messageId);
  if (idx === -1) return false;
  if (messages[idx].senderId !== requesterId) return false;
  messages.splice(idx, 1);
  saveMessages(messages);
  return true;
}

// ─── Internal ────────────────────────────────────────────────────────────────

function _updateConversationLastMessage(
  conversationId: string,
  message: ChatMessage
): void {
  const conversations = getAllConversations();
  const idx = conversations.findIndex(c => c.id === conversationId);
  if (idx === -1) return;
  conversations[idx].lastMessageAt = message.createdAt;
  conversations[idx].lastMessagePreview = formatPreview(message);
  saveConversations(conversations);
}
