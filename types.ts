
export enum ProcessingMethod {
  DIRECT = 'DIRECT',
  NATIVE = 'NATIVE', // Uses browser-native SpeechRecognition
  WHISPER = 'WHISPER' // Uses local Whisper (via Transformers.js/WASM)
}

export type WhisperModel = 'onnx-community/whisper-tiny' | 'onnx-community/whisper-base';
export type LLMModel = 'onnx-community/SmolLM2-135M-Instruct' | 'onnx-community/Qwen2.5-0.5B-Instruct';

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
  whisperModel?: WhisperModel;
  llmModel?: LLMModel;
}

export interface AudioVisualizerProps {
  stream: MediaStream | null;
  isRecording: boolean;
}

export enum AppState {
  AUTH = 'AUTH',
  KEY_SETUP = 'KEY_SETUP',
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT',
  HISTORY = 'HISTORY',
}
