import { 
  Mail, FileText, BarChart3, Presentation, 
  Settings, HelpCircle, Grid, Search, Sparkles, ChevronRight,
  StickyNote, Cloud, Bot, LogOut
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../lib/AuthContext';

export default function RPortal() {
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const apps = [
    { 
      id: 'mail', 
      name: 'RMail', 
      icon: Mail, 
      color: 'bg-red-500', 
      path: '/mail', 
      description: 'Intelligente E-Mails mit Gemini AI Integration.' 
    },
    { 
      id: 'doc', 
      name: 'RDoc', 
      icon: FileText, 
      color: 'bg-blue-600', 
      path: '/doc', 
      description: 'Dokumente mit AI-Co-Editor erstellen.' 
    },
    { 
      id: 'excel', 
      name: 'RGrid', 
      icon: BarChart3, 
      color: 'bg-green-600', 
      path: '/excel', 
      description: 'Starke Berechnungen und Datenanalyse mit RGrid-Technologie.' 
    },
    { 
      id: 'present', 
      name: 'RPresent', 
      icon: Presentation, 
      color: 'bg-amber-500', 
      path: '/present', 
      description: 'Folien mit Gemini-Bildgenerierung.' 
    },
    { 
      id: 'cloud', 
      name: 'RCloud', 
      icon: Cloud, 
      color: 'bg-indigo-500', 
      path: '/cloud', 
      description: 'Sicherer Cloud-Speicher für alle deine Dokumente.' 
    },
    { 
      id: 'notes', 
      name: 'RNotes', 
      icon: StickyNote, 
      color: 'bg-yellow-400', 
      path: '/notes', 
      description: 'Schnelle Notizen und Gedanken festhalten.' 
    },
    { 
      id: 'roify', 
      name: 'Roify AI', 
      icon: Bot, 
      color: 'bg-gradient-to-tr from-indigo-600 to-pink-500', 
      path: '/roify', 
      description: 'Dein persönlicher KI-Experte. Frag Roify alles.' 
    },
  ];

  return (
    <div className="min-h-screen bg-[#f6f8fc] dark:bg-[#0b0c0d] flex flex-col">
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-6 bg-white dark:bg-[#1e1f20] border-b dark:border-[#3c4043] sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center">
             <Sparkles size={18} className="text-white" />
          </div>
          <span className="text-xl font-medium text-[#444746] dark:text-[#c4c7c5]">RSuite</span>
        </div>
        
        <div className="flex-1 max-w-xl mx-8 hidden md:block">
           <div className="relative flex items-center bg-[#f1f3f4] dark:bg-[#3c4043] rounded-full px-4 h-11">
              <Search size={20} className="text-[#5f6368] dark:text-[#c4c7c5]" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="In der Suite suchen" 
                className="bg-transparent border-none outline-none flex-1 px-3 text-sm"
              />
           </div>
        </div>

        <div className="flex items-center gap-4">
           <Grid size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer" />
           <div className="group relative">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold ring-2 ring-[#f1f3f4] dark:ring-[#3c4043] cursor-pointer overflow-hidden shadow-sm">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="User" referrerPolicy="no-referrer" />
                ) : (
                  <span>{user?.displayName?.charAt(0) || 'R'}</span>
                )}
              </div>
              <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-[#1e1f20] border dark:border-[#3c4043] rounded-2xl shadow-xl p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto z-[60]">
                 <div className="p-3 border-b dark:border-[#3c4043]">
                    <p className="text-xs font-bold truncate">{user?.displayName}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                 </div>
                 <button 
                  onClick={logout}
                  className="w-full flex items-center gap-3 p-3 text-red-500 text-sm hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-colors mt-1"
                 >
                    <LogOut size={16} />
                    Abmelden
                 </button>
              </div>
           </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="text-4xl md:text-6xl font-normal text-[#1f1f1f] dark:text-[#e3e3e3] mb-4">
            Willkommen bei <span className="font-bold text-blue-600">RSuite</span>
          </h1>
          <p className="text-lg text-[#5f6368] dark:text-[#c4c7c5] max-w-2xl mx-auto">
            Ihre Produktivitätszentrale. Alles was Sie brauchen, an einem Ort, unterstützt durch die Kraft von <span className="text-purple-600 font-bold">Roify AI</span>.
          </p>
        </motion.div>

        {/* Apps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
          {apps.filter(app => 
            app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
            app.description.toLowerCase().includes(searchQuery.toLowerCase())
          ).map((app, i) => (
            <Link key={app.id} to={app.path}>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-[#1e1f20] p-8 rounded-3xl border border-[#f1f3f4] dark:border-[#3c4043] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer h-full flex flex-col justify-between"
              >
                <div>
                  <div className={`${app.color} w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform`}>
                    <app.icon size={32} className="text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-[#1f1f1f] dark:text-[#e3e3e3] mb-2">{app.name}</h2>
                  <p className="text-sm text-[#5f6368] dark:text-[#c4c7c5] leading-relaxed">
                    {app.description}
                  </p>
                </div>
                
                <div className="mt-8 flex items-center text-blue-600 font-bold text-sm">
                  Öffnen
                  <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </motion.div>
            </Link>
          ))}
        </div>

        {/* Status Section */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 border-t dark:border-[#3c4043] pt-12">
           <div className="space-y-2">
              <h3 className="font-bold text-[#1f1f1f] dark:text-[#e3e3e3]">Zuletzt verwendet</h3>
              <p className="text-sm text-[#5f6368] dark:text-[#c4c7c5] italic opacity-50">Keine Dokumente gefunden.</p>
           </div>
           <div className="space-y-2">
              <h3 className="font-bold text-[#1f1f1f] dark:text-[#e3e3e3]">Empfohlen</h3>
              <p className="text-sm text-[#5f6368] dark:text-[#c4c7c5]">Willkommen bei RSuite – Verbinde dein Konto für Live-Funktionen.</p>
           </div>
           <div className="space-y-2 text-center md:text-right">
              <div className="inline-flex items-center gap-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 px-4 py-2 rounded-full text-xs font-bold border border-purple-100 dark:border-purple-900/40">
                 <Sparkles size={14} />
                 Gemini ist bereit
              </div>
           </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 border-t dark:border-[#3c4043] text-center text-xs text-[#5f6368] dark:text-[#c4c7c5]">
         &copy; 2026 RSuite Productivity Suite. Powered by Google Cloud & Gemini.
      </footer>
    </div>
  );
}
