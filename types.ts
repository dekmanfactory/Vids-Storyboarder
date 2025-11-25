export enum VoiceType {
  Zephyr = 'Zephyr', // Female-sounding
  Fenrir = 'Fenrir', // Male-sounding
}

export interface Scene {
  sceneNumber: number;
  timeRange: string;
  script: string; // The text for narration
  subtitles: string; // Text for on-screen subtitles
  visualDescription: string; // AI Director's prompt
  audioData?: string; // Base64 audio data
  audioMimeType?: string;
  isGeneratingAudio?: boolean;
}

export interface FileData {
  name: string; // Added file name
  data: string; // base64 string or raw text depending on usage
  mimeType: string;
}

export interface AppState {
  files: FileData[]; // Changed from single fileData to array
  scenes: Scene[];
  selectedVoice: VoiceType;
  isAnalyzing: boolean;
}

export const INITIAL_STATE: AppState = {
  files: [],
  scenes: [],
  selectedVoice: VoiceType.Zephyr,
  isAnalyzing: false,
};