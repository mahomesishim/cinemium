
const USER_PROFILE_KEY = 'streamflix_user_profile';
const PROFILE_PICTURES_KEY = 'streamflix_profile_pictures';
const PASSWORD_VERIFIED_KEY = 'cinemium_site_pw_verified';
const SITE_PASSWORD_KEY = 'cinemium_site_password';
const DEFAULT_SITE_PASSWORD = 'Thefabissotuffandlovesfreezdriedpineapples67';

// Get the current site password (from storage or default)
export const getSitePassword = (): string => {
  return localStorage.getItem(SITE_PASSWORD_KEY) || DEFAULT_SITE_PASSWORD;
};

// Set a new site password — clears verified flag so gate reappears for everyone
export const setSitePassword = (newPassword: string): void => {
  localStorage.setItem(SITE_PASSWORD_KEY, newPassword);
  // Clear verified so the gate reappears on next load
  localStorage.removeItem(PASSWORD_VERIFIED_KEY);
};

export const verifyPassword = (password: string): boolean => {
  return password === getSitePassword();
};

export const setPasswordVerified = (verified: boolean): void => {
  if (verified) {
    // Store the hash of the current password so we can detect changes
    const pw = getSitePassword();
    localStorage.setItem(PASSWORD_VERIFIED_KEY, btoa(pw));
  } else {
    localStorage.removeItem(PASSWORD_VERIFIED_KEY);
  }
};

export const isPasswordVerified = (): boolean => {
  const stored = localStorage.getItem(PASSWORD_VERIFIED_KEY);
  if (!stored) return false;
  // Check that the stored hash matches the current password
  try {
    return atob(stored) === getSitePassword();
  } catch {
    return false;
  }
};

export const getUserProfile = () => {
  try {
    const stored = localStorage.getItem(USER_PROFILE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const saveUserProfile = (profile: any): void => {
  localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
};

export const updateUserProfile = (updates: any): void => {
  const current = getUserProfile();
  if (current) {
    saveUserProfile({ ...current, ...updates });
  }
};

export const clearUserProfile = (): void => {
  localStorage.removeItem(USER_PROFILE_KEY);
};

export const signOutUser = (): void => {
  localStorage.removeItem(PASSWORD_VERIFIED_KEY);
};

export const getProfilePictures = () => {
  try {
    const stored = localStorage.getItem('streamflix_avatars');
    if (stored) {
      const avatars = JSON.parse(stored);
      return avatars.map((a: { id: string; url: string; uploadedAt?: number }) => ({
        id: a.id,
        url: a.url,
        createdAt: a.uploadedAt || Date.now()
      }));
    }
    const oldStored = localStorage.getItem('streamflix_profile_pictures');
    return oldStored ? JSON.parse(oldStored) : [];
  } catch {
    return [];
  }
};

export const saveProfilePictures = (pictures: any[]): void => {
  localStorage.setItem(PROFILE_PICTURES_KEY, JSON.stringify(pictures));
};

export const addProfilePicture = (url: string) => {
  const pictures = getProfilePictures();
  const newPicture = {
    id: `avatar_${Date.now()}`,
    url,
    createdAt: Date.now()
  };
  pictures.push(newPicture);
  saveProfilePictures(pictures);
  return newPicture;
};

export const deleteProfilePicture = (id: string): void => {
  const pictures = getProfilePictures();
  const filtered = pictures.filter((p: any) => p.id !== id);
  saveProfilePictures(filtered);
};
