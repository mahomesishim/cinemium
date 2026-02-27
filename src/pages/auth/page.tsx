
import { useState, useEffect } from 'react';
import { registerAccount, loginAccount, setCurrentAccount } from '../../utils/accountStorage';
import { getAvatars } from '../../utils/avatarStorage';
import { getAccentColor } from '../../utils/accentColor';

type Tab = 'login' | 'register';
type RegStep = 'details' | 'avatar';

interface Avatar {
  id: string;
  url: string;
}

interface AuthPageProps {
  onRegister: () => void;
  onLogin: () => void;
}

const AuthPage = ({ onRegister, onLogin }: AuthPageProps) => {
  const accent = getAccentColor();
  const [tab, setTab] = useState<Tab>('login');

  // Login state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Register state
  const [regStep, setRegStep] = useState<RegStep>('details');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regLoading, setRegLoading] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);

  // Avatar step
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [avatarsLoading, setAvatarsLoading] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState('');

  // ── Login ──────────────────────────────────────────────
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    setTimeout(() => {
      const result = loginAccount(loginUsername.trim(), loginPassword);
      if (result.success && result.account) {
        setCurrentAccount(result.account);
        onLogin();
      } else {
        if (result.error === 'restricted') {
          setLoginError('Your account has been restricted. Please contact an administrator.');
        } else {
          setLoginError(result.error ?? 'Login failed');
        }
      }
      setLoginLoading(false);
    }, 300);
  };

  // ── Register Step 1 → Step 2 ───────────────────────────
  const validateDetails = (): boolean => {
    const errors: Record<string, string> = {};
    if (!regDisplayName.trim()) errors.displayName = 'Display name is required';
    else if (regDisplayName.trim().length > 30) errors.displayName = 'Display name must be 30 characters or less';
    if (!regUsername.trim()) errors.username = 'Username is required';
    else if (!/^[a-zA-Z0-9_]{3,20}$/.test(regUsername.trim())) errors.username = '3–20 characters: letters, numbers, underscores only';
    if (!regPassword) errors.password = 'Password is required';
    else if (regPassword.length < 6) errors.password = 'Password must be at least 6 characters';
    if (!regConfirm) errors.confirm = 'Please confirm your password';
    else if (regPassword !== regConfirm) errors.confirm = 'Passwords do not match';
    setRegErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateDetails()) return;
    setAvatarsLoading(true);
    setRegStep('avatar');
    try {
      const list = await getAvatars();
      setAvatars(list);
    } catch {
      setAvatars([]);
    } finally {
      setAvatarsLoading(false);
    }
  };

  // ── Register Step 2 → Submit ───────────────────────────
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegLoading(true);
    setTimeout(() => {
      const result = registerAccount(
        regUsername.trim(),
        regPassword,
        regDisplayName.trim(),
        selectedAvatar
      );
      if (result.success && result.account) {
        setCurrentAccount(result.account);
        onRegister();
      } else {
        setRegStep('details');
        setRegErrors({ username: result.error ?? 'Registration failed' });
      }
      setRegLoading(false);
    }, 300);
  };

  const inputBase =
    'w-full px-4 py-3 bg-[#1e1e1e] text-white rounded-md border border-gray-700 focus:outline-none focus:border-[var(--accent)] transition-all text-sm placeholder-gray-500';
  const errorInput = 'border-red-500 focus:border-red-500';

  const passwordStrength = Math.min(
    4,
    (regPassword.length >= 6 ? 1 : 0) +
    (/[A-Z]/.test(regPassword) ? 1 : 0) +
    (/[0-9]/.test(regPassword) ? 1 : 0) +
    (/[^a-zA-Z0-9]/.test(regPassword) ? 1 : 0)
  );

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at 50% 0%, ${accent.hex}18 0%, transparent 65%)` }}
      />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center"
            style={{ background: `${accent.hex}22`, border: `1.5px solid ${accent.hex}55` }}
          >
            <i className="ri-film-line text-2xl" style={{ color: accent.hex }}></i>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Cinemium</h1>
          <p className="text-gray-500 text-sm mt-1">Your private streaming platform</p>
        </div>

        <div className="bg-[#181818] rounded-2xl border border-gray-800 overflow-hidden shadow-2xl">
          {/* Tabs */}
          <div className="flex border-b border-gray-800">
            {(['login', 'register'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTab(t);
                  setLoginError('');
                  setRegErrors({});
                  setRegStep('details');
                  setSelectedAvatar('');
                }}
                className={`flex-1 py-4 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  tab === t ? 'text-white border-b-2' : 'text-gray-500 hover:text-gray-300'
                }`}
                style={tab === t ? { borderColor: accent.hex, color: accent.hex } : {}}
              >
                {t === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <div className="p-7">
            {/* ── LOGIN ── */}
            {tab === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                {loginError && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                    <i className="ri-error-warning-line shrink-0"></i>
                    {loginError}
                  </div>
                )}
                <div>
                  <label className="block text-gray-400 text-xs font-medium mb-1.5">Username</label>
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => { setLoginUsername(e.target.value); setLoginError(''); }}
                    placeholder="your_username"
                    className={`${inputBase} ${loginError ? errorInput : ''}`}
                    autoComplete="username"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-xs font-medium mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showLoginPw ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => { setLoginPassword(e.target.value); setLoginError(''); }}
                      placeholder="••••••••"
                      className={`${inputBase} pr-11 ${loginError ? errorInput : ''}`}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPw(!showLoginPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-300 cursor-pointer"
                    >
                      <i className={showLoginPw ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3 rounded-lg font-semibold text-white transition-all cursor-pointer whitespace-nowrap text-sm mt-2 disabled:opacity-60"
                  style={{ background: loginLoading ? accent.hoverHex : accent.hex }}
                >
                  {loginLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-loader-4-line animate-spin"></i> Signing in…
                    </span>
                  ) : 'Sign In'}
                </button>
                <p className="text-center text-gray-500 text-xs pt-1">
                  No account?{' '}
                  <button type="button" onClick={() => setTab('register')} className="cursor-pointer hover:underline" style={{ color: accent.hex }}>
                    Create one
                  </button>
                </p>
              </form>
            )}

            {/* ── REGISTER STEP 1: Details ── */}
            {tab === 'register' && regStep === 'details' && (
              <form onSubmit={handleNextStep} className="space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: accent.hex }}>1</div>
                  <span className="text-gray-400 text-xs">Account Details</span>
                  <div className="flex-1 h-px bg-gray-700 mx-1"></div>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 bg-gray-800">2</div>
                  <span className="text-gray-600 text-xs">Profile Picture</span>
                </div>

                {/* Display Name */}
                <div>
                  <label className="block text-gray-400 text-xs font-medium mb-1.5">Display Name</label>
                  <input
                    type="text"
                    value={regDisplayName}
                    onChange={(e) => { setRegDisplayName(e.target.value); setRegErrors(p => ({ ...p, displayName: '' })); }}
                    placeholder="How you'll appear to others"
                    className={`${inputBase} ${regErrors.displayName ? errorInput : ''}`}
                    maxLength={30}
                    autoFocus
                  />
                  {regErrors.displayName && (
                    <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><i className="ri-error-warning-line"></i>{regErrors.displayName}</p>
                  )}
                </div>

                {/* Username */}
                <div>
                  <label className="block text-gray-400 text-xs font-medium mb-1.5">Username</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">@</span>
                    <input
                      type="text"
                      value={regUsername}
                      onChange={(e) => { setRegUsername(e.target.value); setRegErrors(p => ({ ...p, username: '' })); }}
                      placeholder="your_username"
                      className={`${inputBase} pl-7 ${regErrors.username ? errorInput : ''}`}
                      maxLength={20}
                      autoComplete="username"
                    />
                  </div>
                  {regErrors.username ? (
                    <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><i className="ri-error-warning-line"></i>{regErrors.username}</p>
                  ) : (
                    <p className="text-gray-600 text-xs mt-1">3–20 chars · letters, numbers, underscores</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-gray-400 text-xs font-medium mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showRegPw ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => { setRegPassword(e.target.value); setRegErrors(p => ({ ...p, password: '', confirm: '' })); }}
                      placeholder="Min. 6 characters"
                      className={`${inputBase} pr-11 ${regErrors.password ? errorInput : ''}`}
                      autoComplete="new-password"
                    />
                    <button type="button" onClick={() => setShowRegPw(!showRegPw)} className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-300 cursor-pointer">
                      <i className={showRegPw ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
                    </button>
                  </div>
                  {regErrors.password && (
                    <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><i className="ri-error-warning-line"></i>{regErrors.password}</p>
                  )}
                  {regPassword.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="flex gap-1">
                        {[1,2,3,4].map((level) => {
                          const colors = ['bg-red-500','bg-orange-500','bg-yellow-500','bg-green-500'];
                          return <div key={level} className={`h-1 flex-1 rounded-full transition-all ${level <= passwordStrength ? colors[passwordStrength - 1] : 'bg-gray-700'}`} />;
                        })}
                      </div>
                      <p className="text-gray-600 text-xs">{['Too weak','Weak','Fair','Strong'][passwordStrength - 1] ?? 'Too weak'}</p>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-gray-400 text-xs font-medium mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showRegConfirm ? 'text' : 'password'}
                      value={regConfirm}
                      onChange={(e) => { setRegConfirm(e.target.value); setRegErrors(p => ({ ...p, confirm: '' })); }}
                      placeholder="Re-enter your password"
                      className={`${inputBase} pr-11 ${regErrors.confirm ? errorInput : ''}`}
                      autoComplete="new-password"
                    />
                    <button type="button" onClick={() => setShowRegConfirm(!showRegConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-300 cursor-pointer">
                      <i className={showRegConfirm ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
                    </button>
                  </div>
                  {regErrors.confirm && (
                    <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><i className="ri-error-warning-line"></i>{regErrors.confirm}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-lg font-semibold text-white transition-all cursor-pointer whitespace-nowrap text-sm mt-1"
                  style={{ background: accent.hex }}
                >
                  Next: Pick Your Avatar <i className="ri-arrow-right-line ml-1"></i>
                </button>

                <p className="text-center text-gray-500 text-xs pt-1">
                  Already have an account?{' '}
                  <button type="button" onClick={() => setTab('login')} className="cursor-pointer hover:underline" style={{ color: accent.hex }}>
                    Sign in
                  </button>
                </p>
              </form>
            )}

            {/* ── REGISTER STEP 2: Avatar ── */}
            {tab === 'register' && regStep === 'avatar' && (
              <form onSubmit={handleRegister} className="space-y-5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: `${accent.hex}33`, color: accent.hex }}>
                    <i className="ri-check-line text-xs"></i>
                  </div>
                  <span className="text-gray-600 text-xs">Account Details</span>
                  <div className="flex-1 h-px bg-gray-700 mx-1"></div>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: accent.hex }}>2</div>
                  <span className="text-gray-400 text-xs">Profile Picture</span>
                </div>

                <div className="text-center">
                  <p className="text-white font-semibold text-base">Choose your profile picture</p>
                  <p className="text-gray-500 text-xs mt-1">Hi <span className="text-gray-300">{regDisplayName}</span>! Pick an avatar to represent you.</p>
                </div>

                {avatarsLoading ? (
                  <div className="text-center py-10">
                    <i className="ri-loader-4-line text-3xl text-gray-400 animate-spin"></i>
                    <p className="text-gray-500 text-sm mt-2">Loading avatars…</p>
                  </div>
                ) : avatars.length > 0 ? (
                  <div className="grid grid-cols-4 gap-3 max-h-56 overflow-y-auto pr-1">
                    {avatars.map((avatar) => (
                      <button
                        key={avatar.id}
                        type="button"
                        onClick={() => setSelectedAvatar(avatar.id)}
                        className={`aspect-square rounded-xl overflow-hidden border-4 transition-all duration-200 hover:scale-105 cursor-pointer relative ${
                          selectedAvatar === avatar.id ? 'scale-105' : 'border-transparent'
                        }`}
                        style={selectedAvatar === avatar.id ? { borderColor: accent.hex, boxShadow: `0 0 0 2px ${accent.hex}55` } : {}}
                      >
                        <img src={avatar.url} alt="Avatar" className="w-full h-full object-cover object-top" />
                        {selectedAvatar === avatar.id && (
                          <div className="absolute inset-0 flex items-center justify-center" style={{ background: `${accent.hex}44` }}>
                            <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: accent.hex }}>
                              <i className="ri-check-line text-white text-sm"></i>
                            </div>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-[#222] rounded-xl">
                    <i className="ri-image-line text-3xl text-gray-600 mb-2"></i>
                    <p className="text-gray-400 text-sm">No avatars uploaded yet</p>
                    <p className="text-gray-600 text-xs mt-1">You can set one later from your profile</p>
                  </div>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setRegStep('details')}
                    className="flex-1 py-3 rounded-lg font-semibold text-gray-300 bg-[#2a2a2a] hover:bg-[#333] transition-all cursor-pointer whitespace-nowrap text-sm"
                  >
                    <i className="ri-arrow-left-line mr-1"></i> Back
                  </button>
                  <button
                    type="submit"
                    disabled={regLoading}
                    className="flex-1 py-3 rounded-lg font-semibold text-white transition-all cursor-pointer whitespace-nowrap text-sm disabled:opacity-60"
                    style={{ background: accent.hex }}
                  >
                    {regLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <i className="ri-loader-4-line animate-spin"></i> Creating…
                      </span>
                    ) : avatars.length === 0 ? 'Create Account' : selectedAvatar ? 'Create Account' : 'Skip & Create Account'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-gray-600 text-xs mt-6">This is a private streaming platform</p>
      </div>
    </div>
  );
};

export default AuthPage;
