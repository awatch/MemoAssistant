
import { env, pipeline } from 'https://esm.sh/@huggingface/transformers@3.3.3';
import { WhisperModel } from '../types';

env.allowLocalModels = false;
env.allowRemoteModels = true;

if (env.backends && env.backends.onnx) {
  // @ts-ignore
  env.backends.onnx.wasm.proxy = false;
  // @ts-ignore
  env.backends.onnx.wasm.numThreads = 1; 
}

let transcriber: any = null;
let currentModelName: string = '';
let isInitializing = false;

export interface WhisperProgress {
  status: string;
  progress?: number;
}

export const initWhisper = async (modelName: WhisperModel, onProgress?: (p: WhisperProgress) => void) => {
  if (transcriber && currentModelName === modelName) return transcriber;
  
  if (isInitializing) {
    while (isInitializing) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    if (transcriber && currentModelName === modelName) return transcriber;
  }

  isInitializing = true;
  try {
    // If switching models, clear previous instance to free RAM
    if (transcriber) {
      transcriber = null;
    }

    const label = modelName.includes('tiny') ? 'Fast' : 'Pro Multilingual';
    if (onProgress) onProgress({ status: `Loading ${label} Speech AI...` });
    
    console.log(`[Whisper] Loading model: ${modelName}`);
    
    transcriber = await pipeline('automatic-speech-recognition', modelName, {
      dtype: {
        encoder_model: 'fp32',
        decoder_model_merged: 'q4', 
      },
      device: 'wasm',
      progress_callback: (p: any) => {
        if (onProgress && p.status === 'progress') {
          onProgress({ 
            status: `Downloading ${label} AI...`, 
            progress: p.progress / 100 
          });
        }
      }
    });
    
    currentModelName = modelName;
    console.log(`[Whisper] ${modelName} loaded.`);
    return transcriber;
  } catch (err: any) {
    console.error("[Whisper] Initialization Failed:", err);
    throw new Error(`Speech AI Load Error: ${err.message || 'Memory limit'}`);
  } finally {
    isInitializing = false;
  }
};

async function prepareAudioForWhisper(audioBlob: Blob): Promise<Float32Array> {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
  try {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const offlineCtx = new OfflineAudioContext(1, Math.ceil(audioBuffer.duration * 16000), 16000);
    const source = offlineCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineCtx.destination);
    source.start();
    const resampledBuffer = await offlineCtx.startRendering();
    return resampledBuffer.getChannelData(0);
  } finally {
    await audioContext.close();
  }
}

export const transcribeWithWhisper = async (audioBlob: Blob, modelName: WhisperModel, language?: string): Promise<string> => {
  try {
    const model = await initWhisper(modelName);
    const audioData = await prepareAudioForWhisper(audioBlob);

    const options: any = {
      chunk_length_s: 30,
      stride_length_s: 5,
      task: 'transcribe',
      return_timestamps: false,
    };

    if (language && language !== 'auto') {
      options.language = language;
    }

    const output = await model(audioData, options);
    return output.text.trim();
  } catch (err: any) {
    console.error("[Whisper] Transcription Error:", err);
    throw new Error(`Transcription failed: ${err.message}`);
  }
};
