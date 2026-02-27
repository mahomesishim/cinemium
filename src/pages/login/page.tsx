import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { validateAdminLogin, setStoredAuth, isAdmin } from '../../utils/auth';

const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (validateAdminLogin(email, password)) {
      setStoredAuth(email, isAdmin(email));
      navigate('/manage-content');
    } else {
      setError('Invalid email or password');
    }
  };

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img
            src="https://public.readdy.ai/ai/img_res/48c92540-8a6c-46d8-9afe-dedd1666d28f.png"
            alt="Cinemium"
            className="h-12 mx-auto mb-8"
          />
          <h1 className="text-3xl font-bold text-white mb-2">Admin Login</h1>
          <p className="text-gray-400">Sign in to manage content</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-black/50 p-8 rounded-lg border border-gray-800">
          {error && (
            <div className="mb-4 p-3 bg-red-600/20 border border-red-600 rounded text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="mb-6">
            <label className="block text-gray-300 text-sm font-medium mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-[#333] border border-gray-700 rounded-md text-white focus:border-red-600 focus:ring-2 focus:ring-red-600/20 transition-all"
              placeholder="admin@example.com"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-300 text-sm font-medium mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-[#333] border border-gray-700 rounded-md text-white focus:border-red-600 focus:ring-2 focus:ring-red-600/20 transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-red-600 text-white py-3 rounded-md font-semibold hover:bg-red-700 transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            Sign In
          </button>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </form>

        <div className="mt-6 p-4 bg-gray-900/50 rounded-lg border border-gray-800">
          <p className="text-xs text-gray-500 text-center">
            Admin Email: kevh11311@gmail.com<br />
            Password: Cinemium2024!Admin
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
