import { 
  StickyNote, ChevronLeft, Sparkles, Plus, Trash2, 
  Search, Grid, HelpCircle, Settings as SettingsIcon,
  X, Loader2, CheckCircle2, MoreVertical, Archive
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

interface Note {
  id: string;
  title: string;
  content: string;
  color: string;
  updatedAt: any;
  authorId: string;
}

export default function RNotes() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [search, setSearch] = useState("");
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load notes list
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "notes"),
      where("authorId", "==", user.uid),
      orderBy("updatedAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedNotes = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Note));
      setNotes(fetchedNotes);
      // Auto-select if we were editing
      if (selectedNote) {
        const updated = fetchedNotes.find(n => n.id === selectedNote.id);
        if (updated) setSelectedNote(updated);
      }
    });
    return () => unsubscribe();
  }, [user, selectedNote?.id]);

  const addNote = async () => {
    if (!user) return;
    const newNoteId = Date.now().toString();
    const newNote = {
      title: 'Neue Notiz',
      content: '',
      color: ['bg-yellow-100', 'bg-blue-100', 'bg-green-100', 'bg-purple-100', 'bg-red-100'][Math.floor(Math.random() * 5)],
      authorId: user.uid,
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, "notes", newNoteId), newNote);
    setSelectedNote({ id: newNoteId, ...newNote } as Note);
  };

  const updateNoteSync = (id: string, updates: Partial<Note>) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    // Update local UI state immediately for responsiveness
    if (selectedNote?.id === id) {
      setSelectedNote(prev => prev ? { ...prev, ...updates } : null);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      await setDoc(doc(db, "notes", id), {
        ...updates,
        updatedAt: serverTimestamp()
      }, { merge: true });
    }, 1000);
  };

  const summarizeNote = async () => {
    if (!selectedNote || !selectedNote.content) return;
    
    // Use the existing email summary endpoint or reuse logic
    try {
      const res = await fetch("/api/gemini/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: selectedNote.content })
      });
      const data = await res.json();
      if (data.summary) {
        updateNoteSync(selectedNote.id, { 
          content: selectedNote.content + "\n\n--- Zusammenfassung ---\n" + data.summary 
        });
      }
    } catch (e) {
      console.error("Summary error", e);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteDoc(doc(db, "notes", id));
    if (selectedNote?.id === id) setSelectedNote(null);
  };

  return (
    <div className={cn(
      "h-screen flex flex-col overflow-hidden transition-colors duration-300",
      isDarkMode ? "bg-[#0b0c0d] text-[#e3e3e3]" : "bg-[#f9fbfd] text-[#1f1f1f]"
    )}>
      {/* Notes Header */}
      <header className={cn(
        "h-16 flex items-center justify-between px-4 border-b transition-colors",
        isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-[#e8eaed]"
      )}>
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors">
            <ChevronLeft size={20} className="text-[#5f6368] dark:text-[#c4c7c5]" />
          </Link>
          <div className="bg-amber-400 p-1.5 rounded">
            <StickyNote size={20} className="text-white" />
          </div>
          <span className="text-xl font-normal tracking-tight">RNotes</span>
        </div>

        <div className="flex-1 max-w-xl mx-8">
           <div className={cn(
             "h-10 flex items-center gap-3 px-4 rounded-full border transition-all",
             isDarkMode ? "bg-[#131415] border-[#3c4043]" : "bg-[#f1f3f4] border-transparent focus-within:bg-white focus-within:shadow-md focus-within:border-slate-200"
           )}>
              <Search size={18} className="text-slate-500" />
              <input 
                type="text" 
                placeholder="Notizen durchsuchen"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent border-none outline-none text-sm w-full"
              />
           </div>
        </div>

        <div className="flex items-center gap-3">
           <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full">
              {isDarkMode ? <Sparkles size={20} /> : <SettingsIcon size={20} />}
           </button>
           <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">R</div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
         {/* Sidebar List */}
         <aside className="w-80 border-r dark:border-[#3c4043] flex flex-col">
            <div className="p-4">
               <button 
                 onClick={addNote}
                 className="w-full flex items-center justify-center gap-2 bg-amber-400 text-amber-900 py-3 rounded-2xl font-bold shadow-sm hover:shadow-md transition-all active:scale-95"
               >
                  <Plus size={20} />
                  Neue Notiz
               </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 space-y-1">
               {notes.filter(n => n.title.includes(search) || n.content.includes(search)).map(note => (
                 <div 
                   key={note.id}
                   onClick={() => setSelectedNote(note)}
                   className={cn(
                     "p-4 rounded-2xl cursor-pointer transition-all border border-transparent",
                     selectedNote?.id === note.id 
                       ? "bg-amber-100/50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-900/40 shadow-sm" 
                       : "hover:bg-black/5 dark:hover:bg-white/5"
                   )}
                 >
                    <h3 className="font-bold text-sm mb-1 truncate">{note.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{note.content || 'Kein Inhalt'}</p>
                    <div className="mt-3 flex items-center justify-between">
                       <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{note.updatedAt ? "Zuletzt bearbeitet" : ""}</span>
                       <Trash2 
                         size={14} 
                         className="text-slate-400 hover:text-red-500 transition-opacity" 
                         onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }}
                       />
                       <div className={cn("w-2 h-2 rounded-full", note.color)}></div>
                    </div>
                 </div>
               ))}
            </div>
         </aside>

         {/* Editor Area */}
         <div className="flex-1 flex flex-col bg-white dark:bg-[#0b0c0d]">
            {selectedNote ? (
              <>
                <div className="h-14 border-b dark:border-[#3c4043] flex items-center justify-between px-6">
                   <div className="flex items-center gap-4">
                      <Archive size={18} className="text-slate-400 hover:text-slate-600 cursor-pointer" />
                      <Trash2 
                        size={18} 
                        className="text-slate-400 hover:text-red-500 cursor-pointer" 
                        onClick={() => handleDelete(selectedNote.id)}
                      />
                   </div>
                   <div className="flex bg-[#f1f3f4] dark:bg-[#1e1f20] rounded-full p-1 border dark:border-[#3c4043]">
                         {['bg-yellow-100', 'bg-blue-100', 'bg-green-100', 'bg-red-100', 'bg-purple-100'].map(c => (
                           <button 
                             key={c}
                             onClick={() => updateNoteSync(selectedNote.id, { color: c })}
                             className={cn("w-5 h-5 rounded-full m-1 transition-transform hover:scale-125", c, selectedNote.color === c && "ring-2 ring-slate-400 ring-offset-2 dark:ring-offset-[#0b0c0d]")}
                           />
                         ))}
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-12 flex flex-col items-center">
                   <div className="w-full max-w-2xl space-y-6">
                      <input 
                        type="text"
                        value={selectedNote.title}
                        onChange={(e) => updateNoteSync(selectedNote.id, { title: e.target.value })}
                        className="w-full text-4xl font-normal bg-transparent border-none outline-none placeholder:text-slate-200 dark:placeholder:text-slate-800"
                        placeholder="Titel"
                      />
                      <textarea 
                        value={selectedNote.content}
                        onChange={(e) => updateNoteSync(selectedNote.id, { content: e.target.value })}
                        className="w-full h-[600px] text-lg bg-transparent border-none outline-none resize-none leading-relaxed placeholder:italic placeholder:text-slate-200"
                        placeholder="Schreiben Sie hier Ihre Gedanken nieder..."
                      />
                   </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-300 dark:text-slate-800">
                 <StickyNote size={80} className="mb-4 opacity-20" />
                 <p className="text-xl font-light">Wählen Sie eine Notiz aus oder erstellen Sie eine neue.</p>
              </div>
            )}
         </div>

         {/* AI Assistant Sidebar */}
         <aside className="w-16 border-l dark:border-[#3c4043] flex flex-col items-center py-6 gap-6">
            <div 
              onClick={summarizeNote}
              className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-lg cursor-pointer hover:rotate-12 transition-transform"
            >
               <Sparkles size={20} />
            </div>
            <div className="w-px h-12 bg-slate-100 dark:bg-[#3c4043]"></div>
            <button className="p-3 hover:bg-black/5 dark:hover:bg-white/10 rounded-2xl transition-colors">
               <Plus size={20} className="text-slate-400" />
            </button>
            <button className="p-3 hover:bg-black/5 dark:hover:bg-white/10 rounded-2xl transition-colors">
               <Grid size={20} className="text-slate-400" />
            </button>
         </aside>
      </main>
    </div>
  );
}
