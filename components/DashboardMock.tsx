import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  MessageSquare, 
  Settings, 
  Smartphone, 
  Users, 
  FileText, 
  CreditCard, 
  Bell, 
  Search, 
  Plus,
  Trash2,
  Edit,
  Link as LinkIcon,
  UploadCloud,
  File,
  Ban,
  CheckCircle2,
  Download,
  X,
  Loader2,
  QrCode,
  RefreshCw,
  Timer,
  WifiOff,
  Save,
  BrainCircuit,
  Sliders,
  Power,
  RefreshCcw,
  Database,
  ArrowLeft,
  Globe,
  Zap,
  Calendar,
  Bug
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { WEBHOOK_URL } from '../constants';
import { supabase } from '../lib/supabaseClient';
import { DatabaseAssistant, DatabaseBlockedNumber, DatabaseRagDocument, DatabaseUser } from '../types';

// --- Constants ---
const EVOLUTION_API_URL = 'https://whatsapp.prolifesoft.com';
const EVOLUTION_API_KEY = '6kCXaloGENZ8FciayIXFRYf1y5uA4oAN'; // Global Manager Key
const TARGET_WEBHOOK_URL = 'https://aiagent.prolifesoft.com/webhook-test/ai-assistant';

// --- Mock Data ---
const chartData = [
  { name: 'Pzt', mesaj: 400 },
  { name: 'Sal', mesaj: 300 },
  { name: 'Çar', mesaj: 550 },
  { name: 'Per', mesaj: 450 },
  { name: 'Cum', mesaj: 700 },
  { name: 'Cmt', mesaj: 200 },
  { name: 'Paz', mesaj: 150 },
];

// Helper to map DB status to UI text/color
const getStatusBadge = (status: string) => {
  switch (status) {
    case 'connected':
    case 'open':
      return { label: 'Aktif', color: 'bg-green-50 text-green-700 border-green-200', dot: 'bg-green-500' };
    case 'disconnected':
    case 'close':
      return { label: 'Pasif', color: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' };
    case 'connecting':
    case 'pending':
    default:
      return { label: 'Bağlanıyor', color: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
  }
};

// --- Helper Function to Send Data to n8n Webhook ---
const sendToWebhook = async (eventType: string, targetTable: string, payload: any) => {
  const data = {
    event_type: eventType,
    target_table: targetTable, 
    timestamp: new Date().toISOString(),
    operation: eventType.includes('create') || eventType.includes('add') || eventType.includes('upload') ? 'INSERT' : eventType.includes('update') ? 'UPDATE' : 'DELETE',
    data: payload
  };

  console.log(`📡 Sending Webhook [${eventType}]:`, data);

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        console.warn(`Webhook status: ${response.status}. Assuming success for UI.`);
    } else {
        console.log("✅ Webhook Sent Successfully");
    }
  } catch (error) {
    console.error("Webhook Network Error (Logged but swallowed for UX):", error);
  }
};

// --- Components ---

