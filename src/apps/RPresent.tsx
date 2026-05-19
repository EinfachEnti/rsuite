import { 
  Presentation, Share, ChevronLeft, Sparkles, 
  Play, Plus, Image as ImageIcon, Layout,
  Layers, MousePointer2, Type, Box, X, Loader2,
  Download, History, Trash2, Monitor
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

interface Slide {
  id: string;
  title: string;
  subtitle: string;
  image: string | null;
}

interface PresentationData {
  id: string;
  title: string;
  slides: Slide[];
  authorId: string;
  updatedAt: any;
}

export default function RPresent() {
  const { user } = useAuth();
  const [presentations, setPresentations] = useState<PresentationData[]>([]);
  const [activePres, setActivePres] = useState<PresentationData | null>(null);
  const [slides, setSlides] = useState<Slide[]>([
    { id: '1', title: "Zukunft der KI", subtitle: "Präsentiert von RSuite", image: null }
  ]);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAISidebarOpen, setIsAISidebarOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [docTitle, setDocTitle] = useState("Unbenannte Präsentation");
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "presentations"),
      where("authorId", "==", user.uid),
      orderBy("updatedAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as PresentationData));
      setPresentations(docs);
    });
    return () => unsubscribe();
  }, [user]);

  const createNewPres = async () => {
    if (!user) return;
    const newId = Date.now().toString();
    const newPres = {
      title: "Unbenannte Präsentation",
      slides: [{ id: '1', title: "Titelfolie", subtitle: "Bitte Text hinzufügen", image: null }],
      authorId: user.uid,
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, "presentations", newId), newPres);
    setActivePres({ id: newId, ...newPres } as PresentationData);
    setSlides(newPres.slides);
    setDocTitle(newPres.title);
    setActiveSlideIdx(0);
  };

  const syncChanges = (updatedSlides: Slide[]) => {
    setSlides(updatedSlides);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      if (!activePres?.id) return;
      await setDoc(doc(db, "presentations", activePres.id), {
        slides: updatedSlides,
        updatedAt: serverTimestamp()
      }, { merge: true });
    }, 1000);
  };

  const handleTitleChange = async (newTitle: string) => {
    setDocTitle(newTitle);
    if (!activePres?.id) return;
    await setDoc(doc(db, "presentations", activePres.id), {
      title: newTitle,
      updatedAt: serverTimestamp()
    }, { merge: true });
  };

  const activeSlide = slides[activeSlideIdx];

  const handleGenerateImage = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    try {
      const res = await fetch('/api/gemini/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      const updatedSlides = [...slides];
      updatedSlides[activeSlideIdx] = { ...activeSlide, image: data.imageUrl };
      setSlides(updatedSlides);
    } catch (e) {
      console.error("Image gen error", e);
    } finally {
      setIsGenerating(false);
    }
  };

  const addSlide = () => {
    setSlides([...slides, { id: slides.length + 1, title: "Neue Folie", subtitle: "Bitte Text hinzufügen", image: null }]);
    setActiveSlideIdx(slides.length);
  };

  return (
    <div className={cn(
      "h-screen flex flex-col overflow-hidden transition-colors duration-300",
      isDarkMode ? "bg-[#0b0c0d] text-[#e3e3e3]" : "bg-[#f9fbfd] text-[#1f1f1f]"
    )}>
      {/* Slides Header */}
      <header className={cn(
        "h-16 flex items-center justify-between px-4 border-b transition-colors",
        isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-[#e8eaed]"
      )}>
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors">
            <ChevronLeft size={20} className="text-[#5f6368] dark:text-[#c4c7c5]" />
          </Link>
          <div className="bg-amber-500 p-1.5 rounded">
            <Presentation size={20} className="text-white" />
          </div>
          <div className="flex flex-col">
             <div className="flex items-center gap-2">
                <input 
                  value={activePres ? docTitle : "Keine Präsentation gewählt"}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  disabled={!activePres}
                  className="text-lg font-normal text-[#1f1f1f] dark:text-[#e3e3e3] border-b border-transparent hover:border-[#5f6368] cursor-pointer bg-transparent outline-none focus:border-amber-500"
                />
                <Sparkles size={14} className="text-amber-500" />
             </div>
             <div className="flex items-center gap-3 text-xs text-[#5f6368] dark:text-[#c4c7c5]">
                <span className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Datei</span>
                <span onClick={addSlide} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Folie</span>
                <span onClick={() => alert("Anordnen-Funktion kommt bald")} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Anordnen</span>
                <span onClick={() => setIsDarkMode(!isDarkMode)} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Thema</span>
             </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
           <button 
             onClick={() => setIsPlaying(true)}
             className="flex items-center gap-2 px-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-sm font-medium transition-colors"
           >
              <Play size={18} fill="currentColor" />
              Präsentieren
           </button>
           <button className="flex items-center gap-2 bg-[#c2e7ff] text-[#001d35] dark:bg-[#004a77] dark:text-[#c2e7ff] px-6 py-2 rounded-full font-bold text-sm shadow-sm hover:shadow-md transition-shadow">
              <Share size={18} />
              Teilen
           </button>
           <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">R</div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="h-12 bg-[#edf2fa] dark:bg-[#131415] flex items-center px-4 gap-1 border-b dark:border-[#3c4043] shadow-sm">
         <button onClick={addSlide} className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded" title="Neue Folie">
            <Plus size={18} />
         </button>
         <div className="w-px h-6 bg-[#dadce0] dark:bg-[#3c4043] mx-2"></div>
         <button className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded">
            <MousePointer2 size={18} />
         </button>
         <button className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded">
            <Type size={18} />
         </button>
         <button className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded">
            <ImageIcon size={18} />
         </button>
         <button className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded">
            <Box size={18} />
         </button>
         <div className="flex-1"></div>
         <div 
           onClick={() => setIsAISidebarOpen(!isAISidebarOpen)}
           className="flex items-center gap-2 bg-gradient-to-r from-amber-50 to-amber-100 dark:from-amber-900/10 dark:to-amber-900/20 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-900/40 shadow-sm transition-all hover:shadow-md cursor-pointer group"
         >
            <Sparkles size={14} className="text-amber-600 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest tracking-wider">Bilder-KI</span>
         </div>
      </div>

      <main className="flex-1 flex overflow-hidden">
        {/* Play Overlay */}
        <AnimatePresence>
          {isPlaying && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black flex flex-col"
            >
               <button 
                 onClick={() => setIsPlaying(false)}
                 className="absolute top-8 right-8 text-white/50 hover:text-white transition-colors p-2 z-[110]"
               >
                 <X size={32} />
               </button>

               <div className="flex-1 flex items-center justify-center p-8 md:p-20">
                  <motion.div 
                    key={activeSlideIdx}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full aspect-video bg-white rounded-lg shadow-2xl relative overflow-hidden flex flex-col justify-center text-center p-12 md:p-24"
                  >
                     {activeSlide.image && (
                       <img src={activeSlide.image} className="absolute inset-0 w-full h-full object-cover" referrerPolicy="no-referrer" />
                     )}
                     <div className={cn(
                       "relative z-10 flex flex-col items-center justify-center",
                       activeSlide.image ? "bg-black/40 backdrop-blur-[2px] p-8 rounded-2xl text-white" : "text-slate-900"
                     )}>
                        <h1 className="text-4xl md:text-8xl font-black mb-8">{activeSlide.title}</h1>
                        <p className="text-xl md:text-3xl text-inherit opacity-80 max-w-4xl mx-auto leading-relaxed">{activeSlide.subtitle}</p>
                     </div>
                  </motion.div>
               </div>

               <div className="h-24 flex items-center justify-center gap-12 text-white pb-8 z-[110]">
                  <button 
                    disabled={activeSlideIdx === 0}
                    onClick={() => setActiveSlideIdx(prev => Math.max(0, prev - 1))}
                    className="p-4 hover:bg-white/10 rounded-full disabled:opacity-20"
                  >
                    <ChevronLeft size={32} />
                  </button>
                  <span className="text-xl font-bold font-mono">
                    {activeSlideIdx + 1} / {slides.length}
                  </span>
                  <button 
                    disabled={activeSlideIdx === slides.length - 1}
                    onClick={() => setActiveSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
                    className="p-4 hover:bg-white/10 rounded-full disabled:opacity-20 flex items-center justify-center"
                  >
                    <ChevronLeft size={32} className="rotate-180" />
                  </button>
               </div>
            </motion.div>
          )}
        </AnimatePresence>

         {/* Slide Thumbnails */}
         <aside className="w-48 bg-white dark:bg-[#1e1f20] border-r dark:border-[#3c4043] p-4 flex flex-col gap-4 overflow-y-auto">
            {slides.map((slide, idx) => (
               <div 
                 key={slide.id}
                 onClick={() => setActiveSlideIdx(idx)}
                 className={cn(
                   "aspect-video w-full rounded border-2 transition-all cursor-pointer overflow-hidden p-0.5",
                   activeSlideIdx === idx ? "border-amber-500 ring-2 ring-amber-100 dark:ring-amber-900/20" : "border-[#dadce0] dark:border-[#3c4043] hover:border-[#bdc1c6]"
                 )}
               >
                  <div className="w-full h-full bg-[#f8f9fa] dark:bg-[#0b0c0d] flex flex-col items-center justify-center p-1 relative">
                     {slide.image && <img src={slide.image} className="absolute inset-0 w-full h-full object-cover opacity-30" />}
                     <span className="text-[6px] text-gray-400 font-bold z-10">{slide.title}</span>
                  </div>
               </div>
            ))}
            <button 
              onClick={addSlide}
              className="mt-2 w-full py-4 border-2 border-dashed border-[#dadce0] dark:border-[#3c4043] rounded flex items-center justify-center text-[#5f6368] dark:text-[#c4c7c5] hover:bg-black/5 transition-colors"
            >
               <Plus size={20} />
            </button>
         </aside>

         {/* Active Slide Canvas */}
         <div className="flex-1 overflow-auto p-12 bg-[#f1f3f4] dark:bg-[#131415] flex items-center justify-center">
            {activePres ? (
              <motion.div 
                key={activeSlideIdx}
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="aspect-video w-full max-w-[960px] bg-white dark:bg-[#1e1f20] shadow-2xl flex relative overflow-hidden border dark:border-[#3c4043]"
              >
                 {activeSlide.image && (
                   <img src={activeSlide.image} className="absolute inset-0 w-full h-full object-cover" referrerPolicy="no-referrer" />
                 )}
                 <div className={cn(
                   "absolute inset-0 p-24 flex flex-col items-center justify-center text-center",
                   activeSlide.image ? "bg-black/40 backdrop-blur-[2px]" : ""
                 )}>
                    <input
                      className={cn(
                        "text-4xl md:text-6xl font-bold mb-4 bg-transparent border-none outline-none text-center w-full",
                        activeSlide.image ? "text-white" : "text-[#1f1f1f] dark:text-[#e3e3e3]"
                      )}
                      value={activeSlide.title}
                      onChange={(e) => {
                        const newSlides = [...slides];
                        newSlides[activeSlideIdx].title = e.target.value;
                        syncChanges(newSlides);
                      }}
                    />
                    <textarea
                      className={cn(
                        "text-xl italic bg-transparent border-none outline-none text-center w-full resize-none h-24",
                        activeSlide.image ? "text-white/80" : "text-[#5f6368] dark:text-[#c4c7c5]"
                      )}
                      value={activeSlide.subtitle}
                      onChange={(e) => {
                        const newSlides = [...slides];
                        newSlides[activeSlideIdx].subtitle = e.target.value;
                        syncChanges(newSlides);
                      }}
                    />
                 </div>
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center min-w-[800px] h-[500px] text-slate-300 dark:text-slate-800">
                  <Presentation size={80} className="mb-4 opacity-20" />
                  <p className="text-xl font-light">Wählen Sie eine Präsentation aus oder erstellen Sie eine neue.</p>
                  <button 
                    onClick={createNewPres}
                    className="mt-6 bg-amber-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
                  >
                     Präsentation erstellen
                  </button>
              </div>
            )}
         </div>

         {/* AI Sidebar */}
         <AnimatePresence>
          {isAISidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="flex-shrink-0 border-l dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] flex flex-col"
            >
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                <div className="space-y-4">
                   <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Präsentationen</h3>
                   <button 
                     onClick={createNewPres}
                     className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-amber-500 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all"
                   >
                     <Plus size={16} />
                     Neu erstellen
                   </button>
                   <div className="space-y-1">
                     {presentations.map(p => (
                       <div 
                         key={p.id}
                         onClick={() => { setActivePres(p); setSlides(p.slides); setDocTitle(p.title); setActiveSlideIdx(0); }}
                         className={cn(
                           "flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors group",
                           activePres?.id === p.id ? "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400" : "hover:bg-black/5 dark:hover:bg-white/5"
                         )}
                       >
                          <div className="flex items-center gap-2 truncate">
                             <Monitor size={14} />
                             <span className="text-sm truncate">{p.title}</span>
                          </div>
                          <Trash2 
                            size={14} 
                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity" 
                            onClick={(e) => { e.stopPropagation(); deleteDoc(doc(db, "presentations", p.id)); if (activePres?.id === p.id) setActivePres(null); }}
                          />
                       </div>
                     ))}
                   </div>
                </div>

                <div className="pt-6 border-t dark:border-[#3c4043]">
                   <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Bilder generieren</label>
                    <textarea 
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="z.B. 'Ein futuristisches Büro im Weltraum, Cyberpunk-Stil'..."
                      className="w-full h-32 p-3 rounded-xl bg-[#f8f9fa] dark:bg-[#131314] border border-[#dadce0] dark:border-[#3c4043] text-sm resize-none focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                    <button 
                      onClick={handleGenerateImage}
                      disabled={isGenerating || !prompt}
                      className="w-full mt-4 bg-amber-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-amber-600 disabled:opacity-50 transition-all"
                    >
                      {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                      Bild generieren
                    </button>
                  </div>

                  <div className="pt-6 border-t dark:border-[#3c4043]">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Design-Vorlagen</h3>
                    <div className="grid grid-cols-2 gap-3">
                       {['Minimalist', 'Corporate', 'Creative', 'Bold'].map(t => (
                         <div key={t} className="aspect-video rounded-lg border dark:border-[#3c4043] bg-slate-50 dark:bg-[#0b0c0d] flex items-center justify-center hover:border-amber-500 cursor-pointer transition-colors">
                            <span className="text-[10px] font-medium">{t}</span>
                         </div>
                       ))}
                    </div>
                  </div>
               </div>
            </motion.aside>
          )}
         </AnimatePresence>
      </main>
    </div>
  );
}

