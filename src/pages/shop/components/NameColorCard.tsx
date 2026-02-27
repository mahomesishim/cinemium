
import { Perk } from '../../../types/uranium';

interface NameColorCardProps {
  perk: Perk;
  purchased: boolean;
  equipped: boolean;
  displayName: string;
  onPurchase: (perk: Perk) => void;
  onEquip: (perkId: string) => void;
  onUnequip: () => void;
}

/**
 * Renders a preview of the name using either a solid colour, a gradient, or rainbow.
 */
function NamePreview({
  value,
  displayName,
}: {
  value: string;
  displayName: string;
}) {
  const safeValue = typeof value === 'string' ? value : '#fff';

  if (safeValue === 'rainbow') {
    return (
      <span className="text-xl font-bold rainbow-text">{displayName}</span>
    );
  }

  if (safeValue.startsWith('gradient:')) {
    const gradient = safeValue.replace('gradient:', '');
    return (
      <span
        className="text-xl font-bold"
        style={{
          background: gradient,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.2))',
        }}
      >
        {displayName}
      </span>
    );
  }

  return (
    <span
      className="text-xl font-bold"
      style={{
        color: safeValue,
        textShadow: `0 0 20px ${safeValue}60`,
      }}
    >
      {displayName}
    </span>
  );
}

const NameColorCard = ({
  perk,
  purchased,
  equipped,
  displayName,
  onPurchase,
  onEquip,
  onUnequip,
}: NameColorCardProps) => {
  // Defensive defaults in case the perk object is malformed
  const perkName = perk?.name ?? 'Unknown Perk';
  const perkPrice = perk?.price ?? 0;
  const perkValue = perk?.value ?? '#fff';
  const perkId = perk?.id ?? '';

  const isRainbow = perkValue === 'rainbow';

  return (
    <div
      className="group relative rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: equipped
          ? '1px solid var(--accent)'
          : '1px solid rgba(255,255,255,0.08)',
        // Use a valid CSS box‑shadow value; the original string caused a parsing error
        boxShadow: equipped ? '0 0 20px var(--accent)30' : 'none',
      }}
    >
      {/* Rainbow shimmer border for rainbow card */}
      {isRainbow && (
        <div
          className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, #ff0000, #ff8800, #ffff00, #00ff00, #0088ff, #aa00ff, #ff0000)',
            backgroundSize: '300% 100%',
            animation: 'rainbowShift 3s linear infinite',
            opacity: 0.15,
          }}
        />
      )}

      {/* Preview area */}
      <div
        className="relative flex items-center justify-center py-8 px-4"
        style={{ background: 'rgba(0,0,0,0.3)' }}
      >
        <NamePreview
          value={perkValue}
          displayName={displayName || 'YourName'}
        />

        {/* Equipped badge */}
        {equipped && (
          <div
            className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold text-white flex items-center gap-1"
            style={{ background: 'var(--accent)' }}
          >
            <i className="ri-check-line text-[10px]" />
            Equipped
          </div>
        )}

        {/* Purchased badge */}
        {purchased && !equipped && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-green-500/90 flex items-center justify-center">
            <i className="ri-check-line text-white text-xs" />
          </div>
        )}

        {/* Lock overlay for unpurchased */}
        {!purchased && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="w-8 h-8 flex items-center justify-center">
              <i className="ri-lock-2-line text-white/40 text-2xl"></i>
            </div>
          </div>
        )}
      </div>

      {/* Info + action */}
      <div className="relative p-3">
        <p className="text-white text-sm font-semibold mb-2">{perkName}</p>

        {!purchased ? (
          <button
            onClick={() => onPurchase(perk)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap hover:opacity-90 active:scale-[0.97]"
            style={{ background: 'var(--accent)' }}
          >
            <div className="w-4 h-4 flex items-center justify-center">
              <i className="ri-flashlight-fill text-xs" />
            </div>
            {perkPrice.toLocaleString()}
          </button>
        ) : equipped ? (
          <button
            onClick={onUnequip}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-gray-400 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap hover:text-white"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <i className="ri-check-double-line text-xs" />
            Unequip
          </button>
        ) : (
          <button
            onClick={() => onEquip(perkId)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap hover:opacity-90 active:scale-[0.97]"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.15)',
            }}
          >
            <i className="ri-palette-line text-xs" />
            Equip
          </button>
        )}
      </div>
    </div>
  );
};

export default NameColorCard;
