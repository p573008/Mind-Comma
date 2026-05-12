import React, { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Brain, FileText, AlertCircle, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';

interface AnalysisData {
  category: string;
  count: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  '민원': '#E57373',
  '업무': '#64B5F6',
  '학생지도': '#81C784',
  '인간관계': '#FFB74D',
  '기타': '#BA68C8'
};

export default function AnalysisDashboard({ user }: { user: User | null }) {
  const [data, setData] = useState<AnalysisData[]>([]);
  const [summaries, setSummaries] = useState<{title: string, summary: string}[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'chats'), 
          where('userId', '==', user.uid),
          orderBy('updatedAt', 'desc')
        );
        const snapshot = await getDocs(q);
        
        const counts: Record<string, number> = {
          '민원': 0, '업무': 0, '학생지도': 0, '인간관계': 0, '기타': 0
        };
        const recentSummaries: {title: string, summary: string}[] = [];

        snapshot.docs.forEach(doc => {
          const d = doc.data();
          if (d.stressCategory && counts[d.stressCategory] !== undefined) {
            counts[d.stressCategory]++;
          }
          if (d.stressSummary) {
            recentSummaries.push({ title: d.title, summary: d.stressSummary });
          }
        });

        const chartData = Object.entries(counts)
          .filter(([_, count]) => count > 0)
          .map(([category, count]) => ({ category, count }));

        setData(chartData);
        setSummaries(recentSummaries.slice(0, 5));
      } catch (error) {
        console.error("Dashboard error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (!user) {
    return (
      <div className="warm-card p-12 text-center text-olive/60 max-w-2xl mx-auto">
        로그인 후 선생님의 마음 분석 데이터를 확인해 보세요.
      </div>
    );
  }

  if (loading) {
    return <div className="text-center p-12 text-olive">분석 데이터를 불러오는 중...</div>;
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 pb-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Chart Card */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="warm-card p-6 glass"
        >
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp size={20} className="text-olive" />
            <h3 className="serif text-lg font-bold text-olive">스트레스 분포</h3>
          </div>
          
          <div className="h-64 w-full">
            {data.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="category" type="category" width={70} tick={{ fontSize: 12, fill: '#5A5A40' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.category] || '#CCC'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-olive/40 italic">
                아직 분석된 상담 데이터가 없습니다.
              </div>
            )}
          </div>
        </motion.div>

        {/* Manual/Guide Card */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="warm-card p-6 bg-olive text-white shadow-xl"
        >
          <div className="flex items-center gap-2 mb-4">
            <Brain size={20} />
            <h3 className="serif text-lg font-bold">마음 분석 매뉴얼</h3>
          </div>
          <div className="space-y-4 text-sm opacity-90 leading-relaxed font-light">
            <p>1. <strong>자동 분류:</strong> 대화가 어느 정도 진행되면 인공지능이 스트레스 요인을 5가지 범주로 분류합니다.</p>
            <p>2. <strong>취약점 파악:</strong> 분포가 높은 영역이 현재 선생님의 에너지를 가장 많이 소모하는 곳입니다.</p>
            <p>3. <strong>맞춤 솔루션:</strong> 반복되는 '민원'은 거절 연습을, '업무'는 위임과 분리 연습이 필요함을 시사합니다.</p>
            <div className="pt-2 border-t border-white/20">
              <p className="text-xs italic font-serif">"기록은 곧 치유의 시작입니다."</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Summaries */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="warm-card p-6 glass"
      >
        <div className="flex items-center gap-2 mb-6">
          <FileText size={20} className="text-olive" />
          <h3 className="serif text-lg font-bold text-olive">최근 마음 요약</h3>
        </div>
        
        <div className="space-y-4">
          {summaries.length > 0 ? summaries.map((s, i) => (
            <div key={i} className="p-4 rounded-xl bg-warm-bg border border-olive/5 flex gap-4 items-start">
              <div className="mt-1 text-olive/30"><AlertCircle size={16} /></div>
              <div>
                <p className="text-xs font-bold text-olive/60 mb-1">{s.title}</p>
                <p className="text-sm text-gray-800">{s.summary}</p>
              </div>
            </div>
          )) : (
            <p className="text-center py-8 text-xs text-olive/40 italic">최근 요약 내용이 없습니다.</p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
