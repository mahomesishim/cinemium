
import { useState, useEffect, Suspense } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import { AppRoutes } from "./router";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import PasswordGate from "./pages/password-gate/page";
import WhosWatching from "./pages/whos-watching/page";
import { isPasswordVerified, setPasswordVerified } from "./utils/userStorage";
import { getCurrentAccount, getSession, getAccountById, initializeAccounts, clearSession } from "./utils/accountStorage";

const LoadingScreen = () => (
  <div className="min-h-screen bg-[#141414] flex items-center justify-center">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--accent)]"></div>
  </div>
);

const RestrictedScreen = () => (
  <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4">
    <div className="text-center max-w-md">
      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
        <i className="ri-forbid-line text-4xl text-red-500"></i>
      </div>
      <h1 className="text-3xl font-bold text-white mb-3">Account Restricted</h1>
      <p className="text-gray-400 text-base mb-6">
        Your account has been restricted by an administrator. Please contact support for assistance.
      </p>
      <button
        onClick={() => window.location.reload()}
        className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
      >
        Return to Login
      </button>
    </div>
  </div>
);

function RoutesWrapper() {
  const location = useLocation();
  return (
    <Suspense fallback={<LoadingScreen />}>
      <div key={location.pathname}>
        <AppRoutes />
      </div>
    </Suspense>
  );
}

type AppStage = 'loading' | 'password-gate' | 'whos-watching' | 'app' | 'restricted';

function App() {
  const [stage, setStage] = useState<AppStage>('loading');

  useEffect(() => {
    initializeAccounts();

    const verified = isPasswordVerified();
    if (!verified) {
      setStage('password-gate');
      return;
    }

    // Always show Who's Watching after refresh
    setStage('whos-watching');
  }, []);

  const handlePasswordSuccess = () => {
    setPasswordVerified(true);
    setStage('whos-watching');
  };

  const handleWhosWatchingSelect = () => {
    const account = getCurrentAccount();
    if (account?.restricted) {
      setStage('restricted');
    } else {
      setStage('app');
    }
  };

  if (stage === 'loading') return <LoadingScreen />;
  if (stage === 'restricted') return <RestrictedScreen />;
  if (stage === 'password-gate') return <PasswordGate onSuccess={handlePasswordSuccess} />;
  if (stage === 'whos-watching') return (
    <WhosWatching onSelect={handleWhosWatchingSelect} />
  );

  return (
    <I18nextProvider i18n={i18n}>
      <BrowserRouter basename={__BASE_PATH__}>
        <RoutesWrapper />
      </BrowserRouter>
    </I18nextProvider>
  );
}

export default App;
