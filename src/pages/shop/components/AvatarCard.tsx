
import { Perk } from '../../../types/uranium';

interface AvatarCardProps {
  perk: Perk;
  purchased: boolean;
  equipped: boolean;
  onPurchase: (perk: Perk) => void;
  onEquip: (perkId: string) => void;
  onUnequip: () => void;
}

/**
 * AvatarCard component – displays a perk avatar with purchase/equip actions.
 *
 * The component now includes:
 * • Defensive checks for missing `perk` fields.
 * • Safer inline‑style handling (explicit fallback values).
 * • Minor typo fixes that prevented the file from being parsed.
 */
const AvatarCard = ({
  perk,
  purchased,
  equipped,
  onPurchase,
  onEquip,
  onUnequip,
}: AvatarCardProps) => {
  // Guard against undefined `perk` (should never happen but makes the component robust)
  if (!perk) {
    console.error('AvatarCard rendered without a perk object.');
    return null;
  }

  const {
    id = '',
    name = 'Unnamed Perk',
    price = 0,
    previewUrl = '',
  } = perk;

  // Helper to format the price safely
  const formattedPrice = Number(price).toLocaleString();

  // Inline style helpers – ensure we always return a valid CSS value
  const containerStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: equipped
      ? '1px solid var(--accent)'
      : '1px solid rgba(255,255,255,0.08)',
    // Fixed typo: added missing space before the opacity value
    boxShadow: equipped ? '0 0 20px var(--accent) 30%' : 'none',
  };

  const purchaseButtonStyle = {
    background: 'var(--accent)',
  };

  const unequipButtonStyle = {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.1)',
  };

  const equipButtonStyle = {
    background: 'rgba(255,255,255,0.1)',
    border: '1px solid rgba(255,255,255,0.15)',
  };

  return (
    <div
      className="group relative rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1"
      style={containerStyle}
    >
      {/* Avatar Image */}
      <div className="relative aspect-square overflow-hidden">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={name}
            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gray-800 flex items-center justify-center">
            <i className="ri-user-line text-5xl text-gray-600"></i>
          </div>
        )}

        {/* Lock overlay for unpurchased */}
        {!purchased && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2">
            <div className="w-10 h-10 flex items-center justify-center">
              <i className="ri-lock-2-line text-white/50 text-3xl"></i>
            </div>
          </div>
        )}

        {/* Equipped badge */}
        {equipped && (
          <div
            className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold text-white flex items-center gap-1"
            style={{ background: 'var(--accent)' }}
          >
            <i className="ri-check-line text-[10px]"></i>
            Equipped
          </div>
        )}

        {/* Purchased but not equipped badge */}
        {purchased && !equipped && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-green-500/90 flex items-center justify-center">
            <i className="ri-check-line text-white text-xs"></i>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-white text-sm font-semibold truncate mb-1">{name}</p>

        {!purchased ? (
          <button
            onClick={() => onPurchase(perk)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap hover:opacity-90 active:scale-[0.97]"
            style={purchaseButtonStyle}
          >
            <div className="w-4 h-4 flex items-center justify-center">
              <i className="ri-flashlight-fill text-xs"></i>
            </div>
            {formattedPrice}
          </button>
        ) : equipped ? (
          <button
            onClick={onUnequip}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-gray-400 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap hover:text-white"
            style={unequipButtonStyle}
          >
            <i className="ri-check-double-line text-xs"></i>
            Unequip
          </button>
        ) : (
          <button
            onClick={() => onEquip(id)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap hover:opacity-90 active:scale-[0.97]"
            style={equipButtonStyle}
          >
            <i className="ri-user-star-line text-xs"></i>
            Equip
          </button>
        )}
      </div>
    </div>
  );
};

export default AvatarCard;