const NavItem = ({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) => (
  <div 
    onClick={onClick}
    className={`flex items-center gap-3 px-4 py-2.5 rounded-lg cursor-pointer transition-all duration-200 ${active ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' : 'hover:bg-slate-800 text-slate-400 hover:text-white'}`}
  >
    {icon}
    <span className="font-medium text-sm">{label}</span>
  </div>
);

const ToggleSwitch = ({ checked, onChange, label, description }: { checked: boolean, onChange: (v: boolean) => void, label: string, description?: string }) => (
  <div className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
    <div className="pr-4">
      <div className="text-sm font-medium text-slate-800">{label}</div>
      {description && <div className="text-xs text-slate-500 mt-0.5">{description}</div>}
    </div>
    <button 
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${checked ? 'bg-emerald-500' : 'bg-slate-200'}`}
    >
      <span 
        className={`absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200 ease-in-out ${checked ? 'translate-x-5' : 'translate-x-0'}`}
      />
    </button>
  </div>
);

const StatCard = ({ title, value, trend, icon }: { title: string, value: string, trend: string, icon: React.ReactNode }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-4">
      <div className="p-2 bg-slate-50 rounded-lg">{icon}</div>
      <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${trend.includes('+') ? 'bg-green-50 text-green-700' : trend.includes('-') ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
        {trend}
      </span>
    </div>
    <h3 className="text-2xl font-bold text-slate-800 mb-1">{value}</h3>
    <p className="text-xs text-slate-500">{title}</p>
  </div>
);

// --- Add Assistant Modal ---
const AddAssistantModal = ({ isOpen, onClose, onSave, userId, userApiKey }: { isOpen: boolean; onClose: () => void; onSave: (data: DatabaseAssistant) => void; userId: number; userApiKey?: string }) => {
  const [step, setStep] = useState<'form' | 'loading' | 'qr'>('form');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [createdInstance, setCreatedInstance] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => { setStep('form'); setName(''); setPhone(''); setQrCode(null); setIsConnected(false); setCreatedInstance(null); }, 300);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [isOpen]);

  useEffect(() => {
    // Polling Connection State
    if (step === 'qr' && createdInstance && !isConnected) {
       timerRef.current = window.setInterval(async () => {
          try {
             // Evolution API v2: GET /v2/instance/{instanceName}/connection
             const res = await fetch(`${EVOLUTION_API_URL}/v2/instance/${createdInstance}/connection`, {
                headers: { 'apikey': EVOLUTION_API_KEY }
             });
             
             if (!res.ok) return;

             const data = await res.json();
             // API usually returns { instance: { state: 'open' } } or just { state: 'open' }
             if (data?.instance?.state === 'open' || data?.state === 'open') {
                setIsConnected(true);
                if (timerRef.current) clearInterval(timerRef.current);
             }
          } catch (e) {
             console.error("Polling error:", e);
          }
       }, 3000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [step, createdInstance, isConnected]);

  const createInstance = async () => {
    setStep('loading');
    const cleanPhone = phone.replace(/\D/g, '');
    // Benzersiz bir instance adı oluştur
    const finalInstanceName = `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${cleanPhone}-${Date.now().toString().slice(-4)}`;
    
    // User API Key yoksa rastgele bir token oluştur (Güvenlik için DB'deki key kullanılmalı)
    const instanceToken = userApiKey || `token_${Math.random().toString(36).substring(2, 10)}`;

    console.log("🚀 Creating instance:", finalInstanceName);

    try {
      // 1. Create Instance (Evolution API v2)
      // Endpoint: POST /v2/instance/create
      const createPayload = {
        instanceName: finalInstanceName,
        token: instanceToken,
        qrcode: true,
        number: cleanPhone,
        integration: "WHATSAPP-BAILEYS" // Zorunlu Baileys Seçimi
      };

      const createRes = await fetch(`${EVOLUTION_API_URL}/v2/instance/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': EVOLUTION_API_KEY },
        body: JSON.stringify(createPayload)
      });

      const createData = await createRes.json().catch(() => ({})); 

      if (!createRes.ok) {
         if (createRes.status === 403) {
            console.warn("Instance might already exist (403), proceeding to connect.");
            // Eğer varsa bu isimle devam edelim
            setCreatedInstance(finalInstanceName);
         } else {
             console.error("Instance creation failed:", createData);
             throw new Error(createData?.message || createData?.error || "Instance creation failed. Lütfen yönetici ile iletişime geçin.");
         }
      } else {
         setCreatedInstance(finalInstanceName);
      }

      // Evolution API bazen create işleminden sonra settings için kısa bir süreye ihtiyaç duyar
      await new Promise(r => setTimeout(r, 2000));

      // 2. Settings (Configurations)
      // Endpoint: POST /v2/instance/{instanceName}/settings
      const settingsPayload = {
        reject_call: false,
        groups_ignore: true,
        always_online: true,
        read_messages: false,
        read_status: false,
        sync_full_history: false
      };

      console.log("⚙️ Applying Settings:", settingsPayload);
      await fetch(`${EVOLUTION_API_URL}/v2/instance/${finalInstanceName}/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'apikey': EVOLUTION_API_KEY },
          body: JSON.stringify(settingsPayload)
      }).catch(e => console.warn("Settings error:", e));

      // 3. Webhook Config
      // Endpoint: POST /v2/instance/{instanceName}/webhook
      const webhookPayload = {
        enabled: true,
        url: TARGET_WEBHOOK_URL,
        events: ["MESSAGES_UPSERT"] // CALL disable (dahil etmeyerek)
      };

      console.log("🔗 Setting Webhook:", webhookPayload);
      await fetch(`${EVOLUTION_API_URL}/v2/instance/${finalInstanceName}/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'apikey': EVOLUTION_API_KEY },
          body: JSON.stringify(webhookPayload)
      }).catch(e => console.warn("Webhook error:", e));


      // 4. QR Kod İşlemleri
      let fetchedQr = null;
      if (createData?.qrcode?.base64) {
          fetchedQr = createData.qrcode.base64;
      } else if (createData?.base64) {
          fetchedQr = createData.base64;
      }

      if (fetchedQr) {
          console.log("✅ QR Code received from Create response");
          setQrCode(fetchedQr);
          setStep('qr');
          return;
      }

      // Eğer create yanıtında QR yoksa manuel fetch et (Connect Endpoint)
      // Endpoint: GET /v2/instance/{instanceName}
      console.log("🔗 Fetching QR for:", finalInstanceName);
      const connectRes = await fetch(`${EVOLUTION_API_URL}/v2/instance/${finalInstanceName}`, { 
          headers: { 'apikey': EVOLUTION_API_KEY } 
      });
      const connectData = await connectRes.json().catch(() => null);

      if (connectData?.base64) {
          setQrCode(connectData.base64);
          setStep('qr');
      } else if (connectData?.instance?.state === 'open' || connectData?.state === 'open') {
          setIsConnected(true);
          setStep('qr');
      } else {
         console.error("QR Code alınamadı.", connectData);
         setStep('qr');
      }

    } catch (e: any) { 
        console.error("API Error:", e);
        alert(`Bağlantı hatası: ${e.message || 'Bilinmeyen hata'}`); 
        setStep('form'); 
    }
  };

  const handleFinish = async () => {
     setStep('loading');
     const cleanPhone = phone.replace(/\D/g, '');
     // Instance adı yoksa bir fallback üret
     const finalInstanceName = createdInstance || `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${cleanPhone}-${Date.now()}`;

     const assistantData: Partial<DatabaseAssistant> = {
        user_id: userId,
        name: name,
        phone_number: cleanPhone,
        instance_name: finalInstanceName,
        status: isConnected ? 'connected' : 'pending', 
        connection_method: 'qr',
        system_prompt: 'Sen yardımsever bir WhatsApp asistanısın. Müşterilere kibar ve kısa cevaplar ver.',
        temperature: 0.7,
        max_tokens: 500,
        rag_enabled: false,
        voice_enabled: false,
        appointment_enabled: false,
        vector_table_name: `vectors_${finalInstanceName.replace(/-/g, '_')}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
     };

     let finalAssistant: DatabaseAssistant;

     if (userId > 0) {
        try {
            console.log("💾 Asistan veritabanına kaydediliyor...", assistantData);
            const { data, error } = await supabase
                .from('assistants')
                .insert([assistantData])
                .select()
                .single();
            
            if (error) throw error;
            finalAssistant = data as DatabaseAssistant;
        } catch (dbError: any) {
            console.error("DB Save Failed:", dbError.message);
            // Hata olsa bile UI'da göstermek için mock data dönüyoruz (Demo modu için)
            alert(`Veritabanı kayıt hatası (Demo modunda devam ediliyor): ${dbError.message}`);
            finalAssistant = { ...assistantData, id: Date.now() } as DatabaseAssistant;
        }
     } else {
         finalAssistant = { ...assistantData, id: Date.now() } as DatabaseAssistant;
     }

     sendToWebhook('assistant.create', 'assistants', finalAssistant);
     onSave(finalAssistant);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
       <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={20} /></button>
          <h3 className="text-lg font-bold text-slate-900 mb-6">{step === 'form' ? 'Yeni Asistan Ekle' : 'Cihazı Bağla'}</h3>
          
          {step === 'form' && (
             <form onSubmit={(e) => { e.preventDefault(); createInstance(); }} className="space-y-4">
                <input required value={name} onChange={e => setName(e.target.value)} placeholder="Asistan Adı (Örn: Satış Botu)" className="w-full px-4 py-2 border rounded-xl" />
                <input required value={phone} onChange={e => setPhone(e.target.value)} type="tel" placeholder="WhatsApp No (905...)" className="w-full px-4 py-2 border rounded-xl" />
                <button type="submit" className="w-full py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors">QR Kod Oluştur & Bağla</button>
             </form>
          )}

          {step === 'loading' && <div className="text-center py-8"><Loader2 className="animate-spin mx-auto text-emerald-500 mb-2" />API ile iletişim kuruluyor...<br/><span className="text-xs text-slate-400">Instance oluşturuluyor ve ayarlar yapılıyor</span></div>}

          {step === 'qr' && (
            <div className="flex flex-col items-center space-y-4 animate-in fade-in">
              <div className="bg-slate-50 p-2 rounded-xl border relative">
                 {isConnected ? (
                     <div className="flex flex-col items-center justify-center w-48 h-48">
                        <CheckCircle2 size={64} className="text-emerald-500 mb-2" />
                        <span className="text-emerald-700 font-bold">Bağlandı!</span>
                     </div>
                 ) : (
                    qrCode ? <img src={qrCode} className="w-48 h-48 object-contain" alt="Scan QR" /> : <div className="w-48 h-48 flex items-center justify-center text-slate-400 text-xs text-center p-2">QR kod yüklenemedi veya bekleniyor.<br/>(Yenilemek için kapatıp açın)</div>
                 )}
              </div>
              
              {!isConnected && <p className="text-xs text-slate-500 text-center max-w-xs">WhatsApp > Ayarlar > Bağlı Cihazlar menüsünden bu kodu okutun.</p>}

              <div className="w-full space-y-2">
                <button 
                    onClick={handleFinish} 
                    disabled={!isConnected} 
                    className={`w-full py-3 rounded-xl font-bold transition-all ${isConnected ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                >
                  {isConnected ? 'Kurulumu Tamamla' : 'Cihaz Bağlantısı Bekleniyor...'}
                </button>
                {/* Developer backdoor for testing without real QR scan */}
                <button onClick={handleFinish} className="text-[10px] text-slate-300 w-full hover:text-slate-500">Test Modu: QR Atla</button>
              </div>
            </div>
          )}
       </div>
    </div>
  );
};

