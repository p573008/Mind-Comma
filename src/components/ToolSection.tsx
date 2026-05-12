import React, { useState } from 'react';
import { Wind, Quote, Heart, Music } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ToolSection() {
  const [activeTool, setActiveTool] = useState<string | null>(null);

  return (
    <div className="w-full max-w-2xl mx-auto mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
      <ToolCard 
        id="breathing"
        icon={<Wind size={24} />} 
        label="심호흡" 
        onClick={() => setActiveTool(activeTool === 'breathing' ? null : 'breathing')}
        active={activeTool === 'breathing'}
      />
      <ToolCard 
        id="quote"
        icon={<Quote size={24} />} 
        label="오늘의 위로" 
        onClick={() => setActiveTool(activeTool === 'quote' ? null : 'quote')}
        active={activeTool === 'quote'}
      />
      <ToolCard 
        id="mood"
        icon={<Heart size={24} />} 
        label="감정 기록" 
        onClick={() => setActiveTool(activeTool === 'mood' ? null : 'mood')}
        active={activeTool === 'mood'}
      />
      <ToolCard 
        id="sound"
        icon={<Music size={24} />} 
        label="백색 소음" 
        onClick={() => setActiveTool(activeTool === 'sound' ? null : 'sound')}
        active={activeTool === 'sound'}
      />

      <AnimatePresence>
        {activeTool && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="col-span-full warm-card p-6 border border-olive/10 mt-4 overflow-hidden"
          >
            {activeTool === 'breathing' && <BreathingTool />}
            {activeTool === 'quote' && <QuoteTool />}
            {activeTool === 'mood' && <MoodTool />}
            {activeTool === 'sound' && <SoundTool />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ToolCard({ icon, label, onClick, active, id }: { icon: React.ReactNode, label: string, onClick: () => void, active: boolean, id: string }) {
  return (
    <button
      id={`tool-card-${id}`}
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-6 rounded-[24px] transition-all duration-300 ${
        active 
          ? 'bg-olive text-white shadow-lg transform scale-105' 
          : 'bg-white/50 text-olive border border-olive/10 hover:bg-white hover:shadow-md'
      }`}
    >
      <div className="mb-2">{icon}</div>
      <span className="text-xs font-medium">{label}</span>
    </button>
  );
}

function BreathingTool() {
  const [stage, setStage] = useState<'숨 들이마시기' | '멈추기' | '숨 내뱉기'>('숨 들이마시기');
  
  React.useEffect(() => {
    const timer = setInterval(() => {
      setStage(prev => {
        if (prev === '숨 들이마시기') return '멈추기';
        if (prev === '멈추기') return '숨 내뱉기';
        return '숨 들이마시기';
      });
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center py-8">
      <motion.div
        animate={{
          scale: stage === '숨 들이마시기' ? 1.5 : stage === '숨 내뱉기' ? 1 : 1.5,
        }}
        transition={{ duration: 4, ease: "easeInOut" }}
        className="w-32 h-32 rounded-full bg-olive/10 border border-olive/20 flex items-center justify-center mb-6"
      >
        <div className="w-16 h-16 rounded-full bg-olive/20" />
      </motion.div>
      <h4 className="serif text-xl text-olive">{stage}</h4>
      <p className="text-xs text-olive/60 mt-2">눈을 감고 리듬에 맞춰 호흡해 보세요.</p>
    </div>
  );
}

const QUOTES = [
  "선생님은 충분히 잘하고 계십니다.",
  "오늘도 아이들의 세상을 넓혀주느라 고생 많으셨어요.",
  "잠시 쉬어가도 괜찮습니다. 당신은 기계가 아니니까요.",
  "당신의 진심은 누군가의 가슴에 씨앗이 되어 자라고 있습니다.",
  "완벽함보다 소중한 것은 당신의 평온함입니다."
];

function QuoteTool() {
  const [quote, setQuote] = useState(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  
  return (
    <div className="text-center py-8">
      <p className="serif text-2xl text-olive leading-relaxed mb-6 italic">"{quote}"</p>
      <button 
        onClick={() => setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)])}
        className="text-xs text-olive/60 underline hover:text-olive"
      >
        다른 위로 받기
      </button>
    </div>
  );
}

function MoodTool() {
  const moods = ['😊', '😌', '😐', '😔', '😫'];
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <div className="text-center py-6">
      <h4 className="serif text-lg text-olive mb-4">지금 기분은 어떤가요?</h4>
      <div className="flex justify-center gap-4">
        {moods.map((m, i) => (
          <button
            key={i}
            onClick={() => setSelected(i)}
            className={`text-3xl p-3 rounded-full transition-all ${selected === i ? 'bg-olive/10 scale-125' : 'hover:scale-110'}`}
          >
            {m}
          </button>
        ))}
      </div>
      {selected !== null && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-olive/60 mt-4">
          기록되었습니다. 힘들 때는 언제든 말씀해 주세요.
        </motion.p>
      )}
    </div>
  );
}

function SoundTool() {
  return (
    <div className="text-center py-6">
      <p className="text-sm text-olive mb-4">숲속의 소리, 빗소리 (준비 중...)</p>
      <div className="flex justify-center gap-6 opacity-40">
        <Music size={24} />
        <Wind size={24} />
      </div>
    </div>
  );
}
