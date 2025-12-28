
export enum ProcessingMethod {
  DIRECT = 'DIRECT',
  NATIVE = 'NATIVE' // Uses browser-native SpeechRecognition
}

export interface NoteData {
  id: string;
  timestamp: number;
  duration: number;
  topic: string;
  summary: string;
  transcript: string;
  keyPoints: string[];
  mood: string;
  actionItems: string[];
  method?: ProcessingMethod;
}

export interface AudioVisualizerProps {
  stream: MediaStream | null;
  isRecording: boolean;
}

export enum AppState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT',
  HISTORY = 'HISTORY',
}
