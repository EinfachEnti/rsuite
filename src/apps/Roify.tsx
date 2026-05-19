import { 
  Sparkles, Send, User, Bot, Trash2, Copy, 
  MessageSquare, ChevronLeft, Plus, History,
  MoreVertical, Settings, HelpCircle, Grid
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  role: 'user' | 'model';
  content: string;
  id: string;
}

export default function Roify() {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'model', content: 'Hallo! Ich bin Roify, deine intelligente KI-Assistenz für die RSuite. Wie kann ich dir heute helfen?' }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch('/api/roify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: input,
          history: newMessages.map(m => ({ role: m.role, parts: [{ text: m.content }] }))
        })
      });
      const data = await res.json();
      const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: 'model', content: data.text };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (e) {
      console.error("Roify Chat error", e);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Optional: Add toast or small feedback
  };

  const startNewChat = () => {
    setMessages([{ id: Date.now().toString(), role: 'model', content: 'Neuer Chat gestartet. Wie kann ich dir heute helfen?' }]);
  };

  return (
    <div className="h-screen bg-[#f6f8fc] dark:bg-[#0b0c0d] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-6 bg-white dark:bg-[#1e1f20] border-b dark:border-[#3c4043] z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors font-bold">
            <ChevronLeft size={20} />
          </Link>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg transform -rotate-3">
             <Sparkles size={22} className="text-white" />
          </div>
          <div className="flex flex-col">
             <span className="text-xl font-bold tracking-tight text-[#1f1f1f] dark:text-[#e3e3e3]">Roify AI</span>
             <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold uppercase tracking-widest">Powered by Gemini Pro</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
           <History size={20} className="text-slate-400 cursor-pointer hover:text-slate-600" />
           <Settings size={20} className="text-slate-400 cursor-pointer hover:text-slate-600" />
           <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">R</div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Chat History Sidebar */}
        <aside className="w-64 border-r dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] hidden lg:flex flex-col p-4">
           <button 
             onClick={startNewChat}
             className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-bold text-sm mb-6 hover:bg-indigo-100 transition-colors"
           >
              <Plus size={18} />
              Neuer Chat
           </button>
           <div className="flex-1 space-y-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-4 mb-2">Verlauf</div>
              {/* Historie wird hier dynamisch geladen */}
           </div>
        </aside>

        {/* Chat Interface */}
        <div className="flex-1 flex flex-col relative max-w-4xl mx-auto w-full px-4 md:px-8">
           <div 
             ref={scrollRef}
             className="flex-1 overflow-y-auto pt-10 pb-32 space-y-8 scroll-smooth"
           >
              {messages.map((m) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={m.id} 
                  className={cn(
                    "flex gap-6",
                    m.role === 'user' ? "flex-row-reverse" : "flex-row"
                  )}
                >
                   <div className={cn(
                     "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm transition-transform hover:scale-110",
                     m.role === 'model' ? "bg-gradient-to-tr from-indigo-500 to-purple-600" : "bg-slate-200 dark:bg-slate-800"
                   )}>
                      {m.role === 'model' ? <Bot size={20} className="text-white" /> : <User size={20} className="text-slate-500" />}
                   </div>
                   <div className={cn(
                     "flex flex-col max-w-[80%]",
                     m.role === 'user' ? "items-end" : "items-start"
                   )}>
                      <div className={cn(
                        "p-4 rounded-3xl text-sm leading-relaxed shadow-sm",
                        m.role === 'model' 
                          ? "bg-white dark:bg-[#1e1f20] border dark:border-[#3c4043] rounded-tl-none" 
                          : "bg-indigo-600 text-white rounded-tr-none shadow-indigo-200 dark:shadow-none"
                      )}>
                         {m.content}
                      </div>
                      <div className="mt-2 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button 
                           onClick={() => copyToClipboard(m.content)}
                           className="p-1 hover:bg-black/5 rounded"
                         >
                           <Copy size={12} className="text-slate-400" />
                         </button>
                         <button 
                           onClick={() => setMessages(prev => prev.filter(msg => msg.id !== m.id))}
                           className="p-1 hover:bg-black/5 rounded"
                         >
                           <Trash2 size={12} className="text-slate-400" />
                         </button>
                      </div>
                   </div>
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex gap-6">
                   <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-sm">
                      <Bot size={20} className="text-white" />
                   </div>
                   <div className="flex items-center gap-1.5 p-4 bg-white dark:bg-[#1e1f20] border dark:border-[#3c4043] rounded-3xl rounded-tl-none">
                      <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-75"></div>
                      <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce delay-150"></div>
                   </div>
                </div>
              )}
           </div>

           {/* Input Bar */}
           <div className="absolute bottom-8 left-4 right-4 md:left-8 md:right-8">
              <div className="relative group">
                 <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-3xl blur opacity-30 group-focus-within:opacity-50 transition-opacity"></div>
                 <div className="relative flex items-center bg-white dark:bg-[#1e1f20] rounded-3xl border dark:border-[#3c4043] p-1.5 shadow-xl">
                    <button className="p-3 text-slate-400 hover:text-indigo-600 transition-colors">
                       <Plus size={20} />
                    </button>
                    <textarea 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onInput={(e) => {
                        const target = e.target as HTMLTextAreaElement;
                        target.style.height = 'auto';
                        target.style.height = `${Math.min(target.scrollHeight, 160)}px`;
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder="Frage Roify etwas..."
                      className="flex-1 bg-transparent border-none outline-none text-sm px-2 py-3 resize-none max-h-40 overflow-y-auto"
                      rows={1}
                    />
                    <button 
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading}
                      className={cn(
                        "p-3 rounded-2xl transition-all shadow-md",
                        input.trim() ? "bg-indigo-600 text-white hover:shadow-indigo-300 active:scale-95" : "bg-slate-100 text-slate-400"
                      )}
                    >
                       <Send size={20} />
                    </button>
                 </div>
              </div>
              <p className="mt-3 text-[10px] text-center text-slate-400">
                Roify kann Fehler machen. Überprüfe wichtige Informationen.
              </p>
           </div>
        </div>
      </main>
    </div>
  );
}
