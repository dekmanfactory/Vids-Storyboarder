import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Scene, VoiceType, FileData } from "../types";

// Initialize Gemini Client
// CRITICAL: process.env.API_KEY is injected by the environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SCENE_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      timeRange: { type: Type.STRING, description: "Time duration e.g., 00:00~00:15" },
      script: { type: Type.STRING, description: "The narration text for this scene." },
      subtitles: { type: Type.STRING, description: "Short, punchy subtitles for the screen." },
      visualDescription: { type: Type.STRING, description: "Detailed visual description for video generation. MUST start with source reference like [Slide X] if applicable. MUST be in KOREAN." },
    },
    required: ["timeRange", "script", "subtitles", "visualDescription"],
  },
};

export const analyzeScriptWithGemini = async (files: FileData[]): Promise<Omit<Scene, 'sceneNumber' | 'isGeneratingAudio'>[]> => {
  try {
    const promptText = `
      You are an expert AI Video Director. Analyze the provided content files (scripts, chapters, or presentations) and break them down into a comprehensive video storyboard.
      
      Requirements:
      1. Analyze ALL provided files as a single coherent project.
      2. Split the content into logical scenes based on topic changes or visual flow.
      3. For each scene, estimate the time range (MM:SS~MM:SS).
      4. 'script': The exact text to be spoken by the narrator.
      5. 'subtitles': Summarized text for on-screen overlay (Korean).
      6. 'visualDescription': A detailed prompt for an AI video generator describing the scene, camera angle, and mood. **This field MUST be written in KOREAN (한국어).**
      7. **CRITICAL**: If the source content comes from a presentation (PPTX) or document (PDF), you MUST prefix the 'visualDescription' with the specific slide or page number (e.g., "[Slide 3] Close up of...", "[Page 12] Diagram of...").

      Output in Korean.
    `;

    const parts: any[] = [{ text: promptText }];

    // Iterate over files and create parts
    files.forEach(file => {
      if (file.mimeType === 'text/plain') {
        parts.push({
          text: `\n\n--- Start of File: ${file.name} ---\n${file.data}\n--- End of File: ${file.name} ---\n`
        });
      } else {
        // Binary (PDF/PPTX)
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: file.data
          }
        });
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: SCENE_SCHEMA,
      },
    });

    const rawJson = response.text;
    if (!rawJson) throw new Error("No data returned from Gemini");

    const parsedData = JSON.parse(rawJson);
    return parsedData;
  } catch (error) {
    console.error("Error analyzing script:", error);
    throw error;
  }
};

export const generateSceneAudio = async (text: string, voice: VoiceType): Promise<{ data: string; mimeType: string }> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voice,
            },
          },
        },
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    if (part?.inlineData?.data) {
      return {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType || "audio/wav",
      };
    }

    throw new Error("No audio data generated");
  } catch (error) {
    console.error("Error generating audio:", error);
    throw error;
  }
};