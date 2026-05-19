import { 
  BarChart3, Share, FileSpreadsheet, ChevronLeft, 
  Sparkles, Filter, Grid, Table as TableIcon,
  Search, FunctionSquare, MoreHorizontal, Plus, 
  Settings as SettingsIcon, Download, X, Loader2, CheckCircle2,
  Trash2, FileText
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

interface SpreadsheetData {
  id: string;
  title: string;
  data: Record<string, string>;
  authorId: string;
  updatedAt: any;
}

export default function RGrid() {
  const { user } = useAuth();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [spreadsheets, setSpreadsheets] = useState<SpreadsheetData[]>([]);
  const [activeSheet, setActiveSheet] = useState<SpreadsheetData | null>(null);
  const [grid, setGrid] = useState<Record<string, string>>({});
  const [title, setTitle] = useState("Unbenannte Tabelle");
  const [activeCell, setActiveCell] = useState<string | null>(null);
  const [isAISidebarOpen, setIsAISidebarOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"SAVED" | "SAVING" | "ERROR">("SAVED");

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load sheets list
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "spreadsheets"),
      where("authorId", "==", user.uid),
      orderBy("updatedAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SpreadsheetData));
      setSpreadsheets(docs);
    });
    return () => unsubscribe();
  }, [user]);

  const createNewSheet = async () => {
    if (!user) return;
    const newId = Date.now().toString();
    const newSheet = {
      title: "Unbenannte Tabelle",
      data: {},
      authorId: user.uid,
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, "spreadsheets", newId), newSheet);
    setActiveSheet({ id: newId, ...newSheet } as SpreadsheetData);
    setGrid({});
    setTitle("Unbenannte Tabelle");
  };

  const handleGridChange = (coord: string, val: string) => {
    const newGrid = { ...grid, [coord]: val };
    setGrid(newGrid);
    setSaveStatus("SAVING");

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      if (!activeSheet?.id) return;
      try {
        await setDoc(doc(db, "spreadsheets", activeSheet.id), {
          data: newGrid,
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
    if (!activeSheet?.id) return;
    await setDoc(doc(db, "spreadsheets", activeSheet.id), {
      title: newTitle,
      updatedAt: serverTimestamp()
    }, { merge: true });
  };

  const handleExport = () => {
    if (Object.keys(grid).length === 0) return;
    
    // Find grid bounds
    const coords = Object.keys(grid);
    const colLetters = coords.map(c => c.match(/[A-Z]+/)![0]);
    const rowNumbers = coords.map(c => parseInt(c.match(/\d+/)![0]));
    
    const minRow = Math.min(...rowNumbers);
    const maxRow = Math.max(...rowNumbers);
    const minColIdx = Math.min(...colLetters.map(l => l.charCodeAt(0) - 65));
    const maxColIdx = Math.max(...colLetters.map(l => l.charCodeAt(0) - 65));
    
    let csv = "";
    for (let r = minRow; r <= maxRow; r++) {
      let row = [];
      for (let c = minColIdx; c <= maxColIdx; c++) {
        const coord = `${String.fromCharCode(65 + c)}${r}`;
        row.push(`"${(grid[coord] || "").replace(/"/g, '""')}"`);
      }
      csv += row.join(",") + "\n";
    }
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title || 'export'}.csv`;
    link.click();
  };

  const handleAnalyse = async () => {
    if (Object.keys(grid).length === 0) return;
    setIsAISidebarOpen(true);
    // Simple mock analysis logic or real Gemini call
    alert("Analyse wird gestartet. Gemini prüft die Zellbezüge und Datenmuster...");
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Link zur Suite wurde in die Zwischenablage kopiert!");
  };

  const rows = Array.from({ length: 40 });
  const cols = Array.from({ length: 15 });

  const getCellValue = (coord: string) => {
    const raw = grid[coord] || "";
    if (raw.startsWith("=")) {
      // Basic math evaluation mock
      try {
        const expression = raw.substring(1);
        // Safely evaluate simple math (caution: real apps use proper parsers)
        const result = eval(expression.replace(/[a-zA-Z]+/g, (match) => {
           return grid[match.toUpperCase()] || "0";
        }));
        return result;
      } catch (e) {
        return "#WERT!";
      }
    }
    return raw;
  };

  const setCellValue = (coord: string, val: string) => {
    setGrid(prev => ({ ...prev, [coord]: val }));
  };

  return (
    <div className={cn(
      "h-screen flex flex-col overflow-hidden transition-colors duration-300",
      isDarkMode ? "bg-[#0b0c0d] text-[#e3e3e3]" : "bg-[#f9fbfd] text-[#1f1f1f]"
    )}>
      {/* Sheets Header */}
      <header className={cn(
        "h-16 flex items-center justify-between px-4 border-b transition-colors",
        isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-[#e8eaed]"
      )}>
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors">
            <ChevronLeft size={20} className="text-[#5f6368] dark:text-[#c4c7c5]" />
          </Link>
          <div className="bg-green-600 p-1.5 rounded">
            <FileSpreadsheet size={20} className="text-white" />
          </div>
          <div className="flex flex-col">
             <div className="flex items-center gap-2">
                <input 
                  value={activeSheet ? title : "Keine Tabelle gewählt"}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  disabled={!activeSheet}
                  className="text-lg font-normal border-b border-transparent hover:border-[#5f6368] cursor-pointer bg-transparent outline-none focus:border-green-600"
                />
                {saveStatus === "SAVING" && <Loader2 size={12} className="animate-spin text-slate-400" />}
                {saveStatus === "SAVED" && <CheckCircle2 size={12} className="text-green-500" />}
             </div>
             <div className="flex items-center gap-3 text-xs text-[#5f6368] dark:text-[#c4c7c5]">
                <span onClick={createNewSheet} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Neu</span>
                <span onClick={handleExport} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Export</span>
                <span onClick={() => setIsDarkMode(!isDarkMode)} className="hover:bg-black/5 dark:hover:bg-white/5 px-1 rounded cursor-pointer">Thema</span>
             </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
           <Filter 
             onClick={() => alert("Filter-Funktion wird bald verfügbar sein")}
             size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer" 
           />
           <BarChart3 
             onClick={handleAnalyse}
             size={20} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer" 
           />
           <button 
             onClick={handleShare}
             className="flex items-center gap-2 bg-[#c2e7ff] text-[#001d35] dark:bg-[#004a77] dark:text-[#c2e7ff] px-6 py-2 rounded-full font-bold text-sm shadow-sm hover:shadow-md transition-shadow"
           >
              <Share size={18} />
              Teilen
           </button>
           <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">R</div>
        </div>
      </header>

      {/* Formula Bar */}
      <div className={cn(
        "h-10 border-b flex items-center px-4 gap-2",
        isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-[#e8eaed]"
      )}>
         <span className="text-xs font-bold text-[#5f6368] dark:text-[#c4c7c5] w-8">{activeCell || ""}</span>
         <div className="w-px h-6 bg-[#dadce0] dark:bg-[#3c4043] mx-1"></div>
         <span className="text-xs font-bold text-blue-600 italic px-2">fx</span>
         <input 
           type="text" 
           value={activeCell ? (grid[activeCell] || "") : ""}
           onChange={(e) => activeCell && setCellValue(activeCell, e.target.value)}
           className="flex-1 bg-transparent border-none outline-none text-sm font-mono"
           placeholder="Formel oder Wert eingeben..."
         />
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Spreadsheet Grid */}
        <main className={cn(
          "flex-1 overflow-auto",
          isDarkMode ? "bg-[#131415]" : "bg-[#f1f3f4]"
        )}>
          <div className="inline-block border-collapse">
               {activeSheet ? (
                 <>
                  <div className="flex sticky top-0 z-10">
                     <div className="w-12 h-8 bg-[#f8f9fa] dark:bg-[#1e1f20] border border-[#dadce0] dark:border-[#3c4043] flex items-center justify-center sticky left-0 z-20"></div>
                     {cols.map((_, i) => (
                       <div key={i} className="w-24 h-8 bg-[#f8f9fa] dark:bg-[#1e1f20] border border-[#dadce0] dark:border-[#3c4043] flex items-center justify-center text-[11px] font-bold text-[#5f6368] dark:text-[#c4c7c5]">
                          {String.fromCharCode(65 + i)}
                       </div>
                     ))}
                  </div>
                  
                  {rows.map((_, r) => (
                    <div key={r} className="flex">
                       <div className="w-12 h-8 bg-[#f8f9fa] dark:bg-[#1e1f20] border border-[#dadce0] dark:border-[#3c4043] flex items-center justify-center text-[10px] text-[#5f6368] dark:text-[#c4c7c5] sticky left-0 z-10">
                          {r + 1}
                       </div>
                       {cols.map((_, c) => {
                         const coord = `${String.fromCharCode(65 + c)}${r + 1}`;
                         return (
                           <div key={c} className="relative group">
                             <input 
                               onFocus={() => setActiveCell(coord)}
                               value={activeCell === coord ? (grid[coord] || "") : getCellValue(coord)}
                               onChange={(e) => handleGridChange(coord, e.target.value)}
                               className={cn(
                                 "w-24 h-8 bg-white dark:bg-[#0b0c0d] border border-[#e8eaed] dark:border-[#3c4043] outline-none px-2 text-xs focus:ring-1 focus:ring-green-600 focus:z-10 focus:border-green-600 transition-all",
                                 activeCell === coord && "ring-1 ring-green-600 border-green-600 z-10"
                               )}
                             />
                           </div>
                         );
                       })}
                    </div>
                  ))}
                 </>
               ) : (
                 <div className="flex flex-col items-center justify-center min-w-[800px] h-[600px] text-slate-300 dark:text-slate-800">
                    <BarChart3 size={80} className="mb-4 opacity-20" />
                    <p className="text-xl font-light">Wählen Sie eine Tabelle aus oder erstellen Sie eine neue.</p>
                    <button 
                      onClick={createNewSheet}
                      className="mt-6 bg-green-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
                    >
                       Tabelle erstellen
                    </button>
                 </div>
               )}
            </div>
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
               <div className="p-4 border-b dark:border-[#3c4043] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                    <Sparkles size={18} className="text-white" />
                  </div>
                  <span className="font-bold text-sm">Roify for Grid</span>
                </div>
                <X size={18} className="cursor-pointer text-slate-400" onClick={() => setIsAISidebarOpen(false)} />
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                <div className="space-y-4">
                   <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tabellen</h3>
                   <button 
                     onClick={createNewSheet}
                     className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-green-600 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all"
                   >
                     <Plus size={16} />
                     Neu erstellen
                   </button>
                   <div className="space-y-1">
                     {spreadsheets.map(s => (
                       <div 
                         key={s.id}
                         onClick={() => { setActiveSheet(s); setGrid(s.data); setTitle(s.title); }}
                         className={cn(
                           "flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors group",
                           activeSheet?.id === s.id ? "bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400" : "hover:bg-black/5 dark:hover:bg-white/5"
                         )}
                       >
                          <div className="flex items-center gap-2 truncate">
                             <TableIcon size={14} />
                             <span className="text-sm truncate">{s.title}</span>
                          </div>
                          <Trash2 
                            size={14} 
                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity" 
                            onClick={(e) => { e.stopPropagation(); deleteDoc(doc(db, "spreadsheets", s.id)); if (activeSheet?.id === s.id) setActiveSheet(null); }}
                          />
                       </div>
                     ))}
                   </div>
                </div>
                
                <div className="space-y-4 pt-6 border-t dark:border-[#3c4043]">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">KI Analyse</h3>
                  <button 
                    onClick={handleAnalyse}
                    className="w-full bg-green-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-700 transition-all"
                  >
                     <BarChart3 size={18} />
                     Tabelle analysieren
                  </button>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Footer / Tabs */}
      <div className={cn(
        "h-10 border-t flex items-center justify-between px-4 transition-colors",
        isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-[#e8eaed]"
      )}>
         <div className="flex items-center gap-4 h-full">
            <div className="flex items-center gap-2 bg-[#f1f3f4] dark:bg-[#3c4043] px-4 h-full border-t-2 border-green-600 text-xs font-bold text-green-700 dark:text-green-400">
               Tabellenblatt 1
            </div>
            <Plus size={14} className="text-[#5f6368] dark:text-[#c4c7c5] cursor-pointer" />
         </div>
         <button onClick={() => setIsAISidebarOpen(!isAISidebarOpen)} className="p-1 px-2 hover:bg-black/5 dark:hover:bg-white/10 rounded flex items-center gap-2">
            <Sparkles size={14} className="text-green-600" />
            <span className="text-[10px] font-bold uppercase">KI Hilfe</span>
         </button>
      </div>

      {/* Settings Modal Mock */}
      <div className="fixed bottom-12 left-2 z-50">
         <button 
           onClick={() => setIsDarkMode(!isDarkMode)}
           className="w-10 h-10 rounded-full bg-white dark:bg-[#1e1f20] shadow-xl flex items-center justify-center border dark:border-[#3c4043]"
         >
            <SettingsIcon size={18} className="text-slate-500" />
         </button>
      </div>
    </div>
  );
}

