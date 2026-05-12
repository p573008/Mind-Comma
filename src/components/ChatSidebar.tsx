import React, { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { MessageSquare, Clock, PlusCircle, Tag } from 'lucide-react';
import { motion } from 'motion/react';

interface ChatSession {
  id: string;
  title: string;
  updatedAt: Timestamp;
  stressCategory?: string;
}

interface ChatSidebarProps {
  user: User | null;
  currentChatId: string | null;
  onSelectChat: (id: string | null) => void;
}

export default function ChatSidebar({ user, currentChatId, onSelectChat }: ChatSidebarProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  useEffect(() => {
    if (!user) return;

    const chatsRef = collection(db, 'chats');
    const q = query(
      chatsRef, 
      where('userId', '==', user.uid), 
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatSessions = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatSession[];
      setSessions(chatSessions);
    });

    return () => unsubscribe();
  }, [user]);

  if (!user) return null;

  return (
    <aside className="w-full md:w-72 bg-white/40 backdrop-blur-sm border-r border-olive/10 h-full flex flex-col overflow-hidden">
      <div className="p-4 border-bottom border-olive/10">
        <button
          onClick={() => onSelectChat(null)}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-olive text-white rounded-xl hover:bg-olive/90 transition-all text-sm font-medium shadow-sm"
        >
          <PlusCircle size={18} /> 새 상담 시작
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {sessions.length === 0 ? (
          <div className="text-center py-10 px-4">
            <MessageSquare size={32} className="mx-auto text-olive/20 mb-2" />
            <p className="text-xs text-olive/40 italic">아직 기록된 상담이 없네요.</p>
          </div>
        ) : (
          sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => onSelectChat(session.id)}
              className={`w-full text-left p-3 rounded-xl transition-all flex flex-col gap-1 group ${
                currentChatId === session.id 
                  ? 'bg-olive/10 border border-olive/20 shadow-sm' 
                  : 'hover:bg-olive/5 border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-medium truncate flex-1 ${
                  currentChatId === session.id ? 'text-olive' : 'text-gray-700'
                }`}>
                  {session.title || '나의 마음 이야기'}
                </span>
                <Clock size={12} className="text-olive/30 shrink-0" />
              </div>
              
              <div className="flex items-center gap-2">
                {session.stressCategory ? (
                  <span className="flex items-center gap-1 text-[10px] bg-white/60 text-olive/60 px-2 py-0.5 rounded-full border border-olive/5">
                    <Tag size={8} /> {session.stressCategory}
                  </span>
                ) : (
                  <span className="text-[10px] text-olive/30 italic">분석 진행 중...</span>
                )}
                <span className="text-[9px] text-olive/40 ml-auto">
                  {session.updatedAt?.toDate().toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
