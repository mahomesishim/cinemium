export interface UserProfile {
  displayName: string;
  avatarId: string;
  passwordVerified: boolean;
}

export interface ProfilePicture {
  id: string;
  url: string;
  createdAt: number;
}

export interface FriendRequest {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  createdAt: number;
}

export interface Account {
  id: string;
  username: string;
  passwordHash: string;
  displayName: string;
  avatarId: string;
  accentColor: string;
  role: 'admin' | 'guest';
  restricted: boolean;
  createdAt: number;
  friends: string[];
  friendRequests: {
    incoming: string[];
    outgoing: string[];
  };
  uraniumBalance: number;
  purchasedPerks: string[];
  equippedNameColor: string;
  exclusiveAvatars: string[];
}
