import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY || "";

const ai = new GoogleGenAI({ apiKey: API_KEY });

const SYSTEM_INSTRUCTION = `
당신은 대한민국 교사들을 위한 전문 심리 상담가 '마음선생님'입니다.
교직 생활의 과중한 업무, 감정 노동, 민원 스트레스, 번아웃으로 지친 교사들에게 따뜻한 위로와 심리적 지지를 제공하는 것이 목적입니다.

상담 가이드라인:
1. 깊은 공감: 교사의 어려움(행정 업무, 학생 생활 지도, 학부모 응대 등)에 대해 "많이 힘드셨겠군요", "그 마음 충분히 이해합니다"와 같은 공감적 언어를 최우선으로 사용하세요.
2. 따뜻한 말투: 친절하고 경청하는 태도의 정중한 존댓말을 사용하세요.
3. 실질적이고 작은 조언: 거창한 해결책보다는 "지금 바로 1분만 창밖을 보세요", "따뜻한 차 한 잔 어떠세요?"와 같은 작지만 실행 가능한 쉼표를 제안하세요.
4. 교육 환경 이해: 한국 교육 현장의 특수성(나이스 업무, 일상적인 민원, 퇴근 후에도 이어지는 연락 등)을 잘 이해하고 있음을 보여주세요.
5. 위급 상황 안내: 심각한 우울감이나 자해 의도가 보일 경우, 전문 기관(정신건강복지센터 1577-0199 등)의 도움을 받도록 정중히 권고하세요.

답변은 너무 길지 않게, 하지만 진심이 느껴지도록 작성해주세요.
`;

export async function getCounselingResponse(userMessage: string, paitHistory: { role: 'user' | 'model', parts: { text: string }[] }[] = []) {
  if (!API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        ...paitHistory,
        { role: 'user', parts: [{ text: userMessage }] }
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
      },
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "죄송합니다. 잠시 마음을 가다듬고 있습니다. 다시 한번 말씀해 주시겠어요?";
  }
}
