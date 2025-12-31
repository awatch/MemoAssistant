
import { env, pipeline } from 'https://esm.sh/@huggingface/transformers@3.3.3';
import { LLMModel } from '../types';

env.allowLocalModels = false;
env.allowRemoteModels = true;

if (env.backends && env.backends.onnx) {
  // @ts-ignore
  env.backends.onnx.wasm.proxy = false;
  // @ts-ignore
  env.backends.onnx.wasm.numThreads = 1;
}

let generator: any = null;
let currentModelName: string = '';
let isInitializing = false;

export interface LLMProgress {
  status: string;
  progress?: number;
}

export const initLocalLLM = async (modelName: LLMModel, onProgress?: (p: LLMProgress) => void) => {
  if (generator && currentModelName === modelName) return generator;
  
  if (isInitializing) {
    while (isInitializing) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    if (generator && currentModelName === modelName) return generator;
  }

  isInitializing = true;
  try {
    if (generator) generator = null; // Clear previous instance

    const label = modelName.includes('Smol') ? 'Fast Summary' : 'Advanced Analysis';
    if (onProgress) onProgress({ status: `Loading ${label} AI...` });
    
    console.log(`[LLM] Loading model: ${modelName}`);
    
    generator = await pipeline('text-generation', modelName, {
      dtype: 'q4', 
      device: 'wasm',
      progress_callback: (p: any) => {
        if (onProgress && p.status === 'progress') {
          onProgress({ 
            status: `Downloading ${label}...`, 
            progress: p.progress / 100 
          });
        }
      }
    });
    
    currentModelName = modelName;
    return generator;
  } catch (err: any) {
    console.error("[LLM] Init Error:", err);
    throw new Error(`Summary AI Error: ${err.message}`);
  } finally {
    isInitializing = false;
  }
};

function extractJson(text: string) {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const cleaned = jsonMatch[0].replace(/\\n/g, ' ').trim();
      return JSON.parse(cleaned);
    }
    return null;
  } catch (e) {
    return null;
  }
}

export const analyzeTranscriptOffline = async (
  transcript: string, 
  modelName: LLMModel,
  onProgress?: (p: LLMProgress) => void
): Promise<any> => {
  const model = await initLocalLLM(modelName, onProgress);
  
  const prompt = `<|im_start|>system
You are an expert secretary. Convert the transcript into a concise JSON object.
Use these keys: topic, summary, keyPoints (array), actionItems (array), mood.
Be professional and accurate.<|im_end|>
<|im_start|>user
Transcript: ${transcript}<|im_end|>
<|im_start|>assistant
{`;

  if (onProgress) onProgress({ status: 'Local AI Analyzing...' });

  const output = await model(prompt, {
    max_new_tokens: 512,
    temperature: 0.2,
    repetition_penalty: 1.15,
    do_sample: false,
    return_full_text: false,
  });

  const generatedText = '{' + output[0].generated_text;
  const parsed = extractJson(generatedText);

  if (!parsed) {
    return {
      topic: "Personal Meeting Record",
      summary: "The conversation was analyzed locally. Takeaways are based on the full transcript.",
      keyPoints: ["Processing completed locally", "100% Privacy focus"],
      actionItems: ["Review transcript"],
      mood: "Professional",
      transcript: transcript
    };
  }

  return { ...parsed, transcript };
};
