import { Suspense, lazy, useState } from 'react';
import { Handshake, House, Languages, LogIn, LogOut, Plane, Sprout, Store } from 'lucide-react';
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

export function App() {
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    authService.getSession(),
  );
  const [roleNotice, setRoleNotice] = useState<string | null>(null);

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
  const hi = lang === 'hi';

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

  const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
    { key: 'overview', label: hi ? 'घर' : 'Home', icon: House },
    { key: 'sell', label: hi ? 'बेचें' : 'Sell', icon: Sprout },
    { key: 'buy', label: hi ? 'खरीदें' : 'Buy', icon: Store },
    {
      key: 'contracts',
      label: hi ? 'सौदे' : 'Deals',
      icon: Handshake,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F1EA] text-[#1A1D1B] pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="bg-[#F4F1EA]/95 backdrop-blur border-b border-[#D9D3C7] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2 text-left min-h-12 cursor-pointer"
          >
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#143D2B] text-white">
              <Sprout className="w-5 h-5" />
            </span>
            <span className="leading-tight">
              <span className="block font-semibold text-base text-[#1A1D1B]">MandiFair</span>
              <span className="block text-xs text-[#5C624F]">{hi ? 'बिहार मंडी' : 'Bihar mandi'}</span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setRoleNotice(null);
                  setActiveTab(item.key);
                }}
                className={`px-3.5 py-2 rounded-xl text-sm cursor-pointer ${
                  activeTab === item.key
                    ? 'bg-[#143D2B] text-white font-semibold'
                    : 'text-[#1A1D1B] hover:bg-[#E7E2D6]'
                }`}
              >
                {item.label}
                {item.key === 'contracts' ? ` (${contracts.length})` : ''}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSimulatedOffline((prev) => !prev)}
              className={`grid place-items-center w-11 h-11 rounded-xl border cursor-pointer ${
                simulatedOffline
                  ? 'border-[#8C2D19] bg-[#FDF6F5] text-[#8C2D19]'
                  : 'border-[#D9D3C7] text-[#3E433C] bg-white'
              }`}
              aria-label={t.demoOfflineBtn}
              title={t.demoOfflineBtn}
            >
              <Plane className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-[#143D2B] bg-white text-[#143D2B] text-sm font-semibold cursor-pointer"
              aria-label={hi ? 'Switch to English' : 'हिन्दी में देखें'}
            >
              <Languages className="w-4 h-4" />
              {hi ? 'EN' : 'हिन्दी'}
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-[#D9D3C7] bg-white text-sm font-medium text-[#1A1D1B] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{hi ? 'बाहर' : 'Log out'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('login')}
                className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl bg-[#143D2B] text-white text-sm font-semibold cursor-pointer"
                aria-label={hi ? 'लॉगिन' : 'Log in'}
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">{hi ? 'लॉगिन' : 'Log in'}</span>
              </button>
            )}
          </div>
        </div>
        {currentUser && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-2 -mt-1 text-sm text-[#3E433C]">
            {currentUser.fullName}
            <span className="font-semibold text-[#143D2B]">
              {' '}
              · {currentUser.role === 'buyer' ? (hi ? 'खरीदार' : 'Buyer') : hi ? 'किसान' : 'Farmer'}
            </span>
          </div>
        )}
      </header>

      <ConnectivityBanner
        state={connectivityState}
        pendingCount={pendingCount}
        lastSyncedAt={lastSyncedAt}
        onSyncNow={triggerSync}
        lang={lang}
      />

      {roleNotice && (
        <div className="bg-[#FDF6F5] border-b border-[#C59B95] px-4 py-3 text-sm text-[#6B2D26]">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <span>{roleNotice}</span>
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className="shrink-0 min-h-11 px-3 rounded-xl bg-white border border-[#C59B95] font-semibold cursor-pointer"
            >
              {hi ? 'खाता बदलें' : 'Switch account'}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <Suspense
          fallback={
            <div className="py-16 text-center text-base text-[#3E433C]">
              {hi ? 'लोड हो रहा है...' : 'Loading...'}
            </div>
          }
        >
          {activeTab === 'overview' && (
            <LandingSection
              lang={lang}
              onGoToFarmer={() => setActiveTab('sell')}
              onGoToBuyer={() => setActiveTab('buy')}
              onGoToContracts={() => setActiveTab('contracts')}
              onGoToResearch={() => setActiveTab('research')}
            />
          )}
          {activeTab === 'login' && (
            <AuthView lang={lang} initialMode="login" onAuthSuccess={handleAuthSuccess} />
          )}
          {activeTab === 'signup' && (
            <AuthView lang={lang} initialMode="signup" onAuthSuccess={handleAuthSuccess} />
          )}
          {activeTab === 'sell' && (
            <SellTab
              t={t}
              lang={lang}
              listings={listings}
              buyerRequirements={buyerRequirements}
              pendingPhotos={pendingPhotos}
              isOnline={isOnline}
              lastUpdatedAt={lastSyncedAt ?? listings[0]?.cachedAt}
              onSaveListing={async (listing, isDraft, photoPayload) => {
                if (currentUser && !canPerformAction(currentUser, 'create_listing')) {
                  setRoleNotice(
                    hi
                      ? 'आप खरीदार खाते से अंदर हैं। फसल डालने के लिए किसान खाता खोलें।'
                      : 'You are signed in as a buyer. Open a farmer account to post a crop.',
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
              lang={lang}
              requirements={buyerRequirements}
              onAddRequirement={async (req) => {
                if (currentUser && !canPerformAction(currentUser, 'create_buyer_offer')) {
                  setRoleNotice(
                    hi
                      ? 'आप किसान खाते से अंदर हैं। दाम लगाने के लिए खरीदार खाता खोलें।'
                      : 'You are signed in as a farmer. Open a buyer account to post a price.',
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
              lang={lang}
              contracts={contracts}
              onRecordInspection={async (id, grade, notes) => {
                if (currentUser && !canPerformAction(currentUser, 'record_inspection')) {
                  setRoleNotice(
                    hi
                      ? 'जांच का ग्रेड सिर्फ खरीदार लिख सकता है।'
                      : 'Only a buyer account can record the inspected grade.',
                  );
                  return;
                }
                await recordInspection(id, grade, notes);
              }}
              onAcceptContract={async (id) => {
                if (currentUser && !canPerformAction(currentUser, 'accept_or_dispute')) {
                  setRoleNotice(
                    hi
                      ? 'सौदा मानना या अस्वीकार करना सिर्फ किसान कर सकता है।'
                      : 'Only a farmer account can accept or dispute a deal.',
                  );
                  return;
                }
                await acceptContract(id);
              }}
              onDisputeContract={async (id, reason) => {
                if (currentUser && !canPerformAction(currentUser, 'accept_or_dispute')) {
                  setRoleNotice(
                    hi
                      ? 'सौदा मानना या अस्वीकार करना सिर्फ किसान कर सकता है।'
                      : 'Only a farmer account can accept or dispute a deal.',
                  );
                  return;
                }
                await disputeContract(id, reason);
              }}
            />
          )}
          {activeTab === 'research' && <ResearchTab />}
        </Suspense>
      </main>

      <footer className="border-t border-[#D9D3C7] py-5 px-4 sm:px-6 text-sm text-[#3E433C]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>
            <strong className="font-semibold text-[#1A1D1B]">MandiFair Bihar</strong>
            {' · '}
            {hi ? 'डेमो आंकड़े, सिर्फ प्रदर्शन के लिए।' : 'Demo numbers, for demonstration only.'}
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('research')}
            className="text-left font-semibold text-[#143D2B] underline underline-offset-4 cursor-pointer min-h-11"
          >
            {hi ? 'शोध और सीमाएँ' : 'Research and limits'}
          </button>
        </div>
      </footer>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#D9D3C7] bg-white"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label={hi ? 'मुख्य मेनू' : 'Main menu'}
      >
        <div className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setRoleNotice(null);
                  setActiveTab(item.key);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-16 text-xs font-semibold cursor-pointer ${
                  selected ? 'text-[#143D2B]' : 'text-[#5C624F]'
                }`}
              >
                <Icon className={`w-5 h-5 ${selected ? 'stroke-[2.5]' : ''}`} />
                <span>
                  {item.label}
                  {item.key === 'contracts' ? ` ${contracts.length}` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
