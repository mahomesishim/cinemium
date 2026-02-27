
import { useState } from 'react';
import { Perk } from '../../../types/uranium';
import { getUraniumBalance, spendUranium } from '../../../utils/uraniumStorage';
import { addPurchasedPerk } from '../../../utils/shopStorage';

interface PurchaseModalProps {
  perk: Perk;
  accountId: string;
  onClose: () => void;
  onSuccess: (perkId: string) => void;
}

function renderNamePreview(value: string, name: string, size: 'sm' | 'lg' = 'lg') {
  const textClass = size === 'lg' ? 'text-2xl font-bold' : 'text-base font-semibold';
  if (value.startsWith('gradient:')) {
    const gradient = value.replace('gradient:', '');
    return (
      <span
        className={textClass}
        style={{
          background: gradient,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
      >
        {name}
      </span>
    );
  }
  return (
    <span className={textClass} style={{ color: value }}>
      {name}
    </span>
  );
}

const PurchaseModal = ({ perk, accountId, onClose, onSuccess }: PurchaseModalProps) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const balance = getUraniumBalance(accountId);
  const canAfford = balance.balance >= perk.price;

  const handlePurchase = () => {
    if (!canAfford || loading) return;
    setLoading(true);

    const result = spendUranium(accountId, perk.price, `Purchased: ${perk.name}`, { perkId: perk.id });
    if (result.success) {
      addPurchasedPerk(accountId, perk.id);
      setSuccess(true);
      setTimeout(() => {
        onSuccess(perk.id);
      }, 1800);
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[100] px-4">
      <div
        className="relative w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(15,15,20,0.98)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 0 60px rgba(0,0,0,0.8)',
        }}
      >
        {/* Accent glow top */}
        <div
          className="absolute top-0 left-0 right-0 h-px"
          style={{ background: 'linear-gradient(90deg, transparent, var(--accent), transparent)' }}
        />

        {!success ? (
          <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-white text-xl font-bold">Confirm Purchase</h2>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all cursor-pointer"
              >
                <i className="ri-close-line text-lg"></i>
              </button>
            </div>

            {/* Item Preview */}
            <div className="flex flex-col items-center mb-6">
              {perk.type === 'exclusiveAvatar' ? (
                <div className="w-28 h-28 rounded-full overflow-hidden border-2 mb-4" style={{ borderColor: 'var(--accent)' }}>
                  {perk.previewUrl ? (
                    <img src={perk.previewUrl} alt={perk.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                      <i className="ri-user-line text-4xl text-gray-500"></i>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="w-full rounded-xl flex items-center justify-center mb-4 py-6"
                  style={{ background: 'rgba(255,255,255,0.04)' }}
                >
                  {renderNamePreview(perk.value, 'YourName')}
                </div>
              )}
              <p className="text-white font-semibold text-lg">{perk.name}</p>
              <p className="text-gray-500 text-sm mt-1 text-center">{perk.description}</p>
            </div>

            {/* Price */}
            <div className="flex flex-col items-center mb-6">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-2"
                style={{
                  background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
                  boxShadow: '0 0 24px var(--accent) 50%',
                }}
              >
                <i className="ri-flashlight-fill text-white text-2xl"></i>
              </div>
              <p className="text-white text-3xl font-bold">{perk.price.toLocaleString()}</p>
              <p className="text-gray-500 text-sm">Uranium</p>
            </div>

            {/* Balance */}
            <div
              className="flex items-center justify-between px-4 py-3 rounded-xl mb-6"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <span className="text-gray-400 text-sm">Your Balance</span>
              <div className="flex items-center gap-2">
                <span className={`font-bold text-base ${canAfford ? 'text-white' : 'text-red-400'}`}>
                  {balance.balance.toLocaleString()}
                </span>
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ background: 'var(--accent)' }}
                >
                  <i className="ri-flashlight-fill text-white text-xs"></i>
                </div>
              </div>
            </div>

            {!canAfford && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl mb-4 bg-red-500/10 border border-red-500/20">
                <i className="ri-error-warning-line text-red-400 text-sm"></i>
                <p className="text-red-400 text-sm">
                  You need {(perk.price - balance.balance).toLocaleString()} more Uranium
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 rounded-xl text-gray-300 font-semibold text-sm transition-all cursor-pointer whitespace-nowrap hover:text-white"
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                Cancel
              </button>
              <button
                onClick={handlePurchase}
                disabled={!canAfford || loading}
                className="flex-1 py-3 rounded-xl text-white font-semibold text-sm transition-all cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 active:scale-[0.98]"
                style={{ background: canAfford ? 'var(--accent)' : '#333' }}
              >
                {loading ? 'Processing...' : 'Confirm Purchase'}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mb-4 animate-[scaleIn_0.4s_ease-out]">
              <i className="ri-check-line text-green-400 text-4xl"></i>
            </div>
            <p className="text-white text-xl font-bold mb-1">Purchase Successful!</p>
            <p className="text-gray-400 text-sm">{perk.name} has been unlocked</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PurchaseModal;
