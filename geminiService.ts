
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const getCommentary = async (score: number, status: 'crash' | 'milestone' | 'start') => {
  try {
    const prompt = status === 'crash' 
      ? `The player just crashed in a retro car racing game with a score of ${score}. Give a short, witty, slightly snarky one-sentence comment (max 15 words) about their driving skills.`
      : status === 'milestone'
      ? `The player reached a score of ${score} in a retro car racer. Give a short, encouraging but cool one-sentence comment (max 15 words).`
      : "The game is starting. Give a very short (max 10 words) hype sentence for a retro car racer.";

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.8,
        topP: 0.9,
      }
    });

    return response.text.trim();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return status === 'crash' ? "Ouch! That's gotta hurt." : "Let's roll!";
  }
};
