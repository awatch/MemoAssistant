
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { NoteData } from '../types';

// The API key must be provided via process.env.API_KEY
const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey === 'undefined') {
    throw new Error("API_KEY is missing. Please ensure it is configured in your environment.");
  }
  return new GoogleGenAI({ apiKey });
};

const noteSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    topic: {
      type: Type.STRING,
      description: "A short, catchy title for the conversation.",
    },
    summary: {
      type: Type.STRING,
      description: "A concise summary of what was discussed (max 3 sentences).",
    },
    transcript: {
      type: Type.STRING,
      description: "A complete word-for-word transcript of the conversation audio.",
    },
    keyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "A list of the most important facts or takeaways.",
    },
    actionItems: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Specific tasks or follow-ups mentioned.",
    },
    mood: {
      type: Type.STRING,
      description: "The overall tone (e.g., Professional, Casual, Tense, Excited).",
    },
  },
  required: ["topic", "summary", "transcript", "keyPoints", "mood", "actionItems"],
};

export const transcribeAudio = async (base64Audio: string, mimeType: string): Promise<string> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { mimeType, data: base64Audio } },
        { text: "Transcribe this audio file word-for-word. Return only the transcript text." },
      ],
    },
  });
  return response.text || "";
};

export const analyzeTranscriptText = async (transcript: string): Promise<any> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following transcript and extract structured information. 
    Transcript:
    ${transcript}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: noteSchema,
    },
  });
  
  const text = response.text;
  if (!text) throw new Error("AI returned an empty response.");
  return JSON.parse(text);
};

export const processAudioDirectly = async (base64Audio: string, mimeType: string): Promise<NoteData> => {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Audio } },
          { text: "Analyze this conversation. Extract: transcript, key points, summary, action items, and mood. Format as JSON." },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: noteSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("AI returned an empty response.");

    const data = JSON.parse(text);
    return {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      duration: 0,
      ...data,
    };
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Unknown AI processing error");
  }
};
