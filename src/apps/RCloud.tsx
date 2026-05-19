import { 
  Cloud, HardDrive, FolderOpen, File, FileText, 
  BarChart3, Presentation, Plus, Search, Grid,
  MoreVertical, Download, Trash2, Share, Star,
  Clock, Filter, ChevronLeft, LayoutGrid, List as ListIcon,
  Sparkles, StickyNote
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '../lib/AuthContext';
import { db, collection, query, where, onSnapshot, orderBy } from '../lib/firebase';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface UnifiedFile {
  id: string;
  name: string;
  type: 'doc' | 'grid' | 'present' | 'note' | 'folder';
  modified: string;
  size: string;
  icon: any;
  color: string;
  path: string;
}

export default function RCloud() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [unifiedFiles, setUnifiedFiles] = useState<UnifiedFile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!user) return;

    // We combine documents, notes, spreadsheets and presentations
    const docsQuery = query(collection(db, "documents"), where("authorId", "==", user.uid));
    const notesQuery = query(collection(db, "notes"), where("authorId", "==", user.uid));
    const gridsQuery = query(collection(db, "spreadsheets"), where("authorId", "==", user.uid));
    const presQuery = query(collection(db, "presentations"), where("authorId", "==", user.uid));

    const unsubDocs = onSnapshot(docsQuery, (snap) => {
      const dFiles: UnifiedFile[] = snap.docs.map(d => ({
        id: d.id,
        name: d.data().title || "Unbenannt",
        type: 'doc',
        modified: 'Gerade eben',
        size: '12 KB',
        icon: FileText,
        color: 'text-blue-600',
        path: '/doc'
      }));
      updateFiles('docs', dFiles);
    });

    const unsubNotes = onSnapshot(notesQuery, (snap) => {
      const nFiles: UnifiedFile[] = snap.docs.map(d => ({
        id: d.id,
        name: d.data().title || "Notiz",
        type: 'note',
        modified: 'Vor kurzem',
        size: '2 KB',
        icon: StickyNote,
        color: 'text-yellow-500',
        path: '/notes'
      }));
      updateFiles('notes', nFiles);
    });

    const unsubGrids = onSnapshot(gridsQuery, (snap) => {
      const gFiles: UnifiedFile[] = snap.docs.map(d => ({
        id: d.id,
        name: d.data().title || "Tabelle",
        type: 'grid',
        modified: 'Vor kurzem',
        size: '5 KB',
        icon: BarChart3,
        color: 'text-green-600',
        path: '/excel'
      }));
      updateFiles('grids', gFiles);
    });

    const unsubPres = onSnapshot(presQuery, (snap) => {
      const pFiles: UnifiedFile[] = snap.docs.map(d => ({
        id: d.id,
        name: d.data().title || "Präsentation",
        type: 'present',
        modified: 'Gestern',
        size: '150 KB',
        icon: Presentation,
        color: 'text-amber-500',
        path: '/present'
      }));
      updateFiles('pres', pFiles);
    });

    const sourceMap: Record<string, UnifiedFile[]> = {};
    function updateFiles(source: string, files: UnifiedFile[]) {
      sourceMap[source] = files;
      setUnifiedFiles(Object.values(sourceMap).flat());
    }

    return () => { unsubDocs(); unsubNotes(); unsubGrids(); unsubPres(); };
  }, [user]);

  return (
    <div className={cn(
      "h-screen flex flex-col overflow-hidden transition-colors duration-300",
      isDarkMode ? "bg-[#0b0c0d] text-[#e3e3e3]" : "bg-[#f6f8fc] text-[#1f1f1f]"
    )}>
      {/* Header */}
      <header className={cn(
        "h-16 flex items-center justify-between px-6 border-b z-10 transition-colors",
        isDarkMode ? "bg-[#1e1f20] border-[#3c4043]" : "bg-white border-slate-200"
      )}>
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full font-bold">
            <ChevronLeft size={20} />
          </Link>
          <div className="bg-blue-600 p-2 rounded-xl text-white shadow-lg">
            <Cloud size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight">RCloud</span>
        </div>

        <div className="flex-1 max-w-2xl mx-8">
           <div className={cn(
             "h-11 flex items-center gap-3 px-4 rounded-full border transition-all",
             isDarkMode ? "bg-[#131415] border-[#3c4043]" : "bg-[#f1f3f4] border-transparent"
           )}>
              <Search size={18} className="text-slate-400" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="In der Cloud suchen" 
                className="bg-transparent border-none outline-none text-sm w-full"
              />
           </div>
        </div>

        <div className="flex items-center gap-4">
           <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors">
              <Sparkles size={20} className="text-blue-500" />
           </button>
           <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold ring-2 ring-blue-100">R</div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 border-r dark:border-[#3c4043] flex flex-col py-6 px-4 gap-2">
           <button 
             onClick={() => alert("Upload-Funktion wird in Kürze verfügbar sein. Dateien können aktuell über die jeweiligen Apps (Doc, Grid, etc.) erstellt werden.")}
             className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white dark:bg-[#1e1f20] shadow-sm border dark:border-[#3c4043] text-sm font-bold mb-4 hover:shadow-md transition-shadow active:scale-95"
           >
              <Plus size={20} className="text-blue-600" />
              Neu hochladen
           </button>

           {[
             { label: 'Meine Dateien', icon: HardDrive, active: true },
             { label: 'Zuletzt verwendet', icon: Clock },
             { label: 'Markiert', icon: Star },
             { label: 'Papierkorb', icon: Trash2 },
           ].map(item => (
             <button key={item.label} className={cn(
               "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors",
               item.active 
                 ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-bold" 
                 : "hover:bg-black/5 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300"
             )}>
                <item.icon size={18} />
                {item.label}
             </button>
           ))}

           <div className="mt-auto p-4 rounded-2xl bg-white dark:bg-[#1e1f20] border dark:border-[#3c4043]">
              <div className="text-[10px] uppercase font-bold text-slate-400 mb-2">Speicherplatz</div>
              <div className="h-1 bg-slate-100 dark:bg-slate-800 rounded-full mb-2">
                 <div className="h-full w-2/3 bg-blue-500 rounded-full"></div>
              </div>
              <div className="text-[10px] text-slate-500 font-medium">10.2 GB von 15 GB verwendet</div>
           </div>
        </aside>

        {/* Browser */}
        <main className="flex-1 flex flex-col p-8 overflow-y-auto">
           <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-normal">Meine Dateien</h2>
              <div className="flex items-center gap-2 p-1 bg-white dark:bg-[#1e1f20] border dark:border-[#3c4043] rounded-lg">
                 <button 
                   onClick={() => setViewMode('grid')}
                   className={cn("p-1.5 rounded transition-colors", viewMode === 'grid' ? "bg-slate-100 dark:bg-[#3c4043]" : "hover:bg-slate-50")}
                 >
                    <LayoutGrid size={18} />
                 </button>
                 <button 
                   onClick={() => setViewMode('list')}
                   className={cn("p-1.5 rounded transition-colors", viewMode === 'list' ? "bg-slate-100 dark:bg-[#3c4043]" : "hover:bg-slate-50")}
                 >
                    <ListIcon size={18} />
                 </button>
              </div>
           </div>

           {viewMode === 'grid' ? (
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {unifiedFiles.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).map(file => (
                  <motion.div 
                    whileHover={{ y: -4 }}
                    key={`${file.type}-${file.id}`}
                    onClick={() => navigate(file.path)}
                    className="bg-white dark:bg-[#1e1f20] border dark:border-[#3c4043] rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all cursor-pointer group"
                  >
                     <div className="flex items-start justify-between mb-6">
                        <file.icon size={40} className={file.color} />
                        <button className="p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                           <MoreVertical size={18} className="text-slate-400" />
                        </button>
                     </div>
                     <h3 className="font-bold text-sm mb-1 truncate" title={file.name}>{file.name}</h3>
                     <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                        <span>{file.size}</span>
                        <span>{file.modified}</span>
                     </div>
                  </motion.div>
                ))}
             </div>
           ) : (
             <div className="bg-white dark:bg-[#1e1f20] rounded-3xl border dark:border-[#3c4043] overflow-hidden">
                <table className="w-full text-left text-sm">
                   <thead>
                      <tr className="border-b dark:border-[#3c4043] text-slate-400 uppercase text-[10px] font-bold tracking-widest">
                         <th className="px-6 py-4">Name</th>
                         <th className="px-6 py-4">Status</th>
                         <th className="px-6 py-4">Größe</th>
                         <th className="px-6 py-4">Zuletzt geändert</th>
                         <th className="px-6 py-4 text-right">Aktionen</th>
                      </tr>
                   </thead>
                   <tbody>
                      {unifiedFiles.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).map(file => (
                        <tr 
                          key={`${file.type}-${file.id}`} 
                          onClick={() => navigate(file.path)}
                          className="border-b dark:border-[#3c4043] hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group cursor-pointer"
                        >
                           <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                 <file.icon size={20} className={file.color} />
                                 <span className="font-bold">{file.name}</span>
                              </div>
                           </td>
                           <td className="px-6 py-4 text-slate-400">Privat</td>
                           <td className="px-6 py-4 text-slate-400">{file.size}</td>
                           <td className="px-6 py-4 text-slate-400">{file.modified}</td>
                           <td className="px-6 py-4 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="flex items-center justify-end gap-2">
                                 <Share size={16} className="text-slate-400 hover:text-blue-500 cursor-pointer" />
                                 <Download size={16} className="text-slate-400 hover:text-blue-500 cursor-pointer" />
                                 <Trash2 size={16} className="text-slate-400 hover:text-red-500 cursor-pointer" />
                              </div>
                           </td>
                        </tr>
                      ))}
                   </tbody>
                </table>
             </div>
           )}
        </main>
      </div>

      {/* Floating Roify Assistant Shortcut */}
      <Link 
        to="/roify"
        className="fixed bottom-8 right-8 w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-2xl hover:scale-110 hover:rotate-3 transition-all z-50"
      >
         <Sparkles size={28} />
      </Link>
    </div>
  );
}
