const BILLBOARD_KEY = 'streamflix_billboard';

export interface BillboardItem {
  contentId: string;
  order: number;
  selectedBackdropIndex?: number;
  useLogo?: boolean;
}

export const getBillboardItems = (): BillboardItem[] => {
  try {
    const data = localStorage.getItem(BILLBOARD_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveBillboardItems = (items: BillboardItem[]): void => {
  localStorage.setItem(BILLBOARD_KEY, JSON.stringify(items));
};

export const addToBillboard = (contentId: string): void => {
  const items = getBillboardItems();
  if (items.find(i => i.contentId === contentId)) return;
  items.push({ contentId, order: items.length });
  saveBillboardItems(items);
};

export const removeFromBillboard = (contentId: string): void => {
  let items = getBillboardItems().filter(i => i.contentId !== contentId);
  items = items.map((item, idx) => ({ ...item, order: idx }));
  saveBillboardItems(items);
};

export const reorderBillboard = (contentId: string, direction: 'up' | 'down'): void => {
  const items = getBillboardItems().sort((a, b) => a.order - b.order);
  const idx = items.findIndex(i => i.contentId === contentId);
  if (idx === -1) return;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= items.length) return;
  const temp = items[idx].order;
  items[idx].order = items[swapIdx].order;
  items[swapIdx].order = temp;
  saveBillboardItems(items);
};

export const isBillboardItem = (contentId: string): boolean => {
  return getBillboardItems().some(i => i.contentId === contentId);
};

export const updateBillboardItem = (contentId: string, updates: Partial<BillboardItem>): void => {
  const items = getBillboardItems();
  const idx = items.findIndex(i => i.contentId === contentId);
  if (idx === -1) return;
  items[idx] = { ...items[idx], ...updates };
  saveBillboardItems(items);
};