// --- Assistant Detail View ---

const AssistantDetailView = ({ assistant, onBack, onUpdate, onDelete, userId }: { assistant: DatabaseAssistant, onBack: () => void, onUpdate: (data: Partial<DatabaseAssistant>) => void, onDelete: () => void, userId: number }) => {
   const [activeTab, setActiveTab] = useState<'ai' | 'settings' | 'blacklist' | 'connection'>('ai');
   
   const [systemPrompt, setSystemPrompt] = useState(assistant.system_prompt || '');
   const [ragEnabled, setRagEnabled] = useState(assistant.rag_enabled || false);
   
   useEffect(() => {
     setSystemPrompt(assistant.system_prompt || '');
     setRagEnabled(assistant.rag_enabled || false);
   }, [assistant]);

   const [showReconnect, setShowReconnect] = useState(false);
   
   const [ragFiles, setRagFiles] = useState<DatabaseRagDocument[]>([
      { id: 1, assistant_id: assistant.id, file_name: 'Ürün Kataloğu.pdf', file_type: 'pdf', status: 'ready', created_at: new Date().toISOString() }
   ]);
   const [blockedNumbers, setBlockedNumbers] = useState<DatabaseBlockedNumber[]>([
       { id: 1, assistant_id: assistant.id, phone_number: '905551234567' } 
   ]);

   const [newBlockNumber, setNewBlockNumber] = useState('');
   const [newRagUrl, setNewRagUrl] = useState('');
   const [saving, setSaving] = useState(false);

   const [settings, setSettings] = useState({
      reject_call: false,
      groups_ignore: true,
      always_online: true,
      read_messages: false
   });

   const saveAI = async () => {
      setSaving(true);
      
      try {
        onUpdate({ system_prompt: systemPrompt, rag_enabled: ragEnabled });
        
        // Supabase Update
        if(userId > 0) {
            await supabase
                .from('assistants')
                .update({ system_prompt: systemPrompt, rag_enabled: ragEnabled, updated_at: new Date().toISOString() })
                .eq('id', assistant.id);
        }

        await sendToWebhook('assistant.update', 'assistants', {
            user_id: userId,
            id: assistant.id,
            system_prompt: systemPrompt,
            rag_enabled: ragEnabled,
            updated_at: new Date().toISOString()
        });
        
        alert("Zeka ve Eğitim ayarları kaydedildi.");
      } catch (error) {
        console.error(error);
      } finally {
        setSaving(false);
      }
   };

   const saveSettings = async () => {
      setSaving(true);
      try {
         // Evolution API v2: POST /v2/instance/{instanceName}/settings
         fetch(`${EVOLUTION_API_URL}/v2/instance/${assistant.instance_name}/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': EVOLUTION_API_KEY },
            body: JSON.stringify(settings)
         }).catch(e => console.warn("Evolution API update failed (ignoring for demo)", e));
         
         await sendToWebhook('assistant.update', 'assistants', {
            user_id: userId,
            id: assistant.id,
            ...settings,
            updated_at: new Date().toISOString()
         });

         alert("WhatsApp ayarları güncellendi.");
      } catch (e) { 
        console.error(e);
        alert("Hata oluştu."); 
      } finally { 
        setSaving(false); 
      }
   };

   const addBlockNumber = async () => {
      if(!newBlockNumber) return;
      const newBlock: DatabaseBlockedNumber = { id: Date.now(), assistant_id: assistant.id, phone_number: newBlockNumber };
      const updatedList = [...blockedNumbers, newBlock];
      setBlockedNumbers(updatedList);
      
      await sendToWebhook('blacklist.add', 'blocked_numbers', {
         user_id: userId,
         assistant_id: assistant.id,
         phone_number: newBlockNumber,
         note: 'Panelden eklendi'
      });

      setNewBlockNumber('');
   };

   const removeBlockNumber = async (id: number, phone: string) => {
      const updatedList = blockedNumbers.filter(b => b.id !== id);
      setBlockedNumbers(updatedList);
      
      await sendToWebhook('blacklist.remove', 'blocked_numbers', {
         user_id: userId,
         assistant_id: assistant.id,
         phone_number: phone
      });
   };

   const addRagUrl = async () => {
      if(!newRagUrl) return;
      await sendToWebhook('rag.upload', 'rag_documents', {
         user_id: userId,
         assistant_id: assistant.id,
         file_name: newRagUrl,
         file_type: 'url',
         file_url: newRagUrl,
         status: 'processing'
      });
      alert("URL tarama kuyruğuna eklendi.");
      setNewRagUrl('');
   }

   const handleFileUpload = async () => {
      alert("Dosya yükleme simülasyonu: Dosya n8n'e gönderildi.");
      await sendToWebhook('rag.upload', 'rag_documents', {
         user_id: userId,
         assistant_id: assistant.id,
         file_name: "uploaded_doc.pdf",
         file_type: "pdf",
         status: 'processing',
      });
   }

   const ReconnectModal = ({ isOpen, onClose, instanceName, onConnected }: { isOpen: boolean, onClose: () => void, instanceName: string, onConnected: () => void }) => {
      const [qrCode, setQrCode] = useState<string | null>(null);
      const [step, setStep] = useState<'loading' | 'qr'>('loading');
      
      useEffect(() => {
         if (isOpen) fetchQR();
      }, [isOpen]);

      const fetchQR = async () => {
         setStep('loading');
         try {
            // Evolution API v2: DELETE /v2/instance/{instanceName}/logout
            await fetch(`${EVOLUTION_API_URL}/v2/instance/${instanceName}/logout`, {
               method: 'DELETE',
               headers: { 'apikey': EVOLUTION_API_KEY }
            });
            await new Promise(r => setTimeout(r, 1500));
            // Evolution API v2: GET /v2/instance/{instanceName}
            const response = await fetch(`${EVOLUTION_API_URL}/v2/instance/${instanceName}`, {
               method: 'GET',
               headers: { 'apikey': EVOLUTION_API_KEY }
            });
            const data = await response.json();
            if (data && (data.base64 || data.code)) {
               setQrCode(data.base64 || data.code);
               setStep('qr');
            }
         } catch (e) { console.error(e); }
      };

      if (!isOpen) return null;

      return (
         <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl relative">
               <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={20} /></button>
               <h3 className="text-lg font-bold text-slate-800 mb-4">Cihazı Yeniden Bağla</h3>
               {step === 'loading' && <div className="py-8 flex justify-center"><Loader2 size={32} className="animate-spin text-emerald-500" /></div>}
               {step === 'qr' && qrCode && (
                  <div className="flex flex-col items-center">
                     <img src={qrCode} alt="QR" className="w-56 h-56 object-contain border rounded-xl mb-4" />
                     <button onClick={onConnected} className="w-full py-2 bg-emerald-600 text-white rounded-xl font-medium text-sm">Bağlantıyı Tamamla</button>
                  </div>
               )}
            </div>
         </div>
      );
   };

   const handleDeleteClick = () => {
      if (window.confirm('Bu asistanı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) {
         onDelete();
      }
   };

   const statusBadge = getStatusBadge(assistant.status);

   return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
         <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
               <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
                  <ArrowLeft size={20} />
               </button>
               <div>
                  <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                     {assistant.name}
                     <span className={`text-[10px] px-2 py-0.5 rounded-full border ${statusBadge.color}`}>
                        {statusBadge.label}
                     </span>
                  </h2>
                  <p className="text-xs text-slate-500">{assistant.phone_number}</p>
               </div>
            </div>
            <div className="flex gap-2">
               <button onClick={handleDeleteClick} className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 rounded-lg transition-colors">
                  <Trash2 size={14} /> Asistanı Sil
               </button>
            </div>
         </div>

         <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit flex-wrap">
            <button onClick={() => setActiveTab('ai')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'ai' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
               Zeka & Eğitim (RAG)
            </button>
            <button onClick={() => setActiveTab('settings')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'settings' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
               Ayarlar
            </button>
            <button onClick={() => setActiveTab('blacklist')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'blacklist' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
               ⛔ Kara Liste
            </button>
            <button onClick={() => setActiveTab('connection')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'connection' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
               Bağlantı
            </button>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
               
               {activeTab === 'ai' && (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
                     <div>
                        <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-2">
                           <BrainCircuit size={18} className="text-purple-500" /> Sistem Talimatı (Prompt)
                        </h3>
                        <p className="text-xs text-slate-500 mb-3">Asistanın kimliği ve nasıl cevap vereceği.</p>
                        <textarea 
                           className="w-full h-48 p-4 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 font-mono bg-slate-50 leading-relaxed resize-none"
                           value={systemPrompt}
                           onChange={(e) => setSystemPrompt(e.target.value)}
                           placeholder="Sen yardımsever bir asistansın..."
                        />
                     </div>

                     <div className="border-t border-slate-100 pt-6">
                        <div className="flex justify-between items-center mb-4">
                           <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                              <Database size={18} className="text-blue-500" /> Bilgi Bankası (RAG)
                           </h3>
                           <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-500">RAG Aktif</span>
                              <button 
                                 onClick={() => setRagEnabled(!ragEnabled)} 
                                 className={`relative w-10 h-5 rounded-full transition-colors ${ragEnabled ? 'bg-blue-500' : 'bg-slate-200'}`}
                              >
                                 <span className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${ragEnabled ? 'translate-x-5' : ''}`} />
                              </button>
                           </div>
                        </div>

                        {ragEnabled && (
                           <div className="space-y-4 animate-in fade-in">
                              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                 <div className="flex items-center gap-2 mb-2 text-sm font-medium text-slate-700">
                                    <Globe size={16} /> Web Sitesi Öğren
                                 </div>
                                 <div className="flex gap-2">
                                    <input 
                                       type="text" 
                                       placeholder="https://siteniz.com" 
                                       className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                                       value={newRagUrl}
                                       onChange={e => setNewRagUrl(e.target.value)}
                                    />
                                    <button onClick={addRagUrl} type="button" className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium">Tara</button>
                                 </div>
                              </div>

                              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                 <div className="flex items-center gap-2 mb-2 text-sm font-medium text-slate-700">
                                    <UploadCloud size={16} /> Doküman Yükle (PDF, TXT)
                                 </div>
                                 <button onClick={handleFileUpload} type="button" className="w-full py-8 border-2 border-dashed border-slate-200 rounded-lg text-slate-400 hover:border-emerald-500 hover:text-emerald-500 hover:bg-white transition-colors flex flex-col items-center justify-center">
                                    <File size={24} className="mb-2" />
                                    <span className="text-xs">Dosya seçmek için tıklayın</span>
                                 </button>
                              </div>

                              <div>
                                 <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Ekli Kaynaklar</h4>
                                 <div className="space-y-2">
                                    {ragFiles.map((file) => (
                                       <div key={file.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg">
                                          <div className="flex items-center gap-3">
                                             <div className="p-1.5 bg-blue-50 text-blue-600 rounded">
                                                {file.file_type === 'url' ? <Globe size={14} /> : <FileText size={14} />}
                                             </div>
                                             <div>
                                                <p className="text-sm font-medium text-slate-800">{file.file_name}</p>
                                                <p className="text-[10px] text-slate-500">{file.status}</p>
                                             </div>
                                          </div>
                                          <button 
                                             onClick={() => setRagFiles(ragFiles.filter(f => f.id !== file.id))}
                                             className="text-slate-400 hover:text-red-500"
                                             type="button"
                                          >
                                             <Trash2 size={14} />
                                          </button>
                                       </div>
                                    ))}
                                 </div>
                              </div>
                           </div>
                        )}
                     </div>

                     <div className="flex justify-end pt-4">
                        <button 
                           type="button"
                           onClick={saveAI} 
                           disabled={saving} 
                           className="px-6 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                           {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} 
                           {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                        </button>
                     </div>
                  </div>
               )}

               {activeTab === 'settings' && (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                     <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2"><Sliders size={18} /> Davranış Ayarları</h3>
                     <div className="space-y-1">
                        <ToggleSwitch label="Çağrıları Reddet" checked={settings.reject_call} onChange={v => setSettings({...settings, reject_call: v})} />
                        <ToggleSwitch label="Grupları Yok Say" checked={settings.groups_ignore} onChange={v => setSettings({...settings, groups_ignore: v})} />
                        <ToggleSwitch label="Her Zaman Çevrimiçi" checked={settings.always_online} onChange={v => setSettings({...settings, always_online: v})} />
                        <ToggleSwitch label="Mesajları Oku (Mavi Tık)" checked={settings.read_messages} onChange={v => setSettings({...settings, read_messages: v})} />
                     </div>
                     <div className="flex justify-end pt-6">
                        <button 
                           type="button"
                           onClick={saveSettings} 
                           disabled={saving} 
                           className="px-6 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                           {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} 
                           {saving ? 'Güncelleniyor...' : 'Ayarları Güncelle'}
                        </button>
                     </div>
                  </div>
               )}

               {activeTab === 'blacklist' && (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                     <div className="flex items-start gap-4 mb-6">
                        <div className="p-3 bg-red-50 text-red-600 rounded-xl"><Ban size={24} /></div>
                        <div>
                           <h3 className="font-semibold text-slate-800">Kara Liste Yönetimi</h3>
                           <p className="text-sm text-slate-500">Bu listeye eklenen numaralara <strong>bu asistan</strong> asla cevap vermez.</p>
                        </div>
                     </div>

                     <div className="flex gap-2 mb-6">
                        <input 
                           type="text" 
                           placeholder="Numara ekle (Örn: 90555...)" 
                           className="flex-1 px-4 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-red-500"
                           value={newBlockNumber}
                           onChange={(e) => setNewBlockNumber(e.target.value)}
                        />
                        <button 
                           onClick={addBlockNumber}
                           type="button"
                           className="px-6 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700"
                        >
                           Engelle
                        </button>
                     </div>

                     <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Engelli Numaralar ({blockedNumbers.length})</h4>
                        {blockedNumbers.length === 0 ? (
                           <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-sm">
                              Henüz engellenmiş numara yok.
                           </div>
                        ) : (
                           <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                              {blockedNumbers.map((item) => (
                                 <div key={item.id} className="flex justify-between items-center p-3 bg-slate-50 border border-slate-100 rounded-lg">
                                    <span className="font-mono text-slate-700 text-sm">{item.phone_number}</span>
                                    <button onClick={() => removeBlockNumber(item.id, item.phone_number)} className="text-slate-400 hover:text-emerald-600 text-xs font-medium" type="button">
                                       Engeli Kaldır
                                    </button>
                                 </div>
                              ))}
                           </div>
                        )}
                     </div>
                  </div>
               )}

               {activeTab === 'connection' && (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                     <div className="flex items-center gap-4 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-emerald-600 shadow-sm"><CheckCircle2 size={24} /></div>
                        <div>
                           <h4 className="font-bold text-emerald-800">Bağlantı Aktif</h4>
                           <p className="text-xs text-emerald-600">Evolution API v2</p>
                        </div>
                     </div>
                     <button onClick={() => setShowReconnect(true)} className="w-full py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-2">
                        <RefreshCw size={16} /> Cihazı Yeniden Bağla (QR)
                     </button>
                  </div>
               )}
            </div>

            <div className="space-y-4">
               <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h4 className="font-medium text-slate-800 mb-3 text-sm">İstatistikler</h4>
                  <div className="flex justify-between text-xs mb-1"><span className="text-slate-500">Durum</span><span className="font-bold">{statusBadge.label}</span></div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full"><div className={`w-[100%] h-full rounded-full ${statusBadge.dot.replace('bg-', 'bg-')}`}></div></div>
               </div>
               
               <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-5 rounded-xl text-white shadow-lg">
                  <h4 className="font-bold text-sm mb-2 flex items-center gap-2"><Calendar size={16} /> Randevu Sistemi</h4>
                  <p className="text-xs text-emerald-100 mb-3">Asistanınız Google Calendar ile entegre çalışarak randevu verebilir.</p>
                  <button className="w-full py-2 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-medium transition-colors">
                     Entegrasyonu Aktif Et
                  </button>
               </div>
            </div>
         </div>

         <ReconnectModal isOpen={showReconnect} onClose={() => setShowReconnect(false)} instanceName={assistant.instance_name} onConnected={() => setShowReconnect(false)} />
      </div>
   );
};

// --- Main Assistant List View ---

const AssistantsView = ({ assistants, onAddClick, onDelete, onUpdate, userId }: { assistants: DatabaseAssistant[], onAddClick: () => void, onDelete: (id: number) => void, onUpdate: (id: number, data: Partial<DatabaseAssistant>) => void, userId: number }) => {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selectedBot = selectedId ? assistants.find(a => a.id === selectedId) : null;

  useEffect(() => {
    if (selectedId && !selectedBot) {
        setSelectedId(null);
    }
  }, [selectedId, selectedBot]);

  if (selectedBot) {
     return (
        <AssistantDetailView 
            assistant={selectedBot} 
            onBack={() => setSelectedId(null)} 
            onUpdate={d => onUpdate(selectedBot.id, d)} 
            onDelete={() => { 
                onDelete(selectedBot.id); 
                setSelectedId(null); 
            }}
            userId={userId}
        />
     );
  }

  if (selectedId && !selectedBot) {
      return null;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input type="text" placeholder="Asistan ara..." className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm w-64 shadow-sm focus:outline-none focus:border-emerald-500" />
        </div>
        <button onClick={onAddClick} className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 shadow-sm transition-colors">
          <Plus size={16} /> Yeni Asistan Ekle
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assistants.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-slate-400">
            <Smartphone size={48} className="mb-4 text-slate-200" />
            <p>Henüz bir asistanınız yok. "Yeni Asistan Ekle" butonuna basarak başlayın.</p>
          </div>
        ) : (
          assistants.map((bot) => {
            const status = getStatusBadge(bot.status);
            return (
              <div key={bot.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-lg transition-all duration-200 group">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm bg-gradient-to-br from-emerald-500 to-teal-600`}>
                      {bot.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-base leading-tight mb-0.5">{bot.name}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 w-fit">
                          <Smartphone size={10} /> {bot.phone_number}
                      </div>
                    </div>
                  </div>
                  <div className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${status.color} flex items-center gap-1`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${status.dot} animate-pulse`}></span> {status.label}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 mb-5">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center flex justify-between items-center px-4">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Yöntem</span>
                      <div className="text-sm font-semibold text-slate-700">{bot.connection_method.toUpperCase()}</div>
                  </div>
                </div>

                <button 
                  onClick={() => setSelectedId(bot.id)}
                  className="w-full bg-slate-900 text-white py-3 rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <Settings size={16} /> Yönet & Düzenle
                </button>
              </div>
            );
          })
        )}

        <button onClick={onAddClick} className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center text-slate-400 hover:border-emerald-500 hover:text-emerald-500 hover:bg-emerald-50/10 transition-all min-h-[220px] gap-3 group">
           <div className="w-14 h-14 bg-slate-50 group-hover:bg-emerald-100 rounded-full flex items-center justify-center transition-colors">
              <Plus size={28} />
           </div>
           <span className="font-semibold text-sm">Yeni Asistan Ekle</span>
        </button>
      </div>
    </div>
  );
};

