/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import ChatBox from './components/ChatBox';
import ChatSidebar from './components/ChatSidebar';
import ToolSection from './components/ToolSection';
import AnalysisDashboard from './components/AnalysisDashboard';
import { Leaf, LogIn, LogOut, MessageCircle, BarChart2 } from 'lucide-react';
import { auth, googleProvider, signInWithPopup, signOut } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

function Header({ user }: { user: User | null }) {
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  return (
    <header className="py-12 text-center overflow-hidden relative w-full">
      <div className="absolute top-4 right-4 z-20">
        {user ? (
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs font-medium text-olive hover:text-olive/70 transition-colors"
          >
            <LogOut size={14} /> 로그아웃
          </button>
        ) : (
          <button 
            onClick={handleLogin}
            className="flex items-center gap-2 text-xs font-medium bg-olive text-white px-4 py-2 rounded-full hover:bg-olive/90 transition-all shadow-sm"
          >
            <LogIn size={14} /> 선생님 로그인
          </button>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="flex flex-col items-center gap-4"
      >
        <div className="w-16 h-16 bg-olive/10 text-olive flex items-center justify-center rounded-full">
          <Leaf size={32} />
        </div>
        <div>
          <h1 className="text-4xl sm:text-5xl font-bold text-olive mb-2">마음쉼표</h1>
          <p className="text-olive/70 font-medium tracking-widest text-xs uppercase">Mind Comma for Teachers</p>
        </div>
      </motion.div>
      
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-full h-full -z-10 pointer-events-none opacity-20">
        <div className="absolute top-10 left-[10%] w-32 h-32 bg-sage/30 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-[15%] w-48 h-48 bg-olive/20 rounded-full blur-3xl" />
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="py-12 text-center text-olive/40 text-[10px] tracking-widest uppercase">
      <p>&copy; 2026 Mind Comma. 위로와 쉼이 필요한 모든 선생님들을 위해.</p>
    </footer>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'analysis'>('chat');
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-warm-bg flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-olive/10 rounded-full" />
          <div className="h-4 w-24 bg-olive/5 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-warm-bg overflow-hidden max-h-screen">
      {activeTab === 'chat' && user && (
        <ChatSidebar 
          user={user} 
          currentChatId={currentChatId} 
          onSelectChat={(id) => setCurrentChatId(id)} 
        />
      )}
      
      <div className="flex-1 flex flex-col items-center relative overflow-y-auto pt-6 pb-12 px-4">
        <Header user={user} />
        
        <div className="flex gap-4 mb-8 sticky top-0 z-10 py-2 bg-warm-bg/80 backdrop-blur-sm w-full justify-center">
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-6 py-2 rounded-full transition-all ${
              activeTab === 'chat' ? 'bg-olive text-white shadow-md' : 'text-olive hover:bg-olive/10'
            }`}
          >
            <MessageCircle size={18} /> 상담하기
          </button>
          <button
            onClick={() => setActiveTab('analysis')}
            className={`flex items-center gap-2 px-6 py-2 rounded-full transition-all ${
              activeTab === 'analysis' ? 'bg-olive text-white shadow-md' : 'text-olive hover:bg-olive/10'
            }`}
          >
            <BarChart2 size={18} /> 마음 데이터
          </button>
        </div>

        <motion.main
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-4xl flex flex-col items-center gap-8"
        >
          {activeTab === 'chat' ? (
            <>
              <ChatBox 
                user={user} 
                currentChatId={currentChatId} 
                onChatIdChange={(id) => setCurrentChatId(id)} 
              />
              <ToolSection />
            </>
          ) : (
            <AnalysisDashboard user={user} />
          )}
        </motion.main>

        <Footer />
      </div>

      <style>{`
        body {
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}

