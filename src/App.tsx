import { Suspense, lazy, useState } from 'react';
import { KeyRound, Languages, LogIn, LogOut, Plane, Sprout } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { ConnectivityBanner } from './components/ConnectivityBanner';
import { LandingSection } from './components/LandingSection';
import { useMarketplaceSync } from './hooks/useMarketplaceSync';
import { translations } from './i18n/translations';
import { authService, canPerformAction, type AuthUser } from './services/authService';
import type { Language } from './types';

const SellTab = lazy(() =>
  import('./components/SellTab').then((m) => ({ default: m.SellTab })),
);
const BuyerTab = lazy(() =>
  import('./components/BuyerTab').then((m) => ({ default: m.BuyerTab })),
);
const ContractsTab = lazy(() =>
  import('./components/ContractsTab').then((m) => ({ default: m.ContractsTab })),
);
const ResearchTab = lazy(() =>
  import('./components/ResearchTab').then((m) => ({ default: m.ResearchTab })),
);

type TabKey = 'overview' | 'sell' | 'buy' | 'contracts' | 'research' | 'login' | 'signup';
const API_KEY_STORAGE = 'mandifair_gemini_key_v1';

export function App() {
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    authService.getSession(),
  );
  const [roleNotice, setRoleNotice] = useState<string | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState<string>(
    () => localStorage.getItem(API_KEY_STORAGE) ?? '',
  );
  const [showKeyModal, setShowKeyModal] = useState(false);

  const {
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    connectivityState,
    pendingCount,
    lastSyncedAt,
    listings,
    buyerRequirements,
    contracts,
    pendingPhotos,
    triggerSync,
    saveListing,
    retryPhoto,
    addRequirement,
    createContract,
    recordInspection,
    acceptContract,
    disputeContract,
  } = useMarketplaceSync();

  const t = translations[lang];

  const handleAuthSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    setRoleNotice(null);
    setActiveTab(user.role === 'buyer' ? 'buy' : 'sell');
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    setRoleNotice(null);
    setActiveTab('overview');
  };

  const saveApiKey = (key: string) => {
    setGeminiApiKey(key);
    localStorage.setItem(API_KEY_STORAGE, key);
    setShowKeyModal(false);
  };

  const navItems: { key: TabKey; label: string }[] = [
    { key: 'overview', label: lang === 'hi' ? 'परिचय' : 'Overview' },
    { key: 'sell', label: lang === 'hi' ? 'किसान बिक्री' : 'Farmer Dashboard' },
    { key: 'buy', label: lang === 'hi' ? 'बाज़ार मांग' : 'Marketplace' },
    { key: 'contracts', label: `${lang === 'hi' ? 'सौदे' : 'Contracts'} (${contracts.length})` },
    { key: 'research', label: lang === 'hi' ? 'शोध और सीमाएँ' : 'Research' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1A1D1B]">
      <header className="bg-[#FAF8F4] border-b border-[#E2DDD2] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <Sprout className="w-5 h-5 text-[#143D2B]" />
            <span className="font-editorial text-xl font-medium text-[#1A1D1B]">
              {t.appName}
            </span>
          </button>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setRoleNotice(null);
                  setActiveTab(item.key);
                }}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm whitespace-nowrap transition cursor-pointer ${
                  activeTab === item.key
                    ? 'bg-[#143D2B] text-white font-medium'
                    : 'text-[#5A5E59] hover:text-[#1A1D1B] hover:bg-[#F2EFE7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 flex-wrap">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#5A5E59] hidden md:inline">
                  {currentUser.fullName}{' '}
                  <strong className="text-[#143D2B] capitalize">({currentUser.role})</strong>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2DDD2] text-xs text-[#5A5E59] hover:bg-[#F2EFE7] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#143D2B] text-[#143D2B] hover:bg-[#F2EFE7] text-xs font-medium cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('signup')}
                  className="px-3 py-1.5 rounded-md bg-[#143D2B] text-white hover:bg-[#0E2C1F] text-xs font-medium cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSimulatedOffline((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs border transition cursor-pointer ${
                simulatedOffline
                  ? 'border-[#8C2D19] bg-[#FDF6F5] text-[#8C2D19] font-medium'
                  : 'border-[#E2DDD2] text-[#5A5E59] hover:bg-[#F2EFE7]'
              }`}
              title="Simulate airplane mode for live offline demo"
            >
              <Plane className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.demoOfflineBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowKeyModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2DDD2] text-xs text-[#5A5E59] hover:bg-[#F2EFE7] cursor-pointer"
              title="Optional Gemini API Key"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E2DDD2] text-[#1A1D1B] hover:bg-[#F2EFE7] text-xs font-medium cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              {lang === 'en' ? 'हिन्दी' : 'EN'}
            </button>
          </div>
        </div>
      </header>

      <ConnectivityBanner
        state={connectivityState}
        pendingCount={pendingCount}
        lastSyncedAt={lastSyncedAt}
        onSyncNow={triggerSync}
        lang={lang}
      />

      {roleNotice && (
        <div className="bg-[#FDF6F5] border-b border-[#C59B95] px-4 py-2 text-xs text-[#6B2D26]">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <span>{roleNotice}</span>
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className="font-medium underline cursor-pointer"
            >
              Switch account
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <Suspense
          fallback={<div className="py-12 text-center text-sm text-[#5A5E59]">Loading...</div>}
        >
          {activeTab === 'overview' && (
            <LandingSection
              lang={lang}
              onGoToFarmer={() => setActiveTab('sell')}
              onGoToBuyer={() => setActiveTab('buy')}
              onGoToContracts={() => setActiveTab('contracts')}
            />
          )}
          {activeTab === 'login' && (
            <AuthView initialMode="login" onAuthSuccess={handleAuthSuccess} />
          )}
          {activeTab === 'signup' && (
            <AuthView initialMode="signup" onAuthSuccess={handleAuthSuccess} />
          )}
          {activeTab === 'sell' && (
            <SellTab
              t={t}
              listings={listings}
              buyerRequirements={buyerRequirements}
              pendingPhotos={pendingPhotos}
              geminiApiKey={geminiApiKey}
              isOnline={isOnline}
              lastUpdatedAt={lastSyncedAt ?? listings[0]?.cachedAt}
              onSaveListing={async (listing, isDraft, photoPayload) => {
                if (currentUser && !canPerformAction(currentUser, 'create_listing')) {
                  setRoleNotice(
                    'Signed in as Buyer. Switch to a Farmer account (or Demo Farmer) to post crop listings.',
                  );
                  return;
                }
                await saveListing(listing, isDraft, photoPayload);
              }}
              onRetryPhoto={retryPhoto}
              onCreateContract={async (listing, buyerReq, requestType) => {
                await createContract(listing, buyerReq, requestType);
                setActiveTab('contracts');
              }}
            />
          )}
          {activeTab === 'buy' && (
            <BuyerTab
              t={t}
              requirements={buyerRequirements}
              onAddRequirement={async (req) => {
                if (currentUser && !canPerformAction(currentUser, 'create_buyer_offer')) {
                  setRoleNotice(
                    'Signed in as Farmer. Switch to a Buyer account (or Demo Buyer) to publish buyer offers.',
                  );
                  return;
                }
                await addRequirement(req);
              }}
            />
          )}
          {activeTab === 'contracts' && (
            <ContractsTab
              t={t}
              contracts={contracts}
              onRecordInspection={async (id, grade, notes) => {
                if (currentUser && !canPerformAction(currentUser, 'record_inspection')) {
                  setRoleNotice(
                    'Only Buyer accounts can record physical inspection grades.',
                  );
                  return;
                }
                await recordInspection(id, grade, notes);
              }}
              onAcceptContract={async (id) => {
                if (currentUser && !canPerformAction(currentUser, 'accept_or_dispute')) {
                  setRoleNotice('Only Farmer accounts can accept or dispute inspected deals.');
                  return;
                }
                await acceptContract(id);
              }}
              onDisputeContract={async (id, reason) => {
                if (currentUser && !canPerformAction(currentUser, 'accept_or_dispute')) {
                  setRoleNotice('Only Farmer accounts can accept or dispute inspected deals.');
                  return;
                }
                await disputeContract(id, reason);
              }}
            />
          )}
          {activeTab === 'research' && <ResearchTab />}
        </Suspense>
      </main>

      <footer className="border-t border-[#E2DDD2] bg-[#FAF8F4] py-6 px-4 sm:px-6 text-xs text-[#5A5E59]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            <strong className="font-medium text-[#1A1D1B]">MandiFair Bihar</strong> · Demo Data —
            For demonstration purposes only · AI assists, humans decide.
          </span>
          <span>PromptWars x Quad Patna · Offline-First PWA</span>
        </div>
      </footer>

      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-[#FAF8F4] border border-[#E2DDD2] rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
              Optional Gemini Vision API Key
            </h3>
            <p className="text-xs text-[#5A5E59] leading-relaxed">
              Add a Google Gemini API key to enable live photo pre-grading when online. Without a
              key (or when offline), the app automatically uses the offline checklist pre-grader.
            </p>
            <input
              type="password"
              defaultValue={geminiApiKey}
              id="gemini-key-input"
              placeholder="AIza..."
              className="w-full rounded-md border border-[#E2DDD2] bg-white px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="px-4 py-2 rounded-md border border-[#E2DDD2] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById(
                    'gemini-key-input',
                  ) as HTMLInputElement | null;
                  saveApiKey(input?.value ?? '');
                }}
                className="px-4 py-2 rounded-md bg-[#143D2B] text-white text-xs font-medium cursor-pointer"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
