import { FriendRequest } from '../types/user';
import { getAllAccounts, getAccountById, updateAccount } from './accountStorage';

const FRIEND_REQUESTS_KEY = 'cinemium_friend_requests';

// Generate unique ID for friend requests
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Get all friend requests
function getAllFriendRequests(): FriendRequest[] {
  try {
    const data = localStorage.getItem(FRIEND_REQUESTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

// Save all friend requests
function saveFriendRequests(requests: FriendRequest[]): void {
  localStorage.setItem(FRIEND_REQUESTS_KEY, JSON.stringify(requests));
}

// Send a friend request
export function sendFriendRequest(
  fromAccountId: string,
  toAccountId: string
): { success: boolean; error?: string } {
  // Validate accounts exist
  const fromAccount = getAccountById(fromAccountId);
  const toAccount = getAccountById(toAccountId);

  if (!fromAccount || !toAccount) {
    return { success: false, error: 'Account not found' };
  }

  // Can't send request to yourself
  if (fromAccountId === toAccountId) {
    return { success: false, error: 'Cannot send friend request to yourself' };
  }

  // Check if already friends
  if (fromAccount.friends.includes(toAccountId)) {
    return { success: false, error: 'Already friends' };
  }

  // Check if request already exists
  const requests = getAllFriendRequests();
  const existingRequest = requests.find(
    req =>
      (req.fromAccountId === fromAccountId && req.toAccountId === toAccountId) ||
      (req.fromAccountId === toAccountId && req.toAccountId === fromAccountId)
  );

  if (existingRequest) {
    return { success: false, error: 'Friend request already exists' };
  }

  // Create new request
  const newRequest: FriendRequest = {
    id: generateRequestId(),
    fromAccountId,
    toAccountId,
    createdAt: Date.now()
  };

  requests.push(newRequest);
  saveFriendRequests(requests);

  // Update accounts
  updateAccount(fromAccountId, {
    friendRequests: {
      ...fromAccount.friendRequests,
      outgoing: [...fromAccount.friendRequests.outgoing, newRequest.id]
    }
  });

  updateAccount(toAccountId, {
    friendRequests: {
      ...toAccount.friendRequests,
      incoming: [...toAccount.friendRequests.incoming, newRequest.id]
    }
  });

  return { success: true };
}

// Accept a friend request
export function acceptFriendRequest(
  requestId: string,
  accountId: string
): { success: boolean; error?: string } {
  const requests = getAllFriendRequests();
  const request = requests.find(req => req.id === requestId);

  if (!request) {
    return { success: false, error: 'Friend request not found' };
  }

  // Verify the account is the recipient
  if (request.toAccountId !== accountId) {
    return { success: false, error: 'Unauthorized' };
  }

  const fromAccount = getAccountById(request.fromAccountId);
  const toAccount = getAccountById(request.toAccountId);

  if (!fromAccount || !toAccount) {
    return { success: false, error: 'Account not found' };
  }

  // Add each other as friends
  updateAccount(request.fromAccountId, {
    friends: [...fromAccount.friends, request.toAccountId],
    friendRequests: {
      ...fromAccount.friendRequests,
      outgoing: fromAccount.friendRequests.outgoing.filter(id => id !== requestId)
    }
  });

  updateAccount(request.toAccountId, {
    friends: [...toAccount.friends, request.fromAccountId],
    friendRequests: {
      ...toAccount.friendRequests,
      incoming: toAccount.friendRequests.incoming.filter(id => id !== requestId)
    }
  });

  // Remove the request
  const updatedRequests = requests.filter(req => req.id !== requestId);
  saveFriendRequests(updatedRequests);

  return { success: true };
}

// Decline a friend request
export function declineFriendRequest(
  requestId: string,
  accountId: string
): { success: boolean; error?: string } {
  const requests = getAllFriendRequests();
  const request = requests.find(req => req.id === requestId);

  if (!request) {
    return { success: false, error: 'Friend request not found' };
  }

  // Verify the account is the recipient
  if (request.toAccountId !== accountId) {
    return { success: false, error: 'Unauthorized' };
  }

  const fromAccount = getAccountById(request.fromAccountId);
  const toAccount = getAccountById(request.toAccountId);

  if (!fromAccount || !toAccount) {
    return { success: false, error: 'Account not found' };
  }

  // Remove request from both accounts
  updateAccount(request.fromAccountId, {
    friendRequests: {
      ...fromAccount.friendRequests,
      outgoing: fromAccount.friendRequests.outgoing.filter(id => id !== requestId)
    }
  });

  updateAccount(request.toAccountId, {
    friendRequests: {
      ...toAccount.friendRequests,
      incoming: toAccount.friendRequests.incoming.filter(id => id !== requestId)
    }
  });

  // Remove the request
  const updatedRequests = requests.filter(req => req.id !== requestId);
  saveFriendRequests(updatedRequests);

  return { success: true };
}

// Cancel an outgoing friend request
export function cancelFriendRequest(
  requestId: string,
  accountId: string
): { success: boolean; error?: string } {
  const requests = getAllFriendRequests();
  const request = requests.find(req => req.id === requestId);

  if (!request) {
    return { success: false, error: 'Friend request not found' };
  }

  // Verify the account is the sender
  if (request.fromAccountId !== accountId) {
    return { success: false, error: 'Unauthorized' };
  }

  const fromAccount = getAccountById(request.fromAccountId);
  const toAccount = getAccountById(request.toAccountId);

  if (!fromAccount || !toAccount) {
    return { success: false, error: 'Account not found' };
  }

  // Remove request from both accounts
  updateAccount(request.fromAccountId, {
    friendRequests: {
      ...fromAccount.friendRequests,
      outgoing: fromAccount.friendRequests.outgoing.filter(id => id !== requestId)
    }
  });

  updateAccount(request.toAccountId, {
    friendRequests: {
      ...toAccount.friendRequests,
      incoming: toAccount.friendRequests.incoming.filter(id => id !== requestId)
    }
  });

  // Remove the request
  const updatedRequests = requests.filter(req => req.id !== requestId);
  saveFriendRequests(updatedRequests);

  return { success: true };
}

// Remove a friend
export function removeFriend(
  accountId: string,
  friendId: string
): { success: boolean; error?: string } {
  const account = getAccountById(accountId);
  const friend = getAccountById(friendId);

  if (!account || !friend) {
    return { success: false, error: 'Account not found' };
  }

  // Check if they are friends
  if (!account.friends.includes(friendId)) {
    return { success: false, error: 'Not friends' };
  }

  // Remove from both accounts
  updateAccount(accountId, {
    friends: account.friends.filter(id => id !== friendId)
  });

  updateAccount(friendId, {
    friends: friend.friends.filter(id => id !== accountId)
  });

  return { success: true };
}

// Get list of friends for an account
export function getFriends(accountId: string) {
  const account = getAccountById(accountId);
  if (!account) return [];

  return account.friends
    .map(friendId => getAccountById(friendId))
    .filter(friend => friend !== null);
}

// Get incoming friend requests for an account
export function getIncomingRequests(accountId: string) {
  const account = getAccountById(accountId);
  if (!account) return [];

  const allRequests = getAllFriendRequests();
  
  return account.friendRequests.incoming
    .map(requestId => {
      const request = allRequests.find(req => req.id === requestId);
      if (!request) return null;
      const fromAccount = getAccountById(request.fromAccountId);
      return { request, fromAccount };
    })
    .filter(item => item !== null && item.fromAccount !== null);
}

// Get outgoing friend requests for an account
export function getOutgoingRequests(accountId: string) {
  const account = getAccountById(accountId);
  if (!account) return [];

  const allRequests = getAllFriendRequests();
  
  return account.friendRequests.outgoing
    .map(requestId => {
      const request = allRequests.find(req => req.id === requestId);
      if (!request) return null;
      const toAccount = getAccountById(request.toAccountId);
      return { request, toAccount };
    })
    .filter(item => item !== null && item.toAccount !== null);
}

// Search users by username or display name
export function searchUsers(query: string, currentAccountId: string) {
  if (!query.trim()) return [];

  const accounts = getAllAccounts();
  const lowerQuery = query.toLowerCase();

  return accounts
    .filter(acc => 
      acc.id !== currentAccountId &&
      !acc.restricted &&
      (acc.username.toLowerCase().includes(lowerQuery) ||
       acc.displayName.toLowerCase().includes(lowerQuery))
    )
    .slice(0, 20); // Limit to 20 results
}

// Get friendship status between two accounts
export function getFriendshipStatus(
  accountId: string,
  otherAccountId: string
): 'friends' | 'request_sent' | 'request_received' | 'none' {
  const account = getAccountById(accountId);
  if (!account) return 'none';

  // Check if friends
  if (account.friends.includes(otherAccountId)) {
    return 'friends';
  }

  const allRequests = getAllFriendRequests();

  // Check if request sent
  const sentRequest = allRequests.find(
    req => req.fromAccountId === accountId && req.toAccountId === otherAccountId
  );
  if (sentRequest) return 'request_sent';

  // Check if request received
  const receivedRequest = allRequests.find(
    req => req.fromAccountId === otherAccountId && req.toAccountId === accountId
  );
  if (receivedRequest) return 'request_received';

  return 'none';
}
