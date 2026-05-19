import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import RPortal from './apps/RPortal';
import RMail from './apps/RMail';
import RDoc from './apps/RDoc';
import RGrid from './apps/RGrid';
import RPresent from './apps/RPresent';
import RNotes from './apps/RNotes';
import RCloud from './apps/RCloud';
import Roify from './apps/Roify';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import Auth from './components/Auth';

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen bg-[#f9fbfd] flex items-center justify-center">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center shadow-xl"
        >
          <Sparkles className="text-white" size={32} />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <ProtectedLayout>
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={<RPortal />} />
          <Route path="/mail" element={<RMail />} />
          <Route path="/doc" element={<RDoc />} />
          <Route path="/excel" element={<RGrid />} />
          <Route path="/present" element={<RPresent />} />
          <Route path="/notes" element={<RNotes />} />
          <Route path="/cloud" element={<RCloud />} />
          <Route path="/roify" element={<Roify />} />
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </ProtectedLayout>
    </Router>
  </AuthProvider>
);
}
