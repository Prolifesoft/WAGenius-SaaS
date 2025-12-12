import React, { useState } from 'react';
import { X, Mail, Lock, User, Phone, Building2, ArrowRight, Loader2, CheckCircle2, Zap, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { WEBHOOK_URL } from '../constants';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');

  if (!isOpen) return null;

  const handleDemoLogin = async () => {
    setIsLoading(true);
    // Simulate API delay
    setTimeout(() => {
      setIsLoading(false);
      onSuccess({ id: 'demo-user-id', email: 'demo@wagenius.com', user_metadata: { name: 'Demo User' } });
    }, 800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    // Supabase mailleri küçük harfe duyarlıdır, normalize ediyoruz.
    const trimmedEmail = email.trim().toLowerCase();

    try {
      if (mode === 'login') {
        // --- LOGIN ---
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) throw error;
        
        if (data.user) {
          console.log("✅ Giriş Başarılı:", data.user);
          onSuccess(data.user);
        }

      } else {
        // --- REGISTER ---
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: name,
              company: company,
              phone: phone,
            },
          },
        });

        if (authError) throw authError;

        if (authData.user) {
          // --- VERİTABANI KAYIT İŞLEMLERİ ---
          const trialEndsAt = new Date();
          trialEndsAt.setDate(trialEndsAt.getDate() + 3);
          const generatedApiKey = 'sk_' + Math.random().toString(36).substring(2, 10);

          // Hazırlanan veri paketi
          const userDataPayload = {
            email: trimmedEmail,
            name: name,
            // created_at: Postgres otomatik atar veya biz göndeririz
            trial_ends_at: trialEndsAt.toISOString(),
            subscription_status: 'trial',
            subscription_package: 'basic',
            credits_remaining: 100,
            api_key: generatedApiKey,
            // Not: SQL şemasında phone kolonu varsa eklenir, yoksa hata verebilir. 
            // Güvenlik için şemada kesin olanları gönderiyoruz.
            password_hash: 'managed_by_supabase_auth' 
          };

          // 1. YÖNTEM: DOĞRUDAN SUPABASE DB INSERT (En Garantisi)
          // Webhook gecikebilir, bu yüzden doğrudan yazmayı deniyoruz.
          try {
             console.log("💾 Veritabanına doğrudan yazılıyor...", userDataPayload);
             const { error: dbError } = await supabase
                .from('users')
                .insert([userDataPayload]); // ID göndermiyoruz, SERIAL otomatik artar.

             if (dbError) {
                console.error("❌ DB Insert Hatası:", dbError);
                // Eğer hata "Duplicate Key" ise sorun yok, zaten vardır.
             } else {
                console.log("✅ Veritabanı kaydı başarıyla oluşturuldu.");
             }
          } catch (err) {
             console.error("DB Yazma exception:", err);
          }

          // 2. YÖNTEM: WEBHOOK (İş Mantığı ve Yedek)
          const webhookPayload = {
            event_type: 'auth_register',
            target_table: 'users',
            data: {
                ...userDataPayload,
                phone: phone,
                company: company,
                role: 'admin',
                supabase_uid: authData.user.id
            }
          };

          try {
             // Webhook'u arka planda ateşle, bekleme yapma (UI donmasın)
             fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(webhookPayload)
             }).then(res => console.log("Webhook fired:", res.status)).catch(e => console.warn("Webhook failed:", e));
          } catch (webhookError) {
             console.warn("Webhook hatası (kritik değil):", webhookError);
          }

          // --- GİRİŞ KONTROLÜ ---
          // Supabase 'Confirm Email' kapalıysa session hemen gelir.
          if (authData.session) {
             console.log("✅ Kayıt ve Otomatik Giriş Başarılı (Session Mevcut)");
             onSuccess(authData.user);
             return;
          }

          // Eğer session gelmediyse manuel giriş deneriz.
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
             email: trimmedEmail,
             password,
          });

          if (signInData.session) {
             console.log("✅ Kayıt Sonrası Manuel Login Başarılı");
             onSuccess(signInData.user);
          } else {
             if (signInError?.message.includes("Email not confirmed")) {
                setErrorMessage("Kayıt başarılı ancak otomatik giriş yapılamadı. Lütfen Supabase panelinden 'Confirm Email' seçeneğini kapattığınızdan emin olun.");
             } else {
                console.error("Auto-login error:", signInError);
                setErrorMessage("Hesap oluşturuldu ancak otomatik giriş sırasında bir hata oluştu. Lütfen 'Giriş Yap' sekmesinden tekrar deneyin.");
             }
          }
        }
      }

    } catch (error: any) {
      const msg = error.message || "Bir hata oluştu.";
      console.error("Auth Error:", error);
      
      if (msg.includes("Invalid login credentials")) {
         setErrorMessage("E-posta veya şifre hatalı.");
      } else if (msg.includes("User already registered")) {
         setErrorMessage("Bu e-posta adresi zaten kayıtlı. Lütfen giriş yapmayı deneyin.");
      } else if (msg.includes("Email not confirmed")) {
         setErrorMessage("E-posta onayı gerekli görünüyor. Lütfen Supabase ayarlarından 'Confirm Email' seçeneğini kapattığınızdan emin olun.");
      } else if (msg.includes("violates unique constraint")) {
         setErrorMessage("Bu e-posta ile zaten bir kayıt var.");
      } else {
         setErrorMessage(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl w-full max-w-md p-8 shadow-2xl border border-slate-100 scale-100 animate-in zoom-in-95 duration-200 relative mx-4">
        
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-50 rounded-full transition-colors"
        >
          <X size={20} />
        </button>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {mode === 'login' ? 'Tekrar Hoş Geldiniz' : 'Ücretsiz Deneme Başlatın'}
          </h2>
          <p className="text-sm text-slate-500">
            {mode === 'login' 
              ? 'Hesabınıza erişmek için bilgilerinizi girin.' 
              : 'Kredi kartı gerekmeden 3 gün boyunca tüm özellikleri test edin.'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
          <button 
            onClick={() => { setMode('register'); setErrorMessage(null); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${mode === 'register' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Kayıt Ol
          </button>
          <button 
            onClick={() => { setMode('login'); setErrorMessage(null); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${mode === 'login' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Giriş Yap
          </button>
        </div>

        {errorMessage && (
          <div className="mb-4 p-4 bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl flex items-start gap-3 animate-in fade-in">
            <AlertCircle size={20} className="shrink-0 mt-0.5" /> 
            <span className="flex-1 leading-snug">{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {mode === 'register' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <User className="absolute left-3 top-3 text-slate-400" size={18} />
                  <input 
                    required 
                    type="text" 
                    placeholder="Ad Soyad"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                </div>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Şirket Adı"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                </div>
              </div>
              <div className="relative">
                <Phone className="absolute left-3 top-3 text-slate-400" size={18} />
                <input 
                  required 
                  type="tel" 
                  placeholder="Telefon (5XX...)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
            <input 
              required 
              type="email" 
              placeholder="E-posta Adresi"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
            <input 
              required 
              type="password" 
              placeholder="Şifre"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
            />
          </div>

          {mode === 'register' && (
             <div className="flex items-start gap-2 pt-2">
                <div className="bg-emerald-50 text-emerald-600 p-0.5 rounded-full mt-0.5">
                   <CheckCircle2 size={12} />
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                   Kaydolarak <a href="#" className="text-emerald-600 hover:underline">Hizmet Şartları</a>'nı kabul etmiş olursunuz.
                </p>
             </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 mt-2"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : (
              <>
                {mode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'} <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-4 pt-4 border-t border-slate-100">
             <button 
                type="button"
                onClick={handleDemoLogin}
                className="w-full py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
             >
                <Zap size={18} fill="currentColor" /> Demo Hesap ile Hızlı Giriş
             </button>
          </div>
        )}

        <div className="mt-6 text-center">
           <p className="text-xs text-slate-400">
              WAGenius &copy; 2024. Tüm hakları saklıdır.
           </p>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;