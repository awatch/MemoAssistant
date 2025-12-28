import { GoogleGenAI, Type, Schema } from "@google/genai";
import { NoteData } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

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
      description: "The overall tone of the conversation (e.g., Professional, Casual, Tense, Excited).",
    },
  },
  required: ["topic", "summary", "transcript", "keyPoints", "mood", "actionItems"],
};

/**
 * Step 1 for Two-Step: Just get the transcript
 */
export const transcribeAudio = async (base64Audio: string, mimeType: string): Promise<string> => {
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

/**
 * Step 2 for Two-Step: Analyze the text transcript
 */
export const analyzeTranscriptText = async (transcript: string): Promise<any> => {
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
  if (!text) throw new Error("No response from Gemini");
  return JSON.parse(text);
};

/**
 * Direct Multimodal Analysis
 */
export const processAudioDirectly = async (base64Audio: string, mimeType: string): Promise<NoteData> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Audio } },
          { text: "You are an expert personal assistant. Listen to this conversation recording. Analyze it and extract a full transcript, key points, a summary, any action items, and the overall mood. Format the output strictly as JSON." },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: noteSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    const data = JSON.parse(text);
    return {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      duration: 0, // Set by caller
      ...data,
    };
  } catch (error) {
    console.error("Error processing audio directly:", error);
    throw error;
  }
};
