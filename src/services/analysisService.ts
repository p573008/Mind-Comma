import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function analyzeStress(messages: { role: string, text: string }[]) {
  if (!API_KEY) return null;

  const chatText = messages
    .filter(m => m.role === 'user')
    .map(m => m.text)
    .join("\n");

  if (chatText.length < 10) return null;

  const prompt = `
당신은 상담 데이터를 분석하는 전문가입니다. 
다음은 교사가 상담가와 나눈 대화 내용입니다. 이 대화 내용을 바탕으로 교사가 겪고 있는 가장 큰 스트레스 요인을 아래 5가지 카테고리 중 하나로 분류하고, 1 문장으로 요약해 주세요.

카테고리:
1. 민원 (학부모와의 갈등, 부당한 요구 등)
2. 업무 (과도한 행정 업무, 행사 준비 등)
3. 학생지도 (수업 방해, 생활 지도 어려움, 학생과의 갈등 등)
4. 인간관계 (동료 교사, 관리자와의 갈등 등)
5. 기타 (개인적인 사정, 환경적 요인 등)

반드시 아래 JSON 형식으로만 답변하세요:
{
  "category": "분류된 카테고리 이름",
  "summary": "스트레스 핵심 내용 요약"
}

대화 내용:
${chatText}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    
    const resultText = response.text || "";
    // JSON cleanup in case of markdown wrapping
    const jsonStr = resultText.replace(/```json|```/g, "").trim();
    return JSON.parse(jsonStr) as { category: string, summary: string };
  } catch (error) {
    console.error("Analysis Error:", error);
    return null;
  }
}

export async function analyzeEmotion(text: string) {
  if (!API_KEY || text.length < 2) return null;

  const prompt = `
당신은 문장의 감정을 분석하는 감성 분석가입니다. 
다음 문장에서 느껴지는 주요 감정을 하나 선택하고, 그에 어울리는 이모지를 하나 골라주세요.

감정 카테고리: 슬픔, 분노, 불안, 지침, 기쁨, 평온

반드시 아래 JSON 형식으로만 답변하세요:
{
  "emotion": "감정 이름",
  "emoji": "이모지"
}

문장:
"${text}"
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    
    const resultText = response.text || "";
    const jsonStr = resultText.replace(/```json|```/g, "").trim();
    return JSON.parse(jsonStr) as { emotion: string, emoji: string };
  } catch (error) {
    return null;
  }
}
