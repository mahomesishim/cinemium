
import { useState } from 'react';
import { getSitePassword, setSitePassword } from '../../../utils/userStorage';

const SiteSettingsTab = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [errors, setErrors] = useState<{ current?: string; new?: string; confirm?: string }>({});

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSave = () => {
    const newErrors: { current?: string; new?: string; confirm?: string } = {};

    const actual = getSitePassword();
    if (!currentPassword) {
      newErrors.current = 'Please enter the current password';
    } else if (currentPassword !== actual) {
      newErrors.current = 'Current password is incorrect';
    }

    if (!newPassword) {
      newErrors.new = 'Please enter a new password';
    } else if (newPassword.length < 8) {
      newErrors.new = 'Password must be at least 8 characters';
    }

    if (!confirmPassword) {
      newErrors.confirm = 'Please confirm the new password';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirm = 'Passwords do not match';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setSitePassword(newPassword);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Site password updated! All users will need to re-enter it on next visit.', 'success');
  };

  return (
    <div className="relative max-w-2xl">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-24 right-8 z-50 px-5 py-3 rounded-lg shadow-xl text-white text-sm font-medium flex items-center gap-2 transition-all duration-300 max-w-sm ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          <i className={`ri-${toast.type === 'success' ? 'check-circle' : 'error-warning'}-line text-base flex-shrink-0`}></i>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-white mb-1">Site Settings</h2>
        <p className="text-gray-500 text-sm">
          Manage the website entry password. Anyone visiting the site must enter this password once before they can access it.
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 bg-yellow-500/10 border border-yellow-500/25 rounded-xl px-5 py-4 mb-8">
        <i className="ri-information-line text-yellow-400 text-lg flex-shrink-0 mt-0.5"></i>
        <div>
          <p className="text-yellow-300 text-sm font-semibold mb-0.5">How the site password works</p>
          <p className="text-yellow-200/70 text-xs leading-relaxed">
            When someone visits Cinemium for the first time, they must enter this password. Once entered correctly, it is permanently remembered on their device — they will never see it again unless you change it here. Changing the password will require all visitors to re-enter it on their next visit.
          </p>
        </div>
      </div>

      {/* Change password form */}
      <div className="bg-[#111] border border-gray-800 rounded-xl p-6 space-y-5">
        <h3 className="text-white font-semibold text-base flex items-center gap-2">
          <div className="w-7 h-7 flex items-center justify-center">
            <i className="ri-lock-password-line text-lg" style={{ color: 'var(--accent)' }}></i>
          </div>
          Change Site Password
        </h3>

        {/* Current password */}
        <div>
          <label className="block text-gray-400 text-xs font-medium mb-1.5">
            Current Password
          </label>
          <div className="relative">
            <input
              type={showCurrent ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => { setCurrentPassword(e.target.value); setErrors(prev => ({ ...prev, current: undefined })); }}
              placeholder="Enter current site password"
              className={`w-full px-4 py-3 bg-[#1a1a1a] text-white rounded-lg border text-sm focus:outline-none transition-all pr-11 ${
                errors.current ? 'border-red-500' : 'border-gray-700 focus:border-gray-500'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-300 cursor-pointer"
            >
              <i className={showCurrent ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
            </button>
          </div>
          {errors.current && (
            <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
              <i className="ri-error-warning-line"></i>{errors.current}
            </p>
          )}
        </div>

        {/* New password */}
        <div>
          <label className="block text-gray-400 text-xs font-medium mb-1.5">
            New Password
          </label>
          <div className="relative">
            <input
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setErrors(prev => ({ ...prev, new: undefined })); }}
              placeholder="Enter new site password"
              className={`w-full px-4 py-3 bg-[#1a1a1a] text-white rounded-lg border text-sm focus:outline-none transition-all pr-11 ${
                errors.new ? 'border-red-500' : 'border-gray-700 focus:border-gray-500'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-300 cursor-pointer"
            >
              <i className={showNew ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
            </button>
          </div>
          {errors.new && (
            <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
              <i className="ri-error-warning-line"></i>{errors.new}
            </p>
          )}
          {newPassword && !errors.new && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1 w-8 rounded-full transition-all ${
                      newPassword.length >= level * 4
                        ? level <= 1 ? 'bg-red-500' : level <= 2 ? 'bg-yellow-500' : level <= 3 ? 'bg-green-400' : 'bg-green-500'
                        : 'bg-gray-700'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-500">
                {newPassword.length < 4 ? 'Too short' : newPassword.length < 8 ? 'Weak' : newPassword.length < 12 ? 'Good' : 'Strong'}
              </span>
            </div>
          )}
        </div>

        {/* Confirm password */}
        <div>
          <label className="block text-gray-400 text-xs font-medium mb-1.5">
            Confirm New Password
          </label>
          <div className="relative">
            <input
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setErrors(prev => ({ ...prev, confirm: undefined })); }}
              placeholder="Re-enter new site password"
              className={`w-full px-4 py-3 bg-[#1a1a1a] text-white rounded-lg border text-sm focus:outline-none transition-all pr-11 ${
                errors.confirm ? 'border-red-500' : confirmPassword && confirmPassword === newPassword ? 'border-green-500/50' : 'border-gray-700 focus:border-gray-500'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-300 cursor-pointer"
            >
              <i className={showConfirm ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
            </button>
          </div>
          {errors.confirm && (
            <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
              <i className="ri-error-warning-line"></i>{errors.confirm}
            </p>
          )}
          {confirmPassword && confirmPassword === newPassword && !errors.confirm && (
            <p className="text-green-400 text-xs mt-1.5 flex items-center gap-1">
              <i className="ri-check-line"></i>Passwords match
            </p>
          )}
        </div>

        <div className="pt-2">
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-6 py-3 rounded-lg text-white font-semibold text-sm transition-all cursor-pointer whitespace-nowrap hover:opacity-90 active:scale-95"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <i className="ri-save-line"></i>
            Update Site Password
          </button>
        </div>
      </div>
    </div>
  );
};

export default SiteSettingsTab;
