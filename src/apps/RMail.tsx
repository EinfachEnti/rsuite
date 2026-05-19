import { useState, useEffect } from 'react';
import { 
  Search, Menu, Settings, HelpCircle, Grid, Inbox, Star, Send, File, Trash, 
  ChevronRight, ChevronLeft, Plus, Sparkles, X, SendHorizontal, RefreshCcw, 
  Trash2, Mail, ExternalLink, Moon, Sun, MoreVertical, Archive, ArrowLeft, 
  CheckCircle2, AlertCircle, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Email, UserProfile } from '../types';
import { initAuth, googleSignIn } from '../lib/firebase';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '../lib/AuthContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function RMail() {
  const { logout } = useAuth();
  const [emails, setEmails] = useState<Email[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [activeTab, setActiveTab] = useState<'primary' | 'promotions' | 'social' | 'updates'>('primary');
  const [activeFolder, setActiveFolder] = useState('inbox');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAISidebarOpen, setIsAISidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);

  // Gemini State
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiReplies, setAiReplies] = useState<string[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState("");
  const [isDrafting, setIsDrafting] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState("");

  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [composeData, setComposeData] = useState({ to: "", subject: "", body: "" });

  useEffect(() => {
    initAuth(
      (firebaseUser, accessToken) => {
        setUser({
          name: firebaseUser.displayName || 'User',
          email: firebaseUser.email || '',
          photoUrl: firebaseUser.photoURL || ''
        });
        setToken(accessToken);
        setNeedsAuth(false);
        fetchLiveEmails(accessToken);
      },
      () => setNeedsAuth(true)
    );
  }, []);

  useEffect(() => {
    if (selectedEmail) {
      handleAISummarize(selectedEmail);
    } else {
      setAiSummary(null);
      setAiReplies([]);
    }
  }, [selectedEmail]);

  const fetchLiveEmails = async (accessToken: string) => {
    setLoading(true);
    try {
      const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=25', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const data = await res.json();
      
      if (data.messages) {
        const fullEmails = await Promise.all(data.messages.map(async (msg: any) => {
          const detailRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, {
            headers: { Authorization: `Bearer ${accessToken}` }
          });
          const detail = await detailRes.json();
          
          const subject = detail.payload.headers.find((h: any) => h.name === 'Subject')?.value || '(Kein Betreff)';
          const from = detail.payload.headers.find((h: any) => h.name === 'From')?.value || 'Unbekannt';
          const date = new Date(parseInt(detail.internalDate)).toLocaleDateString([], { day: '2-digit', month: 'short' });
          const isStarred = detail.labelIds.includes('STARRED');
          const isTrash = detail.labelIds.includes('TRASH');
          
          return {
            id: detail.id,
            sender: from.split('<')[0].trim(),
            senderEmail: from.match(/<(.+)>/)?.[1] || from,
            subject: subject,
            snippet: detail.snippet,
            date: date,
            isRead: !detail.labelIds.includes('UNREAD'),
            category: detail.labelIds.includes('CATEGORY_PROMOTIONS') ? 'promotions' : 
                      detail.labelIds.includes('CATEGORY_SOCIAL') ? 'social' : 
                      detail.labelIds.includes('CATEGORY_UPDATES') ? 'updates' : 'primary',
            content: detail.snippet,
            isStarred,
            isTrash
          } as Email & { isStarred: boolean; isTrash: boolean };
        }));
        setEmails(fullEmails);
      }
    } catch (error) {
      console.error("Live fetch error", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!token) {
      alert("Bitte verbinde dich zuerst mit deinem Google Konto!");
      return;
    }
    try {
      const utf8Subject = `=?utf-8?B?${btoa(unescape(encodeURIComponent(composeData.subject)))}?=`;
      const message = [
        `To: ${composeData.to}`,
        `Subject: ${utf8Subject}`,
        'Content-Type: text/plain; charset="UTF-8"',
        '',
        composeData.body
      ].join('\r\n');

      const encodedMessage = btoa(unescape(encodeURIComponent(message))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: encodedMessage })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Fehler beim Senden");
      }
      
      setIsComposeOpen(false);
      setComposeData({ to: "", subject: "", body: "" });
      alert("E-Mail erfolgreich gesendet!");
    } catch (e: any) {
      console.error("Send error", e);
      alert("Fehler beim Senden: " + e.message);
    }
  };

  const toggleStar = async (emailId: string, currentStarred: boolean) => {
    if (token) {
      try {
        await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${emailId}/modify`, {
          method: 'POST',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ 
            addLabelIds: currentStarred ? [] : ['STARRED'],
            removeLabelIds: currentStarred ? ['STARRED'] : []
          })
        });
      } catch (e) {
        console.error("Star toggle error", e);
      }
    }
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, isStarred: !currentStarred } : e));
  };

  const archiveEmail = async (emailId: string) => {
    if (token) {
      try {
        await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${emailId}/modify`, {
          method: 'POST',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ removeLabelIds: ['INBOX'] })
        });
      } catch (e) {
        console.error("Archive error", e);
      }
    }
    setEmails(prev => prev.filter(e => e.id !== emailId));
    setSelectedEmail(null);
  };

  const markAsRead = async (emailId: string) => {
    if (token) {
      try {
        await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${emailId}/modify`, {
          method: 'POST',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ removeLabelIds: ['UNREAD'] })
        });
      } catch (e) {
        console.error("Mark read error", e);
      }
    }
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, isRead: true } : e));
  };

  const trashEmail = async (emailId: string) => {
    if (window.confirm("Möchten Sie diese E-Mail wirklich löschen?")) {
      if (token) {
        try {
          await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${emailId}/trash`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          });
        } catch (e) {
          console.error("Trash error", e);
        }
      }
      setEmails(prev => prev.filter(e => e.id !== emailId));
      setSelectedEmail(null);
    }
  };

  const handleAISummarize = async (email: Email) => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/gemini/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: email.content || email.snippet })
      });
      const data = await res.json();
      setAiSummary(data.summary);

      const replyRes = await fetch('/api/gemini/replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: email.content || email.snippet })
      });
      const replyData = await replyRes.json();
      setAiReplies(replyData.replies);
    } catch (e) {
      console.error("AI summarize error", e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDraftGeneration = async () => {
    if (!draftPrompt) return;
    setIsDrafting(true);
    try {
      const res = await fetch('/api/gemini/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: draftPrompt, 
          context: selectedEmail ? (selectedEmail.content || selectedEmail.snippet) : "" 
        })
      });
      const data = await res.json();
      setGeneratedDraft(data.draft);
    } catch (e) {
      console.error("Draft error", e);
    } finally {
      setIsDrafting(false);
    }
  };

  const handleLogin = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        setUser({
          name: result.user.displayName || 'User',
          email: result.user.email || '',
          photoUrl: result.user.photoURL || ''
        });
        setToken(result.accessToken);
        setNeedsAuth(false);
        fetchLiveEmails(result.accessToken);
      }
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  const filteredEmails = emails
    .filter(e => {
      // Folder filtering
      if (activeFolder === 'starred') return e.isStarred;
      if (activeFolder === 'trash') return e.isTrash;
      if (activeFolder === 'sent') return false;
      if (activeFolder === 'inbox') return e.category === activeTab && !e.isTrash;
      return true;
    })
    .filter(e => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return e.subject.toLowerCase().includes(q) || 
             e.sender.toLowerCase().includes(q) || 
             e.snippet.toLowerCase().includes(q);
    });

  const unreadCount = emails.filter(e => !e.isRead && !e.isTrash).length;
  const starredCount = emails.filter(e => e.isStarred && !e.isTrash).length;

  const [language, setLanguage] = useState<'de' | 'en' | 'fr' | 'es'>('de');
  const [showSettings, setShowSettings] = useState(false);

  const languages = {
    de: { inbox: 'Posteingang', compose: 'Schreiben', search: 'In E-Mails suchen' },
    en: { inbox: 'Inbox', compose: 'Compose', search: 'Search mail' },
    fr: { inbox: 'Boîte de réception', compose: 'Écrire', search: 'Rechercher' },
    es: { inbox: 'Recibidos', compose: 'Redactar', search: 'Buscar correo' }
  };

  const t = languages[language];

  return (
    <div className={cn(
      "flex h-full w-full overflow-hidden transition-colors duration-300",
      isDarkMode ? "bg-[#0b0c0d] text-[#e3e3e3]" : "bg-[#f6f8fc] text-[#1f1f1f]"
    )}>
      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
            onClick={() => setShowSettings(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className={cn(
                "w-full max-w-md rounded-3xl p-8 shadow-2xl relative",
                isDarkMode ? "bg-[#1e1f20] border border-[#3c4043]" : "bg-white"
              )}
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setShowSettings(false)}
                className="absolute right-6 top-6 p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X size={20} />
              </button>
              <h2 className="text-2xl font-normal mb-8">Einstellungen</h2>
              
              <div className="space-y-6">
                <section>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-3">Sprache / Language</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['de', 'en', 'fr', 'es'] as const).map(lang => (
                      <button 
                        key={lang}
                        onClick={() => setLanguage(lang)}
                        className={cn(
                          "px-4 py-2 rounded-xl border text-sm font-medium transition-all",
                          language === lang 
                            ? "bg-blue-600 border-blue-600 text-white" 
                            : "bg-transparent border-slate-200 dark:border-slate-800 hover:border-blue-300"
                        )}
                      >
                        {lang === 'de' ? 'Deutsch' : lang === 'en' ? 'English' : lang === 'fr' ? 'Français' : 'Español'}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-3">Erscheinungsbild</label>
                  <button 
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#131314] hover:bg-slate-100 dark:hover:bg-[#1e1f20] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
                      <span className="text-sm">Dunkelmodus</span>
                    </div>
                    <div className={cn(
                      "w-10 h-6 rounded-full relative transition-colors",
                      isDarkMode ? "bg-blue-600" : "bg-slate-300"
                    )}>
                      <div className={cn(
                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                        isDarkMode ? "left-5" : "left-1"
                      )} />
                    </div>
                  </button>
                </section>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside 
        animate={{ width: isSidebarOpen ? 256 : 72 }}
        className={cn(
          "flex flex-col flex-shrink-0 z-20 py-2",
          isDarkMode ? "bg-[#0b0c0d]" : "bg-[#f6f8fc]"
        )}
      >
        <div className="flex items-center px-4 mb-4 gap-4">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors"
          >
            <Menu size={20} className={isDarkMode ? "text-[#c4c7c5]" : "text-[#444746]"} />
          </button>
          {isSidebarOpen && (
            <div className="flex items-center gap-2">
              <svg className="w-8 h-8" viewBox="0 0 48 48" fill="none"><path d="M42 6H6a2 2 0 0 0-2 2v32a2 2 0 0 0 2 2h36a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Z" fill="#EA4335"/><path d="M4 8.5v31l16-11.5L4 8.5Z" fill="#FBBC04"/><path d="M44 8.5v31L28 28l16-19.5Z" fill="#34A853"/><path d="M24 31 4 8.5h40L24 31Z" fill="#C5221F"/><path d="M4 39.5 24 25l20 14.5V40H4v-.5Z" fill="#4285F4"/></svg>
              <span className="text-xl font-medium tracking-tight text-[#444746] dark:text-[#c4c7c5]">RMail</span>
            </div>
          )}
        </div>

        <div className="px-3 mb-6">
          <button 
            onClick={() => setIsComposeOpen(true)}
            className={cn(
              "flex items-center justify-center gap-3 bg-[#c2e7ff] text-[#001d35] font-medium rounded-2xl transition-all shadow-sm hover:shadow-md",
              isSidebarOpen ? "px-6 py-4 w-full" : "w-12 h-12"
            )}
          >
            <Plus size={24} />
            {isSidebarOpen && <span>{t.compose}</span>}
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-0.5">
          {[
            { id: 'inbox', icon: Inbox, label: t.inbox, count: unreadCount },
            { id: 'starred', icon: Star, label: 'Markiert', count: starredCount },
            { id: 'sent', icon: Send, label: 'Gesendet' },
            { id: 'drafts', icon: File, label: 'Entwürfe' },
            { id: 'trash', icon: Trash, label: 'Papierkorb' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveFolder(item.id)}
              className={cn(
                "sidebar-item",
                activeFolder === item.id 
                  ? "sidebar-item-active"
                  : (isDarkMode ? "hover:bg-[#1e1f20] text-[#c4c7c5]" : "hover:bg-[#eaebef] text-[#444746]")
              )}
            >
              <item.icon size={18} />
              {isSidebarOpen && (
                <>
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.count && <span className="text-xs font-bold">{item.count}</span>}
                </>
              )}
            </button>
          ))}
        </nav>
      </motion.aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-4 gap-4">
          <div className="flex-1 max-w-2xl">
            <div className={cn(
              "flex items-center gap-2 px-4 h-12 rounded-full transition-all",
              isDarkMode ? "bg-[#1e1f20] border border-[#3c4043]" : "bg-[#eaf1fb]"
             )}>
              <Search size={20} className="text-[#444746] dark:text-[#c4c7c5]" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.search} 
                className="bg-transparent border-none outline-none flex-1 text-sm placeholder:text-[#5f6368] dark:placeholder:text-slate-500"
              />
              <button onClick={() => setShowSettings(true)}>
                <Settings size={20} className="text-[#444746] dark:text-[#c4c7c5] cursor-pointer" />
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors"
            >
              {isDarkMode ? <Sun size={20} className="text-[#c4c7c5]" /> : <Moon size={20} className="text-[#444746]" />}
            </button>
            <HelpCircle size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer hidden sm:block" />
            <Grid size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer hidden sm:block" />
            
            {user ? (
               <div className="flex items-center gap-2 pl-2">
                 <div className="text-right hidden md:block">
                   <p className="text-xs font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">{user.name}</p>
                   <p className="text-[10px] text-slate-500">{user.email}</p>
                 </div>
                 <button onClick={logout} className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700">
                    <img src={user.photoUrl || "https://ui-avatars.com/api/?name="+user.name} alt="Profile" className="w-full h-full object-cover" />
                 </button>
               </div>
            ) : (
              <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg">R</div>
            )}
          </div>
        </header>

        {/* Email List / Detail View */}
        <div className="flex-1 overflow-hidden flex flex-col mx-4 mb-4 rounded-2xl bg-white dark:bg-[#1e1f20] shadow-sm border border-[#f1f3f4] dark:border-[#3c4043] relative">
          
          <AnimatePresence mode="wait">
            {!selectedEmail ? (
              <motion.div 
                key="list"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex-1 flex flex-col overflow-hidden"
              >
                {/* Tabs */}
                <div className="flex border-b border-[#f1f3f4] dark:border-[#3c4043]">
                  {[
                    { id: 'primary', label: 'Allgemein', icon: Inbox, color: 'text-[#0b57d0]' },
                    { id: 'promotions', label: 'Angebote', icon: Archive, badge: '12 neu', color: 'text-green-700' },
                    { id: 'social', label: 'Soziale Netzwerke', icon: Mail, badge: '5 neu', color: 'text-blue-600' },
                    { id: 'updates', label: 'Benachrichtigungen', icon: AlertCircle, color: 'text-[#5f6368]' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={cn(
                        "gmail-tab",
                        activeTab === tab.id && "gmail-tab-active"
                      )}
                    >
                      <tab.icon size={18} className={activeTab === tab.id ? tab.color : ""} />
                      <span className="text-sm font-medium">{tab.label}</span>
                      {tab.badge && (
                        <span className={cn(
                          "text-[10px] px-1.5 py-0.5 rounded-sm font-bold text-white",
                          tab.id === 'promotions' ? "bg-green-700" : "bg-blue-600"
                        )}>
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Email Rows */}
                <div className="flex-1 overflow-y-auto">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center h-full gap-4">
                      <Loader2 className="animate-spin text-blue-500" size={32} />
                      <p className="text-slate-500 text-sm">E-Mails werden geladen...</p>
                    </div>
                  ) : filteredEmails.length > 0 ? (
                    filteredEmails.map((email) => (
                      <div 
                        key={email.id}
                        onClick={() => {
                          setSelectedEmail(email);
                          markAsRead(email.id);
                        }}
                        className={cn(
                          "email-row group",
                          !email.isRead && (isDarkMode ? "bg-[#1e1f20]/80" : "bg-[#f2f6fc]"),
                          !email.isRead ? "font-bold text-[#1f1f1f] dark:text-[#e3e3e3]" : "text-[#5f6368] dark:text-[#c4c7c5]"
                        )}
                      >
                        <input type="checkbox" className="mr-4 h-4 w-4 rounded border-slate-300 pointer-events-none" />
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleStar(email.id, !!email.isStarred); }}
                          className={cn(
                            "flex-shrink-0 transition-colors",
                            email.isStarred ? "text-amber-400" : "text-slate-300 hover:text-amber-400"
                          )}
                        >
                          <Star size={18} fill={email.isStarred ? "currentColor" : "none"} />
                        </button>
                        <div className="w-48 truncate mx-4">
                          <span className="truncate">{email.sender}</span>
                        </div>
                        <div className="flex-1 truncate">
                          <span>{email.subject}</span>
                          <span className="text-[#a8aaad] font-normal"> - {email.snippet}</span>
                        </div>
                        <div className="flex items-center gap-4">
                           <div className="opacity-0 group-hover:opacity-100 flex items-center gap-2 transition-opacity">
                             <button onClick={(e) => { e.stopPropagation(); trashEmail(email.id); }} className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded transition-colors">
                                <Trash2 size={16} />
                             </button>
                             <button className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded transition-colors">
                                <Archive size={16} />
                             </button>
                           </div>
                           {email.hasBadge && (
                             <span className="text-[10px] bg-blue-500 text-white px-2 py-0.5 rounded-full font-medium">Neu</span>
                           )}
                           <span className="text-xs font-normal w-12 text-right">{email.date}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-500 italic">
                       Keine E-Mails in dieser Kategorie.
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="detail"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col overflow-hidden"
              >
                {/* Email Controls */}
                <div className="flex items-center justify-between p-4 border-b border-[#f1f3f4] dark:border-[#3c4043]">
                   <div className="flex items-center gap-4">
                     <button onClick={() => setSelectedEmail(null)} className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full">
                        <ArrowLeft size={20} />
                     </button>
                     <button onClick={() => archiveEmail(selectedEmail.id)} title="Archivieren" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full">
                        <Archive size={20} />
                     </button>
                     <button onClick={() => trashEmail(selectedEmail.id)} title="In Papierkorb" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full">
                        <Trash2 size={20} />
                     </button>
                   </div>
                   <div className="flex items-center gap-2">
                     <span className="text-xs text-[#5f6368] dark:text-[#c4c7c5]">1 von 100</span>
                     <button className="p-1"><ChevronLeft size={18} /></button>
                     <button className="p-1"><ChevronRight size={18} /></button>
                   </div>
                </div>

                {/* Email Meta */}
                <div className="flex-1 overflow-y-auto p-8 bg-white dark:bg-[#1e1f20]">
                  <h1 className="text-2xl font-normal mb-8 text-[#1f1f1f] dark:text-[#e3e3e3]">{selectedEmail.subject}</h1>
                  
                  <div className="flex items-start gap-4 mb-8">
                    <div className="w-10 h-10 rounded-full bg-[#f1f3f4] dark:bg-[#3c4043] flex items-center justify-center text-[#5f6368] dark:text-[#c4c7c5] font-bold">
                       {selectedEmail.sender[0]}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                         <div>
                           <span className="font-bold mr-2 text-[#1f1f1f] dark:text-[#e3e3e3]">{selectedEmail.sender}</span>
                           <span className="text-xs text-[#5f6368] dark:text-[#c4c7c5]">&lt;{selectedEmail.senderEmail}&gt;</span>
                         </div>
                         <span className="text-xs text-[#5f6368] dark:text-[#c4c7c5]">{selectedEmail.date}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-[#5f6368] dark:text-[#c4c7c5] mt-0.5">
                         <span>an mich</span>
                         <ChevronRight size={12} className="rotate-90" />
                      </div>
                    </div>
                  </div>

                  <div className="text-sm leading-relaxed whitespace-pre-wrap max-w-3xl text-[#1f1f1f] dark:text-[#e3e3e3]">
                     {selectedEmail.content || selectedEmail.snippet}
                  </div>

                  {/* AI Smart Replies in Body */}
                  {aiReplies.length > 0 && (
                    <div className="mt-12 flex flex-wrap gap-2">
                       {aiReplies.map((reply, i) => (
                         <button 
                           key={i}
                           className="px-4 py-2 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                         >
                            {reply}
                         </button>
                       ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* AI Sidepanel */}
      <motion.aside
        animate={{ width: isAISidebarOpen ? 320 : 0 }}
        className={cn(
          "flex-shrink-0 flex flex-col relative transition-colors duration-300",
          "ai-sidebar"
        )}
      >
        <button 
          onClick={() => setIsAISidebarOpen(!isAISidebarOpen)}
          className={cn(
            "absolute -left-3 top-20 w-6 h-12 bg-white dark:bg-[#1e1f20] border border-[#f1f3f4] dark:border-[#3c4043] rounded-lg flex items-center justify-center z-30 transition-transform active:scale-95 shadow-sm",
            !isAISidebarOpen && "rotate-180"
          )}
        >
          <ChevronRight size={14} className="text-[#5f6368] dark:text-[#c4c7c5]" />
        </button>

        {isAISidebarOpen && (
          <div className="flex-1 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-[#f1f3f4] dark:border-[#3c4043] flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg transform rotate-3">
                      <Sparkles size={18} className="text-white" />
                   </div>
                   <span className="font-bold text-[#1f1f1f] dark:text-[#e3e3e3]">Roify Assistant</span>
                </div>
                <button className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded">
                   <MoreVertical size={16} className="text-[#5f6368] dark:text-[#c4c7c5]" />
                </button>
             </div>

             <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Summary Section */}
                <div className="space-y-3">
                   <div className="text-[10px] font-bold text-purple-600 dark:text-[#c6a7fb] uppercase mb-1 tracking-wider">Zusammenfassung (TL;DR)</div>
                   <div className={cn(
                     "p-3 rounded-xl text-xs leading-relaxed min-h-[80px] flex items-center border border-purple-100 dark:border-[#424242] shadow-sm",
                     isDarkMode ? "bg-[#131314]" : "bg-white"
                   )}>
                      {aiLoading ? (
                        <div className="flex items-center gap-2 text-slate-400">
                           <Loader2 className="animate-spin" size={14} />
                           <span>Genaueren Blick darauf werfen...</span>
                        </div>
                      ) : selectedEmail ? (
                        <div className="flex items-start gap-3">
                           <CheckCircle2 size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
                           <p className="italic text-[#1f1f1f] dark:text-[#e3e3e3]">"{aiSummary || 'Wähle eine E-Mail zum Zusammenfassen.'}"</p>
                        </div>
                      ) : (
                        <div className="text-[#5f6368] dark:text-[#c4c7c5] italic">Klicken Sie auf eine E-Mail, um eine KI-Zusammenfassung zu erhalten.</div>
                      )}
                   </div>
                </div>

                {/* Smart Replies in Sidebar */}
                {aiReplies.length > 0 && (
                   <div className="space-y-2">
                      <div className="text-[10px] font-bold text-[#5f6368] dark:text-[#c4c7c5] uppercase tracking-wider">Schnelle Antworten</div>
                      <div className="flex flex-wrap gap-2">
                        {aiReplies.map((reply, i) => (
                          <button 
                            key={i}
                            className="text-[11px] bg-[#f8f9fa] dark:bg-[#1e1f20] text-[#1f1f1f] dark:text-[#e3e3e3] px-3 py-1.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#3c4043] transition-colors"
                          >
                            {reply}
                          </button>
                        ))}
                      </div>
                   </div>
                )}

                {/* Copilot Draft Section */}
                <div className="space-y-3">
                   <div className="text-[10px] font-bold text-[#5f6368] dark:text-[#c4c7c5] uppercase tracking-wider">AI E-Mail Schreiber</div>
                   <div className={cn(
                      "rounded-xl border flex flex-col min-h-40 overflow-hidden shadow-sm",
                      isDarkMode ? "bg-[#131314] border-[#3c4043]" : "bg-white border-[#f1f3f4]"
                   )}>
                      <textarea 
                        value={draftPrompt}
                        onChange={(e) => setDraftPrompt(e.target.value)}
                        placeholder="Schreiben Sie Stichpunkte..."
                        className="w-full flex-1 p-3 text-xs resize-none outline-none bg-transparent placeholder:italic text-[#1f1f1f] dark:text-[#e3e3e3]"
                      />
                      <div className="mt-auto p-2 border-t border-[#f1f3f4] dark:border-[#3c4043] flex justify-end gap-2 bg-[#f8f9fa] dark:bg-[#1e1f20]">
                        <button className="bg-white dark:bg-[#3c4043] text-[#5f6368] dark:text-[#c4c7c5] p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors shadow-sm">
                           <Plus size={16} />
                        </button>
                        <button 
                          onClick={handleDraftGeneration}
                          disabled={isDrafting || !draftPrompt}
                          className="bg-[#0b57d0] dark:bg-[#8ab4f8] text-white dark:text-[#062e6f] px-3 py-1 rounded-md text-xs font-bold hover:shadow-md disabled:opacity-50 transition-all flex items-center gap-1"
                        >
                           {isDrafting ? <Loader2 className="animate-spin" size={12} /> : null}
                           Generieren
                        </button>
                      </div>
                   </div>
                   
                   {generatedDraft && (
                     <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn(
                          "p-4 rounded-xl text-[11px] relative group border",
                          isDarkMode ? "bg-[#1e1f20] border-[#3c4043] text-[#e3e3e3]" : "bg-[#f8f9fa] border-[#f1f3f4] text-[#1f1f1f]"
                        )}
                     >
                        <div className="whitespace-pre-wrap leading-relaxed">{generatedDraft}</div>
                        <button 
                          onClick={() => { navigator.clipboard.writeText(generatedDraft); }}
                          className="absolute bottom-2 right-2 p-1.5 bg-white dark:bg-[#3c4043] rounded-lg shadow-sm border border-[#f1f3f4] dark:border-[#3c4043] opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                           <ExternalLink size={12} className="text-[#5f6368] dark:text-[#c4c7c5]" />
                        </button>
                     </motion.div>
                   )}
                </div>

                {/* Account Status / Help */}
                <div className="pt-4 border-t border-[#f1f3f4] dark:border-[#3c4043]">
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                       <HelpCircle size={14} />
                       <span>Gemini verarbeitet Ihre Mails sicher und privat.</span>
                    </div>
                </div>
             </div>
          </div>
        )}
      </motion.aside>

      {/* Compose Modal */}
      <AnimatePresence>
        {isComposeOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 100 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 100 }}
            className="fixed bottom-0 right-12 w-[540px] max-w-[90vw] bg-white dark:bg-[#1e1f20] shadow-2xl rounded-t-xl border border-slate-200 dark:border-[#3c4043] z-50 overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#f2f6fc] dark:bg-[#0b0c0d] border-b dark:border-[#3c4043]">
              <span className="text-sm font-bold text-[#1f1f1f] dark:text-[#e3e3e3]">Neue Nachricht</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setIsComposeOpen(false)} className="p-1 hover:bg-black/5 rounded"><X size={18} /></button>
              </div>
            </div>
            
            <div className="flex flex-col flex-1 p-2 gap-0.5">
              <input 
                type="text" 
                placeholder="Empfänger"
                value={composeData.to}
                onChange={(e) => setComposeData({...composeData, to: e.target.value})}
                className="px-4 py-2 text-sm border-b dark:border-[#3c4043] bg-transparent outline-none focus:placeholder:text-blue-500"
              />
              <input 
                type="text" 
                placeholder="Betreff"
                value={composeData.subject}
                onChange={(e) => setComposeData({...composeData, subject: e.target.value})}
                className="px-4 py-2 text-sm border-b dark:border-[#3c4043] bg-transparent outline-none focus:placeholder:text-blue-500"
              />
              <textarea 
                placeholder="Nachricht"
                value={composeData.body}
                onChange={(e) => setComposeData({...composeData, body: e.target.value})}
                className="flex-1 p-4 text-sm bg-transparent outline-none min-h-[300px] resize-none"
              />
            </div>
            
            <div className="p-4 border-t dark:border-[#3c4043] flex items-center justify-between">
              <button 
                onClick={handleSendEmail}
                className="bg-[#0b57d0] dark:bg-[#8ab4f8] text-white dark:text-[#062e6f] px-6 py-2 rounded-full font-bold flex items-center gap-2 hover:shadow-lg transition-all"
              >
                Senden 
                <SendHorizontal size={16} />
              </button>
              <div className="flex items-center gap-4 text-slate-500">
                <Trash2 size={18} className="cursor-pointer hover:text-red-500" onClick={() => setIsComposeOpen(false)} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auth Guard Overlay */}
      {needsAuth && (
        <div className="fixed bottom-4 left-4 z-50 animate-bounce">
           <button 
             onClick={handleLogin}
             className="bg-white dark:bg-slate-900 border-2 border-blue-500 text-blue-600 dark:text-blue-400 px-4 py-2 rounded-full font-bold shadow-xl flex items-center gap-2"
           >
             <RefreshCcw size={18} />
             Live Gmail verbinden
           </button>
        </div>
      )}
    </div>
  );
}
