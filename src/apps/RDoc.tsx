import { 
  FileText, Share, MessageSquare, Video, History, 
  ChevronLeft, Users, Sparkles, Bold, Italic, Underline, 
  AlignLeft, AlignCenter, AlignRight, List, Type, 
  Download, FileDown, MoreVertical, X, Loader2, 
  ChevronRight, CheckCircle2, Languages, Settings as SettingsIcon,
  Search, Grid, HelpCircle, Plus, Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '../lib/AuthContext';
import { db, collection, doc, setDoc, query, where, onSnapshot, serverTimestamp, deleteDoc, orderBy } from '../lib/firebase';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface DocumentData {
  id: string;
  title: string;
  content: string;
  authorId: string;
  updatedAt: any;
}

export default function RDoc() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [activeDoc, setActiveDoc] = useState<DocumentData | null>(null);
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("Unbenanntes Dokument");
  const [isAISidebarOpen, setIsAISidebarOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"SAVED" | "SAVING" | "ERROR">("SAVED");

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load documents list
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "documents"),
      where("authorId", "==", user.uid),
      orderBy("updatedAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as DocumentData));
      setDocuments(docs);
    });
    return () => unsubscribe();
  }, [user]);

  // Load active document content
  useEffect(() => {
    if (!activeDoc?.id) return;
    const unsubscribe = onSnapshot(doc(db, "documents", activeDoc.id), (snapshot) => {
      const data = snapshot.data() as DocumentData;
      if (data && data.authorId !== user?.uid) return; // Basic security
      if (data) {
        // Only update if external change (rudimentary conflict resolution)
        if (data.content !== content) {
          // In a real multi-user app we'd use Operational Transforms or CRDTs
          // For this app, we'll just check if it's different and we are not currently typing
        }
      }
    });
    return () => unsubscribe();
  }, [activeDoc?.id, user?.uid]);

  const createNewDoc = async () => {
    if (!user) return;
    const newDocId = Date.now().toString();
    const newDoc: DocumentData = {
      id: newDocId,
      title: "Unbenanntes Dokument",
      content: "",
      authorId: user.uid,
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, "documents", newDocId), newDoc);
    setActiveDoc(newDoc);
    setContent("");
    setTitle("Unbenanntes Dokument");
  };

  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    setSaveStatus("SAVING");

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      if (!activeDoc?.id) return;
      try {
        await setDoc(doc(db, "documents", activeDoc.id), {
          content: newContent,
          updatedAt: serverTimestamp()
        }, { merge: true });
        setSaveStatus("SAVED");
      } catch (e) {
        setSaveStatus("ERROR");
      }
    }, 1000);
  };

  const handleTitleChange = async (newTitle: string) => {
    setTitle(newTitle);
    if (!activeDoc?.id) return;
    await setDoc(doc(db, "documents", activeDoc.id), {
      title: newTitle,
      updatedAt: serverTimestamp()
    }, { merge: true });
  };

  const handleAIDraft = async () => {
    if (!content) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/gemini/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: "Verbesse diesen Text und mache ihn professioneller.", 
          context: content 
        })
      });
      const data = await res.json();
      setAiSuggestion(data.draft);
    } catch (e) {
      console.error("AI draft error", e);
    } finally {
      setAiLoading(false);
    }
  };

  const downloadFile = (format: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wrapSelection = (prefix: string, suffix: string = prefix) => {
    const textarea = document.querySelector('textarea');
    if (!textarea) return;
    const startSize = textarea.selectionStart;
    const endSize = textarea.selectionEnd;
    const selectedText = content.substring(startSize, endSize);
    const newContent = content.substring(0, startSize) + prefix + selectedText + suffix + content.substring(endSize);
    handleContentChange(newContent);
  };

  const handleTranslate = async () => {
    if (!content) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/roify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: `Übersetze diesen Text professionell ins Englische:\n\n${content}`,
          history: [] 
        })
      });
      const data = await res.json();
      setAiSuggestion(data.text);
    } catch (e) {
      console.error("Translate error", e);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className={cn(
      "h-screen flex flex-col overflow-hidden transition-colors duration-300",
      isDarkMode ? "bg-[#0b0c0d] text-[#e3e3e3]" : "bg-[#f9fbfd] text-[#1f1f1f]"
    )}>
      {/* Doc Header */}
      <header className={cn(
        "h-16 flex items-center justify-between px-4 border-b transition-colors",
        isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-[#e8eaed]"
      )}>
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors">
            <ChevronLeft size={20} className="text-[#5f6368] dark:text-[#c4c7c5]" />
          </Link>
          <div className="bg-blue-600 p-1.5 rounded">
            <FileText size={20} className="text-white" />
          </div>
          <div className="flex flex-col">
             <div className="flex items-center gap-2">
                <input 
                  value={activeDoc ? title : "Kein Dokument gewählt"}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  disabled={!activeDoc}
                  className="text-lg font-normal border-b border-transparent hover:border-[#5f6368] cursor-pointer bg-transparent outline-none focus:border-blue-600"
                />
                {saveStatus === "SAVING" && <Loader2 size={12} className="animate-spin text-slate-400" />}
                {saveStatus === "SAVED" && <CheckCircle2 size={12} className="text-green-500" />}
             </div>
             <div className="flex items-center gap-3 text-xs text-[#5f6368] dark:text-[#c4c7c5]">
                <span onClick={createNewDoc} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Datei</span>
                <span onClick={() => alert("Bearbeiten-Modus aktiv")} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Bearbeiten</span>
                <span onClick={() => alert("Format-Menü wird bald verfügbar sein")} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Format</span>
                <span onClick={() => setIsDarkMode(!isDarkMode)} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Thema</span>
             </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
           <History size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer" />
           <MessageSquare size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer" />
           <Video size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer" />
           <div className="flex items-center bg-[#c2e7ff] dark:bg-[#004a77] rounded-full overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <button className="flex items-center gap-2 text-[#001d35] dark:text-[#c2e7ff] px-4 py-2 font-bold text-sm">
                <Share size={18} />
                Teilen
              </button>
              <div className="w-px h-6 bg-[#001d35]/10 dark:bg-[#c2e7ff]/10"></div>
              <button 
                onClick={() => downloadFile('docx')}
                className="p-2 text-[#001d35] dark:text-[#c2e7ff] hover:bg-black/5" title="Als DOCX herunterladen">
                <Download size={18} />
              </button>
           </div>
           <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">R</div>
        </div>
      </header>

      {/* Toolbar */}
      <div className={cn(
        "h-12 flex items-center px-4 gap-1 border-b shadow-sm overflow-x-auto",
        isDarkMode ? "bg-[#131415] border-[#3c4043]" : "bg-[#edf2fa] border-[#e8eaed]"
      )}>
         <button onClick={() => wrapSelection("**")} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer"><Bold size={16} /></button>
         <button onClick={() => wrapSelection("_")} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer"><Italic size={16} /></button>
         <button onClick={() => wrapSelection("<u>", "</u>")} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer"><Underline size={16} /></button>
         <div className="w-px h-6 bg-[#dadce0] dark:bg-[#3c4043] mx-2"></div>
         <button onClick={() => alert("Linksbündig")} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer"><AlignLeft size={16} /></button>
         <button onClick={() => alert("Zentriert")} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer"><AlignCenter size={16} /></button>
         <button onClick={() => alert("Rechtsbündig")} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer"><AlignRight size={16} /></button>
         <div className="w-px h-6 bg-[#dadce0] dark:bg-[#3c4043] mx-2"></div>
         <button className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer flex items-center gap-1">
            <Type size={16} />
            <span className="text-xs font-medium">Text</span>
         </button>
         <div className="flex-1"></div>
         <div 
           onClick={() => setIsAISidebarOpen(true)}
           className="flex items-center gap-2 bg-white dark:bg-[#1e1f20] px-3 py-1 rounded-full border dark:border-[#3c4043] shadow-inner cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors"
         >
            <Sparkles size={14} className="text-blue-600" />
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Co-Editor</span>
         </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Editing Area */}
        <main className="flex-1 overflow-y-auto p-8 flex flex-col items-center">
           <motion.div 
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             className={cn(
               "w-full max-w-[816px] min-h-[1056px] shadow-xl p-24 border transition-all",
               isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-[#e8eaed]"
             )}
           >
               {activeDoc ? (
                 <textarea 
                   autoFocus
                   value={content}
                   onChange={(e) => handleContentChange(e.target.value)}
                   placeholder="Fangen Sie an zu schreiben oder lassen Sie Gemini helfen..."
                   className="w-full h-full bg-transparent border-none outline-none resize-none text-[16px] leading-relaxed placeholder:text-[#dadce0] dark:placeholder:text-[#3c4043]"
                 />
               ) : (
                 <div className="flex flex-col items-center justify-center h-full text-slate-300 dark:text-slate-700">
                    <FileText size={80} className="mb-4 opacity-20" />
                    <p className="text-xl font-light">Wählen Sie ein Dokument aus oder erstellen Sie ein neues.</p>
                    <button 
                      onClick={createNewDoc}
                      className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-full font-bold shadow-lg hover:shadow-xl transition-shadow"
                    >
                       Jetzt starten
                    </button>
                 </div>
               )}
           </motion.div>
        </main>

        {/* AI Sidebar */}
        <AnimatePresence>
          {isAISidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="flex-shrink-0 border-l dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] flex flex-col relative"
            >
              <button 
                onClick={() => setIsAISidebarOpen(false)}
                className="absolute -left-3 top-20 w-6 h-12 bg-white dark:bg-[#1e1f20] border border-[#f1f3f4] dark:border-[#3c4043] rounded-lg flex items-center justify-center z-30 shadow-sm"
              >
                <ChevronRight size={14} className="text-[#5f6368] dark:text-[#c4c7c5]" />
              </button>

              <div className="p-4 border-b dark:border-[#3c4043] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-pink-500 flex items-center justify-center shadow-lg">
                    <Sparkles size={18} className="text-white" />
                  </div>
                  <span className="font-bold text-sm">Roify for Doc</span>
                </div>
                <X size={18} className="cursor-pointer text-slate-400 hover:text-slate-600" onClick={() => setIsAISidebarOpen(false)} />
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dokumente</h3>
                  <button 
                    onClick={createNewDoc}
                    className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all"
                  >
                    <Plus size={16} />
                    Neu erstellen
                  </button>
                  <div className="space-y-1">
                    {documents.map(d => (
                      <div 
                        key={d.id}
                        onClick={() => { setActiveDoc(d); setContent(d.content); setTitle(d.title); }}
                        className={cn(
                          "flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors group",
                          activeDoc?.id === d.id ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400" : "hover:bg-black/5 dark:hover:bg-white/5"
                        )}
                      >
                         <div className="flex items-center gap-2 truncate">
                            <FileText size={14} />
                            <span className="text-sm truncate">{d.title}</span>
                         </div>
                         <Trash2 
                           size={14} 
                           className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity" 
                           onClick={(e) => { e.stopPropagation(); deleteDoc(doc(db, "documents", d.id)); if (activeDoc?.id === d.id) setActiveDoc(null); }}
                         />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t dark:border-[#3c4043]">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Schnelle Hilfe</h3>
                  <button 
                    onClick={handleAIDraft}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-blue-100 dark:border-blue-900/30 bg-blue-50/50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400 text-sm font-medium hover:bg-blue-100 transition-colors"
                  >
                    <Sparkles size={16} />
                    Text verbessern
                  </button>
                  <button 
                    onClick={handleTranslate}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 transition-colors"
                  >
                    <Languages size={16} />
                    Auf Englisch übersetzen
                  </button>
                </div>

                {aiLoading && (
                  <div className="flex flex-col items-center justify-center py-8 gap-3">
                     <Loader2 className="animate-spin text-blue-500" size={24} />
                     <p className="text-xs text-slate-400 italic">Gemini überlegt...</p>
                  </div>
                )}

                {aiSuggestion && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                     <div className="text-[10px] font-bold text-purple-600 uppercase tracking-widest">Vorschlag</div>
                     <div className="p-4 rounded-xl bg-[#f8f9fa] dark:bg-[#131314] border dark:border-[#3c4043] text-xs leading-relaxed">
                        {aiSuggestion}
                        <div className="mt-4 flex gap-2">
                           <button 
                             onClick={() => { setContent(aiSuggestion); setAiSuggestion(null); }}
                             className="bg-blue-600 text-white px-3 py-1 rounded-md font-bold"
                           >
                             Übernehmen
                           </button>
                           <button 
                             onClick={() => setAiSuggestion(null)}
                             className="bg-slate-200 dark:bg-slate-700 px-3 py-1 rounded-md font-bold"
                           >
                             Ablehnen
                           </button>
                        </div>
                     </div>
                  </motion.div>
                )}
              </div>

              <div className="p-4 border-t dark:border-[#3c4043] bg-slate-50 dark:bg-[#0b0c0d]">
                 <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <CheckCircle2 size={12} className="text-green-500" />
                    <span>Gemini Pro 1.5 Cloud verbunden</span>
                 </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Settings Modal Mock */}
      <div className="fixed bottom-8 left-8">
         <button 
           onClick={() => setIsDarkMode(!isDarkMode)}
           className="w-12 h-12 rounded-full bg-white dark:bg-[#1e1f20] shadow-lg flex items-center justify-center border dark:border-[#3c4043] hover:scale-110 transition-transform"
         >
            <SettingsIcon size={20} className="text-slate-500" />
         </button>
      </div>
    </div>
  );
}

