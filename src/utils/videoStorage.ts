const DB_NAME = 'streamflix_videos';
const DB_VERSION = 1;
const STORE_NAME = 'videos';

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

/**
 * Stores a video file in IndexedDB.
 * Returns a custom scheme URL (`idb://<key>`) that can later be resolved via `getVideoUrl`.
 */
export const storeVideo = async (key: string, file: File): Promise<string> => {
  if (!key) throw new Error('Key must be provided');
  if (!file) throw new Error('File must be provided');

  const db = await openDB();
  const arrayBuffer = await file.arrayBuffer();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    // Store the raw bytes plus MIME type for later reconstruction.
    store.put({ data: arrayBuffer, type: file.type }, key);

    tx.oncomplete = () => resolve(`idb://${key}`);
    tx.onerror = () => reject(tx.error);
    // Ensure the transaction is closed even on abort.
    tx.onabort = () => reject(tx.error);
  });
};

/**
 * Retrieves a video URL from IndexedDB.
 * If the key does not start with the custom scheme, it's returned unchanged (allows direct URLs).
 */
export const getVideoUrl = async (key: string): Promise<string | null> => {
  if (!key) return null;
  if (!key.startsWith('idb://')) return key;

  const actualKey = key.replace('idb://', '');
  const db = await openDB();

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(actualKey);

    request.onsuccess = () => {
      const result = request.result;
      if (result && result.data) {
        const blob = new Blob([result.data], {
          type: result.type || 'video/mp4',
        });
        resolve(URL.createObjectURL(blob));
      } else {
        resolve(null);
      }
    };
    request.onerror = () => resolve(null);
  });
};

/**
 * Stores an image file in IndexedDB.
 * Mirrors `storeVideo` but uses a generic image MIME fallback.
 */
export const storeImage = async (key: string, file: File): Promise<string> => {
  if (!key) throw new Error('Key must be provided');
  if (!file) throw new Error('File must be provided');

  const db = await openDB();
  const arrayBuffer = await file.arrayBuffer();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({ data: arrayBuffer, type: file.type }, key);

    tx.oncomplete = () => resolve(`idb://${key}`);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

/**
 * Retrieves an image URL from IndexedDB.
 */
export const getImageUrl = async (key: string): Promise<string | null> => {
  if (!key) return null;
  if (!key.startsWith('idb://')) return key;

  const actualKey = key.replace('idb://', '');
  const db = await openDB();

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(actualKey);

    request.onsuccess = () => {
      const result = request.result;
      if (result && result.data) {
        const blob = new Blob([result.data], {
          type: result.type || 'image/jpeg',
        });
        resolve(URL.createObjectURL(blob));
      } else {
        resolve(null);
      }
    };
    request.onerror = () => resolve(null);
  });
};

/**
 * Deletes a stored video (or image) from IndexedDB.
 */
export const deleteVideo = async (key: string): Promise<void> => {
  if (!key || !key.startsWith('idb://')) return;
  const actualKey = key.replace('idb://', '');
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(actualKey);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};