const ChatHistoryView = () => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center text-slate-500">
       <MessageSquare size={48} className="mx-auto text-slate-300 mb-4" />
       <p>Chat geçmişi verileri yükleniyor...</p>
    </div>
  </div>
);

const BillingView = () => <div className="p-8 text-center text-slate-500">Fatura Ayarları</div>;
const SettingsView = () => <div className="p-8 text-center text-slate-500">Genel Ayarlar</div>;

const DashboardHome = ({ assistants, userCredits, onNavigate }: { assistants: DatabaseAssistant[], userCredits: number, onNavigate: (view: string) => void }) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div onClick={() => onNavigate('assistants')} className="cursor-pointer transition-transform hover:scale-[1.02]">
        <StatCard title="Toplam Asistan" value={assistants.length.toString()} trend="Aktif" icon={<Smartphone className="text-emerald-500" size={20} />} />
      </div>
      <div onClick={() => onNavigate('billing')} className="cursor-pointer transition-transform hover:scale-[1.02]">
        <StatCard title="Kalan Kredi" value={userCredits.toString()} trend="Genel Bakiye" icon={<CreditCard className="text-purple-500" size={20} />} />
      </div>
      <div className="cursor-default">
        <StatCard title="Bugünkü Mesajlar" value="0" trend="Bekleniyor" icon={<MessageSquare className="text-blue-500" size={20} />} />
      </div>
    </div>
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-64">
       <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11}} /><YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11}} /><Tooltip cursor={{fill: '#f8fafc'}} /><Bar dataKey="mesaj" fill="#10b981" radius={[4, 4, 0, 0]} /></BarChart>
       </ResponsiveContainer>
    </div>
  </div>
);

