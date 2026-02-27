import { useState, useEffect } from 'react';
import { Content } from '../../../types/content';
import { getStoredContent } from '../../../utils/storage';
import {
  getBillboardItems,
  addToBillboard,
  removeFromBillboard,
  reorderBillboard,
  updateBillboardItem,
  BillboardItem,
} from '../../../utils/billboardStorage';

const BillboardTab = () => {
  const [allContent, setAllContent] = useState<Content[]>([]);
  const [billboardItems, setBillboardItems] = useState<BillboardItem[]>([]);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [expandedSettings, setExpandedSettings] = useState<string | null>(null);

  const load = async () => {
    const stored = await getStoredContent();
    setAllContent(Array.isArray(stored) ? stored : []);
    setBillboardItems(getBillboardItems().sort((a, b) => a.order - b.order));
  };

  useEffect(() => {
    load();
  }, []);

  const billboardContent = billboardItems
    .map((bi) => {
      const c = allContent.find((item) => item.id === bi.contentId);
      return c ? { ...c, _order: bi.order, _billboardItem: bi } : null;
    })
    .filter(Boolean) as (Content & { _order: number; _billboardItem: BillboardItem })[];

  const availableContent = allContent.filter(
    (c) => !billboardItems.some((bi) => bi.contentId === c.id)
  );

  const handleAdd = (contentId: string) => {
    addToBillboard(contentId);
    load();
  };

  const handleRemove = (contentId: string) => {
    removeFromBillboard(contentId);
    if (expandedSettings === contentId) setExpandedSettings(null);
    load();
  };

  const handleReorder = (contentId: string, direction: 'up' | 'down') => {
    reorderBillboard(contentId, direction);
    load();
  };

  const handleBackdropSelect = (contentId: string, index: number) => {
    updateBillboardItem(contentId, { selectedBackdropIndex: index });
    load();
  };

  const handleToggleLogo = (contentId: string, useLogo: boolean) => {
    updateBillboardItem(contentId, { useLogo });
    load();
  };

  const toggleSettings = (contentId: string) => {
    setExpandedSettings(prev => prev === contentId ? null : contentId);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Billboard</h2>
          <p className="text-gray-400 text-sm">
            Choose which shows and movies appear in the homepage billboard carousel
          </p>
        </div>
        <button
          onClick={() => setShowAddPanel(!showAddPanel)}
          className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-all duration-300 cursor-pointer whitespace-nowrap shadow-lg hover:shadow-red-600/50 transform hover:scale-105"
        >
          <i className={`${showAddPanel ? 'ri-close-line' : 'ri-add-line'} text-xl`}></i>
          {showAddPanel ? 'Done' : 'Add to Billboard'}
        </button>
      </div>

      {showAddPanel && (
        <div className="mb-8 p-5 bg-[#1a1a1a] border border-gray-800 rounded-xl">
          <h3 className="text-lg font-semibold text-white mb-4">
            Select content to feature on the billboard
          </h3>
          {availableContent.length === 0 ? (
            <p className="text-gray-500 text-sm py-4 text-center">
              {allContent.length === 0
                ? 'No content uploaded yet. Upload movies or TV shows first.'
                : 'All content is already on the billboard.'}
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {availableContent.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleAdd(item.id)}
                  className="group relative bg-[#222] rounded-lg overflow-hidden border border-gray-800 hover:border-red-600 transition-all duration-200 cursor-pointer text-left"
                >
                  <div className="relative w-full h-28 bg-gray-900">
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <i className="ri-film-line text-2xl text-gray-700"></i>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center">
                        <i className="ri-add-line text-white text-xl"></i>
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5">
                    <p className="text-white text-xs font-medium truncate">{item.title}</p>
                    <p className="text-gray-500 text-[10px] mt-0.5 uppercase">
                      {item.type === 'movie' ? 'Movie' : 'TV Show'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {billboardContent.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-gray-800 rounded-xl">
          <div className="w-20 h-20 rounded-full bg-gray-900 flex items-center justify-center mb-4">
            <i className="ri-slideshow-3-line text-4xl text-gray-600"></i>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No Billboard Items</h3>
          <p className="text-gray-400 text-sm mb-6 max-w-md text-center">
            Add movies or TV shows to feature them in the homepage billboard carousel
          </p>
          <button
            onClick={() => setShowAddPanel(true)}
            className="px-6 py-2.5 bg-white text-black font-semibold rounded-lg hover:bg-gray-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Add First Item
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {billboardContent.map((item, idx) => {
            const bi = item._billboardItem;
            const hasLogo = !!item.logoUrl;
            const hasBackdrops = item.backdropUrls && item.backdropUrls.length > 0;
            const isExpanded = expandedSettings === item.id;
            const selectedIdx = bi.selectedBackdropIndex ?? 0;
            const displayBackdrop = hasBackdrops
              ? item.backdropUrls[Math.min(selectedIdx, item.backdropUrls.length - 1)]
              : item.coverUrl;

            return (
              <div key={item.id} className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden hover:border-gray-700 transition-all duration-200">
                <div className="flex items-center gap-4 p-4">
                  <div className="flex flex-col items-center gap-1">
                    <button
                      onClick={() => handleReorder(item.id, 'up')}
                      disabled={idx === 0}
                      className={`w-7 h-7 flex items-center justify-center rounded transition-colors cursor-pointer ${
                        idx === 0
                          ? 'text-gray-700 cursor-not-allowed'
                          : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <i className="ri-arrow-up-s-line text-lg"></i>
                    </button>
                    <span className="text-gray-500 text-xs font-bold">{idx + 1}</span>
                    <button
                      onClick={() => handleReorder(item.id, 'down')}
                      disabled={idx === billboardContent.length - 1}
                      className={`w-7 h-7 flex items-center justify-center rounded transition-colors cursor-pointer ${
                        idx === billboardContent.length - 1
                          ? 'text-gray-700 cursor-not-allowed'
                          : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <i className="ri-arrow-down-s-line text-lg"></i>
                    </button>
                  </div>

                  <div className="w-36 h-20 rounded-lg overflow-hidden bg-gray-900 flex-shrink-0 relative">
                    {displayBackdrop ? (
                      <img
                        src={displayBackdrop}
                        alt={item.title}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <i className="ri-film-line text-2xl text-gray-700"></i>
                      </div>
                    )}
                    {hasBackdrops && item.backdropUrls.length > 1 && (
                      <div className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/70 rounded text-[9px] text-gray-300 font-medium">
                        {selectedIdx + 1}/{item.backdropUrls.length}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-white font-semibold text-sm truncate">{item.title}</h3>
                      {bi.useLogo && hasLogo && (
                        <span className="px-1.5 py-0.5 bg-emerald-600/20 text-emerald-400 text-[10px] rounded font-medium whitespace-nowrap">
                          Logo
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                      <span className="uppercase">
                        {item.type === 'movie' ? 'Movie' : 'TV Show'}
                      </span>
                      <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                      <span>{item.year}</span>
                      <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                      <span className="text-green-500 font-medium">{item.rating}%</span>
                    </div>
                    <p className="text-gray-500 text-xs mt-1 line-clamp-1">{item.description}</p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!hasBackdrops && (
                      <span className="px-2.5 py-1 bg-yellow-600/20 text-yellow-500 text-[10px] font-semibold rounded-full whitespace-nowrap">
                        No Backdrop
                      </span>
                    )}
                    <button
                      onClick={() => toggleSettings(item.id)}
                      className={`w-9 h-9 flex items-center justify-center rounded-lg border transition-all duration-200 cursor-pointer ${
                        isExpanded
                          ? 'bg-white/10 border-white/30 text-white'
                          : 'bg-white/5 border-gray-700 text-gray-400 hover:bg-white/10 hover:text-white'
                      }`}
                      title="Billboard Settings"
                    >
                      <i className="ri-settings-3-line text-lg"></i>
                    </button>
                    <button
                      onClick={() => handleRemove(item.id)}
                      className="w-9 h-9 flex items-center justify-center rounded-lg bg-red-600/10 border border-red-600/30 hover:bg-red-600/20 hover:border-red-500 transition-all duration-200 cursor-pointer"
                      title="Remove from Billboard"
                    >
                      <i className="ri-close-line text-red-500 text-lg"></i>
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-gray-800/60 bg-black/20">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-3">
                      {/* Backdrop Selection */}
                      <div>
                        <h4 className="text-white text-xs font-semibold mb-2 flex items-center gap-1.5">
                          <i className="ri-image-line text-sm"></i>
                          Billboard Backdrop
                        </h4>
                        {hasBackdrops && item.backdropUrls.length > 1 ? (
                          <div className="grid grid-cols-3 gap-2">
                            {item.backdropUrls.map((url, bdIdx) => (
                              <button
                                key={bdIdx}
                                onClick={() => handleBackdropSelect(item.id, bdIdx)}
                                className={`relative w-full h-16 rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer ${
                                  selectedIdx === bdIdx
                                    ? 'border-red-500 ring-1 ring-red-500/30'
                                    : 'border-gray-700 hover:border-gray-500'
                                }`}
                              >
                                <img
                                  src={url}
                                  alt={`Backdrop ${bdIdx + 1}`}
                                  className="w-full h-full object-cover object-top"
                                />
                                {selectedIdx === bdIdx && (
                                  <div className="absolute inset-0 bg-red-600/20 flex items-center justify-center">
                                    <div className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center">
                                      <i className="ri-check-line text-white text-xs"></i>
                                    </div>
                                  </div>
                                )}
                                <div className="absolute bottom-0.5 left-0.5 px-1 py-0.5 bg-black/70 rounded text-[9px] text-gray-300">
                                  {bdIdx + 1}
                                </div>
                              </button>
                            ))}
                          </div>
                        ) : hasBackdrops ? (
                          <div className="flex items-center gap-2 p-2 bg-black/20 rounded-lg border border-gray-800">
                            <div className="w-20 h-12 rounded overflow-hidden bg-gray-900 flex-shrink-0">
                              <img src={item.backdropUrls[0]} alt="" className="w-full h-full object-cover object-top" />
                            </div>
                            <p className="text-gray-500 text-xs">
                              Only 1 backdrop available. Add more backdrops when editing this content.
                            </p>
                          </div>
                        ) : (
                          <p className="text-gray-500 text-xs p-2 bg-black/20 rounded-lg border border-gray-800">
                            <i className="ri-information-line mr-1"></i>
                            No backdrops uploaded. Edit this content to add backdrop images.
                          </p>
                        )}
                      </div>

                      {/* Logo Toggle */}
                      <div>
                        <h4 className="text-white text-xs font-semibold mb-2 flex items-center gap-1.5">
                          <i className="ri-text text-sm"></i>
                          Title Display
                        </h4>
                        {hasLogo ? (
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleToggleLogo(item.id, false)}
                                className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                  !bi.useLogo
                                    ? 'border-red-500 bg-red-600/10 text-white'
                                    : 'border-gray-700 bg-black/20 text-gray-400 hover:border-gray-500'
                                }`}
                              >
                                <i className="ri-font-size text-base"></i>
                                <span className="text-xs font-medium">Text Title</span>
                              </button>
                              <button
                                onClick={() => handleToggleLogo(item.id, true)}
                                className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                                  bi.useLogo
                                    ? 'border-red-500 bg-red-600/10 text-white'
                                    : 'border-gray-700 bg-black/20 text-gray-400 hover:border-gray-500'
                                }`}
                              >
                                <i className="ri-image-2-line text-base"></i>
                                <span className="text-xs font-medium">Logo Image</span>
                              </button>
                            </div>
                            {bi.useLogo && (
                              <div className="p-2 bg-black/30 rounded-lg border border-gray-800">
                                <div className="h-12 flex items-center">
                                  <img
                                    src={item.logoUrl}
                                    alt={`${item.title} logo`}
                                    className="h-full object-contain"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-3 bg-black/20 rounded-lg border border-gray-800">
                            <p className="text-gray-500 text-xs">
                              <i className="ri-information-line mr-1"></i>
                              No logo uploaded for this title. Edit the content to add a logo image, then you can choose to display it instead of the text title.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {billboardContent.length > 0 && (
        <p className="text-gray-600 text-xs mt-4 text-center">
          <i className="ri-information-line mr-1"></i>
          Click the <i className="ri-settings-3-line"></i> icon on each item to choose which backdrop appears and whether to show a logo instead of the title.
        </p>
      )}
    </div>
  );
};

export default BillboardTab;
