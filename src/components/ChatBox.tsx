import React, { useState, useRef, useEffect } from 'react';
import { Send, User as UserIcon, Bot, Loader2, MessageSquarePlus, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getCounselingResponse } from '../services/geminiService';
import { analyzeStress, analyzeEmotion } from '../services/analysisService';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp, 
  setDoc, 
  doc, 
  Timestamp,
  where,
  getDocs,
  limit
} from 'firebase/firestore';
import { User } from 'firebase/auth';

interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp?: Timestamp;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function formatTime(timestamp?: Timestamp) {
  if (!timestamp) return "";
  try {
    const date = timestamp.toDate();
    return date.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch (e) {
    return "";
  }
}

export default function ChatBox({ 
  user, 
  currentChatId, 
  onChatIdChange 
}: { 
  user: User | null, 
  currentChatId: string | null, 
  onChatIdChange: (id: string | null) => void 
}) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: '어서 오세요, 선생님. 오늘 하루는 어떠셨나요? 무슨 이야기든 들어드릴 준비가 되어 있습니다.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [emotion, setEmotion] = useState<{ emotion: string, emoji: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load guest welcome or clear messages on logout
  useEffect(() => {
    if (!user) {
      setMessages([{ role: 'model', text: '선생님, 로그인을 하시면 과거의 상담 기록을 안전하게 보관해 드릴 수 있어요.' }]);
    }
  }, [user]);

  // Sync messages from Firestore if chatId exists
  useEffect(() => {
    if (!currentChatId || !user) return;

    const messagesRef = collection(db, 'chats', currentChatId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => doc.data() as Message);
      if (msgs.length > 0) {
        setMessages(msgs);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `chats/${currentChatId}/messages`);
    });

    return () => unsubscribe();
  }, [currentChatId, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const startNewChat = () => {
    onChatIdChange(null);
    setMessages([{ role: 'model', text: '새로운 상담을 시작합니다. 무슨 이야기부터 나눌까요?' }]);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setEmotion(null); // Clear previous emotion
    
    // Optimistic UI for guest, or wait for sync for user
    if (!user) {
      setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    }
    
    setIsLoading(true);

    try {
      let chatId = currentChatId;

      // Real-time emotion analysis for the current input
      analyzeEmotion(userMsg).then(setEmotion);

      // 1. Create chat doc if not exists
      if (user && !chatId) {
        const chatRef = await addDoc(collection(db, 'chats'), {
          userId: user.uid,
          title: userMsg.slice(0, 30) + '...',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(err => handleFirestoreError(err, OperationType.CREATE, 'chats'));
        
        if (chatRef) {
          chatId = chatRef.id;
          onChatIdChange(chatId);
        }
      }

      // 2. Save user message to Firestore
      if (user && chatId) {
        await addDoc(collection(db, 'chats', chatId, 'messages'), {
          role: 'user',
          text: userMsg,
          timestamp: serverTimestamp(),
        }).catch(err => handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}/messages`));
        
        // Update session title dynamically if it's still a generic one (optional enhancement)
        const updatePayload: any = { updatedAt: serverTimestamp() };
        if (messages.length < 5) {
          updatePayload.title = userMsg.slice(0, 30) + (userMsg.length > 30 ? '...' : '');
        }

        await setDoc(doc(db, 'chats', chatId), updatePayload, { merge: true })
          .catch(err => handleFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`));
      }

      // 3. Get AI response
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      const response = await getCounselingResponse(userMsg, history);
      
      // 4. Save AI response to Firestore
      if (user && chatId) {
        await addDoc(collection(db, 'chats', chatId, 'messages'), {
          role: 'model',
          text: response || '...',
          timestamp: serverTimestamp(),
        }).catch(err => handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}/messages`));

        // 5. Trigger Analysis (Background)
        // We only analyze if we have at least 4 messages to make it meaningful
        if (messages.length >= 2) {
          analyzeStress([...messages, { role: 'user', text: userMsg }, { role: 'model', text: response || '' }]).then(analysis => {
            if (analysis && chatId) {
              setDoc(doc(db, 'chats', chatId), {
                stressCategory: analysis.category,
                stressSummary: analysis.summary,
                updatedAt: serverTimestamp()
              }, { merge: true });
            }
          });
        }

      } else {
        setMessages(prev => [...prev, { role: 'model', text: response || '...' }]);
      }

    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: '죄송합니다. 잠시 마음을 가다듬고 있어요. 다시 시도해 주세요.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="chat-container" className="flex flex-col h-[600px] w-full max-w-2xl mx-auto warm-card overflow-hidden glass shadow-xl">
      <div className="p-6 bg-olive/5 border-b border-olive/10 flex justify-between items-center">
        <div>
          <h3 className="serif text-xl text-olive font-bold">마음 대화</h3>
          <p className="text-xs text-olive/60">선생님만을 위한 비밀스럽고 따뜻한 공간입니다.</p>
        </div>
        {user && (
          <button 
            onClick={startNewChat}
            className="p-2 text-olive hover:bg-olive/10 rounded-full transition-colors tooltip"
            title="새 대화 시작"
          >
            <MessageSquarePlus size={20} />
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex max-w-[80%] items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-sage/20 text-sage' : 'bg-olive/20 text-olive'}`}>
                  {msg.role === 'user' ? <UserIcon size={16} /> : <Bot size={16} />}
                </div>
                <div className="flex flex-col gap-1">
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-sage text-white rounded-br-none' 
                      : 'bg-warm-bg border border-olive/10 text-gray-800 rounded-bl-none'
                  }`}>
                    {msg.text}
                  </div>
                  {msg.timestamp && (
                    <span className={`text-[10px] text-olive/40 px-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                      {formatTime(msg.timestamp)}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 bg-warm-bg border border-olive/10 p-4 rounded-2xl rounded-bl-none text-olive/50">
              <Loader2 size={16} className="animate-spin" />
              <span className="text-xs">마음선생님이 생각 중입니다...</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-6 bg-white/50 border-t border-olive/10">
        <AnimatePresence>
          {emotion && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-2 mb-3 bg-white/80 border border-olive/10 px-3 py-1.5 rounded-full w-fit shadow-sm"
            >
              <span className="text-sm">{emotion.emoji}</span>
              <span className="text-xs font-medium text-olive/70">선생님, 지금 <strong>{emotion.emotion}</strong> 감정을 느끼고 계시는군요.</span>
            </motion.div>
          )}
        </AnimatePresence>
        
        <div className="relative flex items-center">
          <input
            type="text"
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={user ? "이곳에 마음을 털어놓으세요..." : "로그인 후 대화를 저장해 보세요..."}
            className="w-full bg-warm-bg border border-olive/20 rounded-full py-4 px-6 pr-14 focus:outline-none focus:ring-2 focus:ring-olive/30 transition-all text-sm"
          />
          <button
            id="send-button"
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 p-3 bg-olive text-white rounded-full hover:bg-olive/90 disabled:opacity-50 transition-all"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