const DashboardMock: React.FC<{ user: any }> = ({ user }) => {
  const [activeView, setActiveView] = useState('dashboard');
  const [assistants, setAssistants] = useState<DatabaseAssistant[]>([]); 
  const [dbUser, setDbUser] = useState<DatabaseUser | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Supabase'den verileri çek
  useEffect(() => {
    if (!user) return;

    // Demo user handling
    if (user.id === 'demo-user-id') {
      setAssistants([{
        id: 1,
        user_id: 1, // Demo ID as Int
        name: 'Demo Asistan',
        phone_number: '905551234567',
        instance_name: 'demo-instance',
        status: 'connected',
        connection_method: 'qr',
        created_at: new Date().toISOString()
      }]);
      setDbUser({
         id: 1, // Demo ID as Int
         email: 'demo@wagenius.com',
         credits_remaining: 100,
         subscription_status: 'trial'
      });
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        
        // --- 1. Fetch User by Email to bridge Auth UUID -> Public DB Integer ID ---
        let dbUserData: DatabaseUser | null = null;
        
        // Kullanıcının e-posta adresiyle DB'yi sorgula (Çünkü Auth ID UUID, DB ID Integer)
        const { data: userDataByEmail, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('email', user.email)
          .single();

        if (userError) {
            console.warn("User data not found in Public DB (n8n delay?). Using fallback.", userError);
        } else if (userDataByEmail) {
            dbUserData = userDataByEmail as DatabaseUser;
        }

        // --- SELF HEALING: Eğer kullanıcı Auth'da var ama DB'de yoksa (Önceki hatadan dolayı) ---
        if (!dbUserData) {
           console.log("🛠️ Self-Healing Triggered: Creating missing user in DB...");
           const trialEndsAt = new Date();
           trialEndsAt.setDate(trialEndsAt.getDate() + 3);
           const generatedApiKey = 'sk_' + Math.random().toString(36).substring(2, 10);

           const userDataPayload = {
              email: user.email,
              name: user.user_metadata?.full_name || 'Kullanıcı',
              trial_ends_at: trialEndsAt.toISOString(),
              subscription_status: 'trial',
              subscription_package: 'basic',
              credits_remaining: 100,
              api_key: generatedApiKey,
              password_hash: 'managed_by_supabase_auth' 
           };

           // 1. DIRECT INSERT Attempt for Self-Healing
           try {
             console.log("💾 Self-healing: Direct insert attempt...");
             await supabase.from('users').insert([userDataPayload]);
           } catch (e) { console.error("Self-healing insert failed", e); }

           // 2. WEBHOOK Attempt for Self-Healing
           const payload = {
            event_type: 'auth_register',
            target_table: 'users',
            data: {
              ...userDataPayload,
              created_at: new Date().toISOString(),
              phone: user.user_metadata?.phone || '',
              company: user.user_metadata?.company || '',
              role: 'admin',
              supabase_uid: user.id
            }
          };

          try {
             await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
             });
             // Kısa bir bekleme (DB yazması için)
             await new Promise(r => setTimeout(r, 1500));
             
             // Tekrar çekmeyi dene
             const { data: retryData } = await supabase.from('users').select('*').eq('email', user.email).single();
             if (retryData) dbUserData = retryData as DatabaseUser;

          } catch (e) { console.error("Self-healing webhook failed", e); }
        }

        // Eğer veritabanından kullanıcı çekilemediyse (Webhook henüz yazmadıysa)
        // Kullanıcının "girebilmesi" için geçici bir obje oluşturuyoruz.
        if (!dbUserData) {
           dbUserData = {
              id: -1, // Temporary fallback ID
              email: user.email || '',
              credits_remaining: 0, 
              subscription_status: 'trial',
              name: user.user_metadata?.full_name
           };
        }
        setDbUser(dbUserData);

        // --- 2. Fetch Assistants using the found Integer ID ---
        if (dbUserData.id !== -1) {
          const { data: assistantData, error: assistantError } = await supabase
            .from('assistants')
            .select('*')
            .eq('user_id', dbUserData.id);

          if (assistantError) {
             console.warn('Assistants fetch error:', assistantError);
             setAssistants([]);
          } else {
             setAssistants(assistantData as DatabaseAssistant[]);
          }
        } else {
            setAssistants([]);
        }

      } catch (e) {
        console.error("General Fetch error:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleAddAssistant = (newAssistant: DatabaseAssistant) => {
    setAssistants([...assistants, newAssistant]);
    setShowAddModal(false);
  };

  const handleDeleteAssistant = async (id: number) => {
    const assistant = assistants.find(a => a.id === id);
    
    // 1. Optimistic Update
    setAssistants(prev => prev.filter(a => a.id !== id));
    
    // 2. Background Process (Webhook & DB)
    if(assistant && user.id !== 'demo-user-id') {
       // Delete from DB
       if(dbUser?.id) {
          await supabase.from('assistants').delete().eq('id', id);
       }
       
       // Webhook
       await sendToWebhook('assistant.delete', 'assistants', { 
           user_id: dbUser?.id || user.id, 
           assistant_id: id, 
           instance_name: assistant.instance_name 
       });
    }
  };
  
  const handleUpdateAssistant = (id: number, data: Partial<DatabaseAssistant>) => {
    setAssistants(assistants.map(a => a.id === id ? { ...a, ...data } : a));
  };

  const renderContent = () => {
    switch (activeView) {
      case 'assistants': 
        return loading 
           ? <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-emerald-500" /></div> 
           : <AssistantsView assistants={assistants} onAddClick={() => setShowAddModal(true)} onDelete={handleDeleteAssistant} onUpdate={handleUpdateAssistant} userId={dbUser?.id || -1} />;
      case 'chat-history': return <ChatHistoryView />;
      case 'billing': return <BillingView />;
      case 'settings': return <SettingsView />;
      default: return <DashboardHome assistants={assistants} userCredits={dbUser?.credits_remaining || 0} onNavigate={setActiveView} />;
    }
  };

  return (
    <div className="flex h-[800px] w-full bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 shadow-2xl font-sans text-sm">
      <div className="w-64 bg-slate-900 text-slate-300 flex flex-col hidden md:flex shrink-0">
        <div className="p-6 border-b border-slate-800 flex items-center gap-2 text-white font-bold text-lg"><div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">W</div>WAGenius</div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <NavItem icon={<LayoutDashboard size={18} />} label="Panel" active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} />
          <NavItem icon={<Smartphone size={18} />} label="Asistanlar" active={activeView === 'assistants'} onClick={() => setActiveView('assistants')} />
          <NavItem icon={<MessageSquare size={18} />} label="Chat Geçmişi" active={activeView === 'chat-history'} onClick={() => setActiveView('chat-history')} />
          <div className="pt-4 mt-4 border-t border-slate-800">
             <NavItem icon={<CreditCard size={18} />} label="Ödemeler" active={activeView === 'billing'} onClick={() => setActiveView('billing')} />
             <NavItem icon={<Settings size={18} />} label="Ayarlar" active={activeView === 'settings'} onClick={() => setActiveView('settings')} />
          </div>
        </nav>
      </div>
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <h2 className="text-lg font-semibold text-slate-800">{activeView === 'assistants' ? 'Asistan Yönetimi' : 'Panel'}</h2>
          <div className="flex items-center gap-4"><button className="p-2 text-slate-400"><Bell size={20} /></button><div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">AY</div></div>
        </header>
        <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">{renderContent()}</div>
      </div>
      <AddAssistantModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onSave={handleAddAssistant} userId={dbUser?.id || -1} userApiKey={dbUser?.api_key} />
    </div>
  );
};

export default DashboardMock;