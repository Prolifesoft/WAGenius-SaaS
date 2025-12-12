import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  CheckCircle2, 
  Zap, 
  Database, 
  ShieldCheck, 
  ArrowRight, 
  Menu,
  X,
  Play,
  LogOut,
  Loader2
} from 'lucide-react';
import { PRICING_TIERS } from './constants';
import ChatWidget from './components/ChatWidget';
import DashboardMock from './components/DashboardMock';
import AuthModal from './components/AuthModal';
import { supabase } from './lib/supabaseClient';

const App: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false); 
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    // 1. Mevcut oturumu kontrol et
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if(session?.user) setShowDashboard(true);
      setIsInitializing(false);
    });

    // 2. Oturum değişikliklerini dinle
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if(session?.user) {
        setShowDashboard(true);
      } else {
        setShowDashboard(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAuthTrigger = () => {
    if (user) {
      setShowDashboard(true);
    } else {
      setIsAuthModalOpen(true);
    }
  };

  const handleAuthSuccess = (userData: any) => {
    if (userData) {
      setUser(userData);
    }
    setIsAuthModalOpen(false);
    setShowDashboard(true);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setShowDashboard(false);
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-600" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div 
              className="flex items-center gap-2 cursor-pointer" 
              onClick={() => setShowDashboard(false)}
            >
              <div className="bg-emerald-600 p-1.5 rounded-lg">
                <Bot className="text-white" size={24} />
              </div>
              <span className="font-bold text-xl text-slate-900 tracking-tight">WAGenius</span>
            </div>
            
            <div className="hidden md:flex items-center gap-8">
              {!showDashboard && (
                <>
                  <a href="#features" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">Özellikler</a>
                  <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">Nasıl Çalışır?</a>
                  <a href="#pricing" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">Fiyatlandırma</a>
                </>
              )}
              
              {user ? (
                <div className="flex items-center gap-4">
                   <button 
                    onClick={() => setShowDashboard(!showDashboard)}
                    className="text-sm font-medium text-emerald-700 hover:text-emerald-800 transition-colors"
                   >
                     {showDashboard ? 'Ana Sayfa' : 'Panele Git'}
                   </button>
                   <button 
                    onClick={handleLogout}
                    className="flex items-center gap-2 text-sm font-medium bg-slate-100 text-slate-600 px-4 py-2 rounded-full hover:bg-slate-200 transition-colors"
                   >
                     <LogOut size={16} /> Çıkış Yap
                   </button>
                </div>
              ) : (
                <button 
                  onClick={() => setIsAuthModalOpen(true)}
                  className="text-sm font-medium bg-slate-900 text-white px-5 py-2 rounded-full hover:bg-slate-800 transition-colors"
                >
                  Giriş Yap / Kayıt Ol
                </button>
              )}
            </div>

            <div className="md:hidden">
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                {mobileMenuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-100 p-4 space-y-4">
            <a href="#features" className="block text-slate-600 font-medium" onClick={() => setMobileMenuOpen(false)}>Özellikler</a>
            <a href="#how-it-works" className="block text-slate-600 font-medium" onClick={() => setMobileMenuOpen(false)}>Nasıl Çalışır?</a>
            <a href="#pricing" className="block text-slate-600 font-medium" onClick={() => setMobileMenuOpen(false)}>Fiyatlandırma</a>
            <button 
              onClick={() => { handleAuthTrigger(); setMobileMenuOpen(false); }}
              className="w-full text-center bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium"
            >
              {user ? 'Panele Git' : 'Giriş Yap / Kayıt Ol'}
            </button>
          </div>
        )}
      </nav>

      {/* Main Content Area */}
      <main className="pt-24 pb-16">
        
        {showDashboard ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-in fade-in duration-500">
             <div className="mb-8 text-center sm:text-left flex flex-col sm:flex-row justify-between items-center">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">Yönetim Paneli</h2>
                  <p className="text-slate-600 mt-2">
                    {user?.user_metadata?.full_name 
                      ? `Hoş geldiniz, ${user.user_metadata.full_name}` 
                      : user?.email 
                        ? `Hoş geldiniz, ${user.email}` 
                        : 'Asistanlarınızı yönetin, istatistikleri inceleyin.'}
                  </p>
                </div>
                <div className="mt-4 sm:mt-0 bg-emerald-50 px-4 py-2 rounded-lg border border-emerald-100 text-emerald-800 text-sm font-medium">
                   Deneme Sürümü: Kalan 3 Gün
                </div>
             </div>
             {/* Dashboard'a user prop'u geçerek verileri filtreleyebiliriz */}
             <DashboardMock user={user} />
          </div>
        ) : (
          <>
            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-24">
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="space-y-8 animate-in slide-in-from-left-10 duration-700">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    Yeni: 3 Günlük Ücretsiz Deneme Başladı
                  </div>
                  <h1 className="text-5xl sm:text-6xl font-extrabold text-slate-900 leading-tight">
                    WhatsApp Hattınızı <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">
                      Yapay Zekaya
                    </span> Bırakın
                  </h1>
                  <p className="text-lg text-slate-600 max-w-lg leading-relaxed">
                    Müşterilerinize 7/24 anında yanıt verin, satışları artırın. 
                    Arka planda çalışan güçlü otomasyon altyapımız (n8n & Postgres) ile işinizi ölçeklendirin.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button onClick={handleAuthTrigger} className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-4 rounded-full font-semibold transition-all hover:scale-105 shadow-lg shadow-emerald-600/30">
                      Ücretsiz Denemeyi Başlat <ArrowRight size={18} />
                    </button>
                    <button className="flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-8 py-4 rounded-full font-semibold transition-all">
                      <Play size={18} fill="currentColor" className="text-slate-700" /> Videoyu İzle
                    </button>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <div className="flex -space-x-2">
                      <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/100/100?random=1" alt="User" />
                      <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/100/100?random=2" alt="User" />
                      <img className="w-8 h-8 rounded-full border-2 border-white" src="https://picsum.photos/100/100?random=3" alt="User" />
                    </div>
                    <p>500+ İşletme tarafından güveniliyor</p>
                  </div>
                </div>
                
                <div className="relative animate-in slide-in-from-right-10 duration-700 delay-200">
                  <div className="absolute -inset-4 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-[2rem] opacity-20 blur-2xl"></div>
                  <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                    <img src="https://picsum.photos/800/600?random=4" alt="Dashboard Preview" className="w-full h-auto object-cover opacity-90" />
                    <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-transparent to-transparent flex items-end justify-center pb-8">
                       <div className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-slate-100 max-w-xs mx-4">
                          <div className="flex items-center gap-3 mb-2">
                             <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white"><Bot size={16} /></div>
                             <div className="text-xs">
                                <p className="font-bold text-slate-800">AI Asistan</p>
                                <p className="text-slate-500">Az önce</p>
                             </div>
                          </div>
                          <p className="text-sm text-slate-700">Merhaba! Size en uygun paketi seçmenizde yardımcı olabilirim. İşletmeniz günde ortalama kaç mesaj alıyor?</p>
                       </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="bg-slate-50 py-24 border-y border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                  <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Neden WAGenius?</h2>
                  <p className="text-slate-600 max-w-2xl mx-auto">
                    Karmaşık teknik süreçleri sizin için basitleştirdik. Tek panelden tüm WhatsApp operasyonunuzu yönetin.
                  </p>
                </div>
                
                <div className="grid md:grid-cols-3 gap-8">
                  <FeatureCard 
                    icon={<Zap className="text-amber-500" size={32} />}
                    title="Hızlı Kurulum & Ölçekleme"
                    description="Evolution API altyapısı sayesinde QR kod ile saniyeler içinde cihazınızı bağlayın. İşiniz büyüdükçe sorunsuz ölçeklenin."
                  />
                  <FeatureCard 
                    icon={<Database className="text-blue-500" size={32} />}
                    title="RAG & Bilgi Bankası"
                    description="Kendi web sitenizi veya PDF dökümanlarınızı yükleyin. Asistanınız sizin verilerinizle eğitilmiş cevaplar versin."
                  />
                  <FeatureCard 
                    icon={<ShieldCheck className="text-emerald-500" size={32} />}
                    title="Güvenli Altyapı"
                    description="n8n ve PostgreSQL tabanlı sistemimiz, verilerinizi güvenle işler ve %99.9 uptime garantisi sunar."
                  />
                </div>
              </div>
            </section>

            {/* Pricing Section */}
            <section id="pricing" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
               <div className="text-center mb-12">
                  <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Esnek Fiyatlandırma</h2>
                  <p className="text-slate-600 mb-6">İhtiyacınıza uygun paketi seçin, dilediğiniz zaman değiştirin.</p>
                  
                  {/* Credit Explanation Badge */}
                  <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 px-4 py-2 rounded-full shadow-sm animate-in fade-in zoom-in duration-300">
                    <span className="flex h-2 w-2 relative">
                       <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                       <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                    </span>
                    <p className="text-sm font-semibold text-blue-700">
                      <span className="font-bold">Bilgi:</span> 1 Kredi = 1 WhatsApp Mesajı (Gelen/Giden)
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {PRICING_TIERS.map((tier) => (
                    <div key={tier.name} className={`relative bg-white rounded-2xl p-6 border ${tier.recommended ? 'border-emerald-500 shadow-xl scale-105 z-10' : tier.price === 'Ücretsiz' ? 'border-slate-300 border-dashed' : 'border-slate-200 shadow-sm'} flex flex-col`}>
                      {tier.recommended && (
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide shadow-md">
                          En Popüler
                        </div>
                      )}
                      {tier.price === 'Ücretsiz' && (
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-800 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide shadow-md">
                          Deneme
                        </div>
                      )}
                      <h3 className="text-lg font-bold text-slate-900 mb-2">{tier.name}</h3>
                      <div className={`text-2xl font-bold mb-6 ${tier.price === 'Ücretsiz' ? 'text-emerald-600' : 'text-slate-900'}`}>{tier.price}</div>
                      <ul className="space-y-3 mb-8 flex-1">
                        {tier.features.map((feature, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                            <CheckCircle2 className={`${tier.price === 'Ücretsiz' ? 'text-slate-400' : 'text-emerald-500'} shrink-0`} size={16} />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <button 
                        onClick={handleAuthTrigger}
                        className={`w-full py-2.5 rounded-xl font-semibold transition-colors text-sm ${tier.recommended ? 'bg-emerald-600 text-white hover:bg-emerald-700' : tier.price === 'Ücretsiz' ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}
                      >
                        {tier.price === 'Ücretsiz' ? 'Denemeyi Başlat' : 'Satın Al'}
                      </button>
                    </div>
                  ))}
                </div>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      {!showDashboard && (
        <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4 text-white">
                <Bot size={24} />
                <span className="font-bold text-xl">WAGenius</span>
              </div>
              <p className="text-sm">
                Modern işletmeler için yapay zeka destekli WhatsApp otomasyon çözümleri.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Ürün</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-emerald-400">Özellikler</a></li>
                <li><a href="#" className="hover:text-emerald-400">Entegrasyonlar</a></li>
                <li><a href="#" className="hover:text-emerald-400">Fiyatlandırma</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Şirket</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-emerald-400">Hakkımızda</a></li>
                <li><a href="#" className="hover:text-emerald-400">Blog</a></li>
                <li><a href="#" className="hover:text-emerald-400">İletişim</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Yasal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-emerald-400">Gizlilik Politikası</a></li>
                <li><a href="#" className="hover:text-emerald-400">Hizmet Şartları</a></li>
              </ul>
            </div>
          </div>
        </footer>
      )}

      {/* Floating Chat Widget */}
      <ChatWidget />

      {/* Auth Modal */}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
    <div className="mb-4 bg-slate-50 w-14 h-14 rounded-xl flex items-center justify-center">
      {icon}
    </div>
    <h3 className="text-lg font-bold text-slate-900 mb-2">{title}</h3>
    <p className="text-slate-600 leading-relaxed text-sm">{description}</p>
  </div>
);

export default App;