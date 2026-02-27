const DB_NAME = 'streamflix_avatars';
const DB_VERSION = 1;
const STORE_NAME = 'avatars';
const LEGACY_STORAGE_KEY = 'profile_avatars';

interface Avatar {
  id: string;
  url: string;
  isDefault: boolean;
}

// Open IndexedDB
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Migrate legacy localStorage avatars to IndexedDB
const migrateLegacyAvatars = async (): Promise<void> => {
  try {
    const legacyData = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyData) return;

    const avatars: Avatar[] = JSON.parse(legacyData);
    if (!Array.isArray(avatars) || avatars.length === 0) return;

    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    // Check if we already migrated
    const checkRequest = store.get(avatars[0].id);
    await new Promise((resolve) => {
      checkRequest.onsuccess = () => {
        if (!checkRequest.result) {
          // Not migrated yet, add all avatars
          avatars.forEach(avatar => store.put(avatar));
        }
        resolve(undefined);
      };
      checkRequest.onerror = () => resolve(undefined);
    });

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(undefined);
      tx.onerror = () => reject(tx.error);
    });

    console.log('✅ Migrated legacy avatars to IndexedDB');
  } catch (error) {
    console.warn('Failed to migrate legacy avatars:', error);
  }
};

// Get all avatars from IndexedDB
export const getAvatars = async (): Promise<Avatar[]> => {
  try {
    // Try migration first
    await migrateLegacyAvatars();

    const db = await openDB();
    
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const avatars = request.result || [];
        
        // Fallback to localStorage if IndexedDB is empty
        if (avatars.length === 0) {
          const legacyData = localStorage.getItem(LEGACY_STORAGE_KEY);
          if (legacyData) {
            try {
              const parsed = JSON.parse(legacyData);
              resolve(Array.isArray(parsed) ? parsed : []);
              return;
            } catch {
              resolve([]);
              return;
            }
          }
        }
        
        resolve(avatars);
      };
      
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Failed to get avatars from IndexedDB:', error);
    
    // Fallback to localStorage
    const legacyData = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyData) {
      try {
        const parsed = JSON.parse(legacyData);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    
    return [];
  }
};

// Add a new avatar to IndexedDB
export const addAvatar = async (url: string, isDefault: boolean = false): Promise<void> => {
  try {
    const db = await openDB();
    const avatar: Avatar = {
      id: `avatar_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      url,
      isDefault
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.add(avatar);

      tx.oncomplete = () => {
        console.log('✅ Avatar saved to IndexedDB');
        resolve();
      };
      
      tx.onerror = () => {
        console.error('❌ Failed to save avatar to IndexedDB:', tx.error);
        reject(tx.error);
      };
    });
  } catch (error) {
    console.error('❌ Failed to add avatar:', error);
    throw error;
  }
};

// Delete an avatar from IndexedDB
export const deleteAvatar = async (id: string): Promise<void> => {
  try {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);

      tx.oncomplete = () => {
        console.log('✅ Avatar deleted from IndexedDB');
        resolve();
      };
      
      tx.onerror = () => {
        console.error('❌ Failed to delete avatar:', tx.error);
        reject(tx.error);
      };
    });
  } catch (error) {
    console.error('❌ Failed to delete avatar:', error);
    throw error;
  }
};
