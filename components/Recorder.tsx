
import React, { useState, useRef, useEffect } from 'react';
import Visualizer from './Visualizer';
import { AppState, ProcessingMethod, WhisperModel, LLMModel } from '../types';
import { initWhisper, WhisperProgress, transcribeWithWhisper } from '../services/whisper';
import { initLocalLLM } from '../services/localLLM';

interface RecorderProps {
  onRecordingComplete: (
    audioBlob: Blob, 
    duration: number, 
    method: ProcessingMethod, 
    transcript?: string, 
    whisperModel?: WhisperModel, 
    llmModel?: LLMModel
  ) => void;
  setAppState: (state: AppState) => void;
}

const Recorder: React.FC<RecorderProps> = ({ onRecordingComplete, setAppState }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [method, setMethod] = useState<ProcessingMethod>(ProcessingMethod.DIRECT);
  const [language, setLanguage] = useState<'en-US' | 'zh-CN' | 'auto'>('auto');
  
  const [selectedWhisper, setSelectedWhisper] = useState<WhisperModel>('onnx-community/whisper-base');
  const [selectedLLM, setSelectedLLM] = useState<LLMModel>('onnx-community/SmolLM2-135M-Instruct');
  const [showLocalConfig, setShowLocalConfig] = useState(false);

  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [transcript, setTranscript] = useState('');
  
  const [whisperLoading, setWhisperLoading] = useState<WhisperProgress | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const handleWhisperSelect = async () => {
    setMethod(ProcessingMethod.WHISPER);
    setShowLocalConfig(true);
  };

  const startLocalAIEngine = async () => {
    try {
      setWhisperLoading({ status: 'Connecting Local Engine...' });
      await initWhisper(selectedWhisper, (p) => setWhisperLoading(p));
      await initLocalLLM(selectedLLM, (p) => setWhisperLoading({ status: p.status, progress: p.progress }));
      setWhisperLoading(null);
      setShowLocalConfig(false);
    } catch (e: any) {
      console.error("Local engine init failed", e);
      setWhisperLoading({ status: e.message || 'Failed to load AI' });
      setTimeout(() => setWhisperLoading(null), 3000);
    }
  };

  const startRecording = async () => {
    try {
      setTranscript('');
      setTranscriptionError(null);
      setRecordedBlob(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const mimeType = MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : 'audio/webm';
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      if (method === ProcessingMethod.NATIVE) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = language === 'auto' ? 'en-US' : language;
          recognition.onresult = (event: any) => {
            let fullTranscript = '';
            for (let i = 0; i < event.results.length; i++) {
              fullTranscript += event.results[i][0].transcript;
            }
            setTranscript(fullTranscript);
          };
          recognition.start();
          recognitionRef.current = recognition;
        }
      }

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mediaRecorder.mimeType });
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedUrl(url);
        
        const audio = new Audio(url);
        audio.onended = () => setIsPlaying(false);
        audioRef.current = audio;
        
        if (method === ProcessingMethod.WHISPER) {
          setIsTranscribing(true);
          try {
            const whisperLang = language === 'auto' ? undefined : (language === 'zh-CN' ? 'zh' : 'en');
            const text = await transcribeWithWhisper(blob, selectedWhisper, whisperLang);
            setTranscript(text);
          } catch (e: any) {
            setTranscriptionError(e.message || "Local processing failed.");
          } finally {
            setIsTranscribing(false);
          }
        }

        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setAppState(AppState.RECORDING);
      setDuration(0);
      const startTime = Date.now();
      timerRef.current = window.setInterval(() => {
        setDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } catch (err: any) {
      alert(`Microphone error: ${err.message || "Access denied"}`);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) recognitionRef.current.stop();
    }
  };

  const handleAnalyze = () => {
    if (recordedBlob) {
      onRecordingComplete(recordedBlob, duration, method, transcript, selectedWhisper, selectedLLM);
    }
  };

  const hasRecording = !isRecording && recordedBlob !== null;

  return (
    <div className="flex flex-col items-center justify-between h-full py-12 w-full max-w-md mx-auto relative z-10 px-6">
      <div className="w-full flex justify-between items-center mt-4">
        <div className="w-10"></div>
        <h2 className="text-ios-gray text-xs uppercase tracking-[0.2em] font-bold">
          {hasRecording ? 'Review Memo' : 'Voice Assistant'}
        </h2>
        <button onClick={() => setAppState(AppState.HISTORY)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-ios-blue active:bg-white/10 transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </button>
      </div>

      <div className="text-center space-y-2">
        <div className="text-7xl font-light tabular-nums text-white">
          {Math.floor(duration / 60).toString().padStart(2, '0')}:{(duration % 60).toString().padStart(2, '0')}
        </div>
        {isRecording && <div className="text-ios-red text-sm font-bold flex items-center justify-center gap-2 animate-pulse"><span className="w-2 h-2 bg-ios-red rounded-full"></span> RECORDING</div>}
        {isTranscribing && <div className="text-ios-blue text-sm font-bold flex items-center justify-center gap-2 animate-pulse uppercase tracking-widest">Local AI Transcribing...</div>}
      </div>

      <div className="w-full h-48 flex flex-col items-center justify-center overflow-hidden">
        {hasRecording ? (
          <div className="w-full max-h-40 overflow-y-auto no-scrollbar bg-white/5 rounded-2xl p-4 border border-white/5 text-center animate-in fade-in duration-500">
            <p className="text-[10px] uppercase font-bold text-ios-gray tracking-widest mb-2">Transcript preview</p>
            {transcriptionError ? (
              <p className="text-xs text-ios-red font-bold">{transcriptionError}</p>
            ) : (
              <p className="text-sm text-gray-300 italic leading-relaxed">
                {transcript || (isTranscribing ? "Processing..." : "No speech detected.")}
              </p>
            )}
          </div>
        ) : isRecording && method === ProcessingMethod.NATIVE ? (
          <div className="w-full text-center px-4">
            <p className="text-ios-blue text-sm font-medium animate-pulse mb-2">Live Transcript:</p>
            <p className="text-ios-gray text-xs line-clamp-3 italic">"{transcript || 'Listening...'}"</p>
          </div>
        ) : (
          <Visualizer stream={streamRef.current} isRecording={isRecording} />
        )}
      </div>

      <div className="w-full space-y-4">
        {!isRecording && !hasRecording && (
          <>
            <div className="flex justify-center gap-4 mb-2">
              <button onClick={() => setLanguage('auto')} className={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${language === 'auto' ? 'bg-ios-blue/20 border-ios-blue text-ios-blue' : 'border-white/10 text-ios-gray'}`}>Auto-detect</button>
              <button onClick={() => setLanguage('en-US')} className={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${language === 'en-US' ? 'bg-ios-blue/20 border-ios-blue text-ios-blue' : 'border-white/10 text-ios-gray'}`}>English</button>
              <button onClick={() => setLanguage('zh-CN')} className={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${language === 'zh-CN' ? 'bg-ios-blue/20 border-ios-blue text-ios-blue' : 'border-white/10 text-ios-gray'}`}>中文</button>
            </div>

            <div className="w-full bg-white/5 p-1 rounded-2xl flex items-center backdrop-blur-md border border-white/10">
              <button onClick={() => { setMethod(ProcessingMethod.DIRECT); setShowLocalConfig(false); }} className={`flex-1 py-3 rounded-xl text-[10px] font-bold transition-all ${method === ProcessingMethod.DIRECT ? 'bg-ios-blue text-white shadow-lg' : 'text-ios-gray hover:text-white'}`}>Cloud AI</button>
              <button onClick={handleWhisperSelect} className={`flex-1 py-3 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center gap-1 ${method === ProcessingMethod.WHISPER ? 'bg-ios-blue text-white shadow-lg' : 'text-ios-gray hover:text-white'}`}>Local Pro</button>
              <button onClick={() => { setMethod(ProcessingMethod.NATIVE); setShowLocalConfig(false); }} className={`flex-1 py-3 rounded-xl text-[10px] font-bold transition-all ${method === ProcessingMethod.NATIVE ? 'bg-ios-blue text-white shadow-lg' : 'text-ios-gray hover:text-white'}`}>Native</button>
            </div>

            {showLocalConfig && method === ProcessingMethod.WHISPER && (
              <div className="bg-ios-card/80 p-5 rounded-[2rem] border border-ios-blue/30 space-y-4 animate-in slide-in-from-bottom-2 fade-in">
                <div className="space-y-3">
                  <div>
                    <p className="text-[10px] font-bold text-ios-gray uppercase mb-2 ml-1">Speech Model</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => setSelectedWhisper('onnx-community/whisper-tiny')} className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${selectedWhisper === 'onnx-community/whisper-tiny' ? 'bg-ios-blue border-ios-blue text-white' : 'border-white/10 text-ios-gray'}`}>Whisper Tiny (Fast)</button>
                      <button onClick={() => setSelectedWhisper('onnx-community/whisper-base')} className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${selectedWhisper === 'onnx-community/whisper-base' ? 'bg-ios-blue border-ios-blue text-white' : 'border-white/10 text-ios-gray'}`}>Whisper Base (Pro)</button>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-ios-gray uppercase mb-2 ml-1">Summary Model</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => setSelectedLLM('onnx-community/SmolLM2-135M-Instruct')} className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${selectedLLM === 'onnx-community/SmolLM2-135M-Instruct' ? 'bg-ios-blue border-ios-blue text-white' : 'border-white/10 text-ios-gray'}`}>SmolLM2 (Fast)</button>
                      <button onClick={() => setSelectedLLM('onnx-community/Qwen2.5-0.5B-Instruct')} className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${selectedLLM === 'onnx-community/Qwen2.5-0.5B-Instruct' ? 'bg-ios-blue border-ios-blue text-white' : 'border-white/10 text-ios-gray'}`}>Qwen 0.5B (High Quality)</button>
                    </div>
                  </div>
                </div>
                <button onClick={startLocalAIEngine} className="w-full bg-white/10 hover:bg-white/20 text-white text-[10px] font-black py-3 rounded-xl uppercase tracking-widest transition-all">Ready to Record</button>
              </div>
            )}

            {whisperLoading && (
              <div className="text-center animate-in fade-in duration-300">
                <p className="text-ios-blue text-[10px] font-bold uppercase tracking-wider mb-1">{whisperLoading.status}</p>
                {whisperLoading.progress !== undefined && (
                  <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-ios-blue transition-all duration-300" style={{ width: `${whisperLoading.progress * 100}%` }} />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="w-full flex items-center justify-center gap-8 mb-8">
        {hasRecording && (
          <button onClick={() => { setRecordedBlob(null); setDuration(0); setAppState(AppState.IDLE); setTranscript(''); setTranscriptionError(null); }} className={`w-14 h-14 rounded-full bg-ios-card border border-white/10 flex items-center justify-center text-ios-gray active:scale-90`}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        )}

        <button
          disabled={isTranscribing || showLocalConfig}
          onClick={hasRecording ? () => (isPlaying ? audioRef.current?.pause() : audioRef.current?.play()) : (isRecording ? stopRecording : startRecording)}
          className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${isRecording ? 'border-4 border-ios-gray' : hasRecording ? 'bg-ios-blue shadow-lg' : 'bg-ios-red shadow-xl'} ${isTranscribing || showLocalConfig ? 'opacity-20 scale-90' : 'active:scale-95'}`}
        >
          {isRecording ? <div className="w-8 h-8 bg-ios-red rounded-sm" /> : hasRecording ? (isPlaying ? <svg className="w-10 h-10 text-white fill-current" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> : <svg className="w-10 h-10 text-white fill-current ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>) : <div className="w-4 h-4 bg-white rounded-full" />}
        </button>

        {hasRecording && (
          <button onClick={handleAnalyze} className={`w-14 h-14 rounded-full bg-green-500 flex items-center justify-center text-white shadow-lg active:scale-90`}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default Recorder;
