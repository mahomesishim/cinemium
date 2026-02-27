
import { useState } from 'react';
import { validateAdminLogin, setStoredAuth } from '../../utils/auth';
import { verifyPassword } from '../../utils/userStorage';

interface PasswordGateProps {
  onSuccess: () => void;
}

const PasswordGate = ({ onSuccess }: PasswordGateProps) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (verifyPassword(password)) {
      setError('');
      onSuccess();
    } else {
      setError('Incorrect password. Please try again.');
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      setPassword('');
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');

    if (validateAdminLogin(adminEmail, adminPassword)) {
      setStoredAuth(adminEmail, true);
      onSuccess();
    } else {
      setAdminError('Invalid admin credentials');
    }
  };

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-6 flex items-center justify-center bg-red-600 rounded-full">
            <i className="ri-lock-line text-4xl text-white"></i>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">Cinemium</h1>
          <p className="text-gray-400 text-sm">Enter password to access</p>
        </div>

        {!showAdminLogin ? (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className={`w-full px-4 py-3 bg-[#333] text-white rounded-md border ${
                    error ? 'border-red-500' : 'border-transparent'
                  } focus:outline-none focus:border-white transition-all text-sm ${
                    isShaking ? 'animate-shake' : ''
                  }`}
                  autoFocus
                />
                {error && (
                  <p className="text-red-500 text-sm mt-2 flex items-center gap-2">
                    <i className="ri-error-warning-line"></i>
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Continue
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => setShowAdminLogin(true)}
                className="text-gray-500 hover:text-gray-300 text-sm transition-colors cursor-pointer flex items-center gap-2 mx-auto"
              >
                <i className="ri-shield-user-line"></i>
                Admin Login
              </button>
            </div>
          </>
        ) : (
          <>
            <form onSubmit={handleAdminLogin} className="bg-black/40 p-6 rounded-lg border border-gray-800 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 flex items-center justify-center bg-red-600/20 rounded-lg">
                  <i className="ri-shield-user-line text-red-500"></i>
                </div>
                <div>
                  <h2 className="text-white font-semibold text-sm">Admin Login</h2>
                  <p className="text-gray-500 text-xs">Sign in to manage content</p>
                </div>
              </div>

              {adminError && (
                <div className="p-3 bg-red-600/20 border border-red-600/40 rounded text-red-400 text-sm">
                  {adminError}
                </div>
              )}

              <div>
                <label className="block text-gray-400 text-xs font-medium mb-1.5">Email</label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#333] border border-gray-700 rounded-md text-white focus:border-red-600 transition-all text-sm"
                  placeholder="admin@example.com"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-400 text-xs font-medium mb-1.5">Password</label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#333] border border-gray-700 rounded-md text-white focus:border-red-600 transition-all text-sm"
                  placeholder="••••••••"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-red-600 text-white py-2.5 rounded-md font-semibold hover:bg-red-700 transition-all cursor-pointer whitespace-nowrap text-sm"
              >
                Sign In as Admin
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                onClick={() => {
                  setShowAdminLogin(false);
                  setAdminError('');
                }}
                className="text-gray-500 hover:text-gray-300 text-sm transition-colors cursor-pointer flex items-center gap-2 mx-auto"
              >
                <i className="ri-arrow-left-line"></i>
                Back to password entry
              </button>
            </div>
          </>
        )}

        <div className="mt-8 text-center">
          <p className="text-gray-500 text-xs">
            This is a private streaming platform
          </p>
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
        .animate-shake {
          animation: shake 0.5s;
        }
      `}</style>
    </div>
  );
};

export default PasswordGate;
