
import React, { useState, useRef, useEffect } from 'react';
import Visualizer from './Visualizer';
import { AppState, ProcessingMethod } from '../types';

interface RecorderProps {
  onRecordingComplete: (audioBlob: Blob, duration: number, method: ProcessingMethod, nativeTranscript?: string) => void;
  setAppState: (state: AppState) => void;
}

const Recorder: React.FC<RecorderProps> = ({ onRecordingComplete, setAppState }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [method, setMethod] = useState<ProcessingMethod>(ProcessingMethod.DIRECT);
  const [language, setLanguage] = useState<'en-US' | 'zh-CN'>('en-US');
  
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [transcript, setTranscript] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      // Setup Native Transcription if selected
      if (method === ProcessingMethod.NATIVE) {
        setTranscript('');
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          // Set explicit language based on state
          recognition.lang = language;
          
          recognition.onresult = (event: any) => {
            let fullTranscript = '';
            for (let i = 0; i < event.results.length; i++) {
              fullTranscript += event.results[i][0].transcript;
            }
            setTranscript(fullTranscript);
          };
          
          recognition.onerror = (event: any) => {
            console.error("Speech recognition error", event.error);
          };
          
          recognition.start();
          recognitionRef.current = recognition;
        }
      }

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/mp4' });
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedUrl(url);
        const audio = new Audio(url);
        audio.onended = () => setIsPlaying(false);
        audioRef.current = audio;
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setAppState(AppState.RECORDING);
      setDuration(0);
      const startTime = Date.now();
      timerRef.current = window.setInterval(() => {
        setDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } catch (err) {
      alert("Microphone access denied. Please check your settings.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    }
  };

  const handleAnalyze = () => {
    if (recordedBlob) {
      onRecordingComplete(recordedBlob, duration, method, transcript);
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
        <button onClick={() => setAppState(AppState.HISTORY)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-ios-blue">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </button>
      </div>

      <div className="text-center space-y-2">
        <div className="text-7xl font-light tabular-nums text-white">
          {Math.floor(duration / 60).toString().padStart(2, '0')}:{(duration % 60).toString().padStart(2, '0')}
        </div>
        {isRecording && <div className="text-ios-red text-sm font-bold flex items-center justify-center gap-2 animate-pulse"><span className="w-2 h-2 bg-ios-red rounded-full"></span> RECORDING</div>}
      </div>

      <div className="w-full h-48 flex flex-col items-center justify-center overflow-hidden">
        {isRecording && method === ProcessingMethod.NATIVE ? (
          <div className="w-full text-center px-4">
            <p className="text-ios-blue text-sm font-medium animate-pulse mb-2">
              {language === 'en-US' ? 'Live Transcript:' : '实时转写:'}
            </p>
            <p className="text-ios-gray text-xs line-clamp-3 italic">"{transcript || (language === 'en-US' ? 'Listening...' : '正在聆听...')}"</p>
          </div>
        ) : (
          <Visualizer stream={streamRef.current} isRecording={isRecording} />
        )}
      </div>

      <div className="w-full space-y-4">
        {!isRecording && !hasRecording && (
          <>
            <div className="w-full bg-white/5 p-1 rounded-2xl flex items-center backdrop-blur-md border border-white/10">
              <button 
                onClick={() => setMethod(ProcessingMethod.DIRECT)}
                className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${method === ProcessingMethod.DIRECT ? 'bg-ios-blue text-white shadow-lg' : 'text-ios-gray hover:text-white'}`}
              >
                Direct (AI Audio)
              </button>
              <button 
                onClick={() => setMethod(ProcessingMethod.NATIVE)}
                className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${method === ProcessingMethod.NATIVE ? 'bg-ios-blue text-white shadow-lg' : 'text-ios-gray hover:text-white'}`}
              >
                Native (Local)
              </button>
            </div>

            {method === ProcessingMethod.NATIVE && (
              <div className="flex justify-center gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
                <button 
                  onClick={() => setLanguage('en-US')}
                  className={`px-4 py-2 rounded-full text-[10px] font-bold tracking-wider transition-all border ${language === 'en-US' ? 'bg-white/10 border-white/20 text-white' : 'border-transparent text-ios-gray'}`}
                >
                  ENGLISH
                </button>
                <button 
                  onClick={() => setLanguage('zh-CN')}
                  className={`px-4 py-2 rounded-full text-[10px] font-bold tracking-wider transition-all border ${language === 'zh-CN' ? 'bg-white/10 border-white/20 text-white' : 'border-transparent text-ios-gray'}`}
                >
                  中文 (MANDARIN)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="w-full flex items-center justify-center gap-8 mb-8">
        {hasRecording && (
          <button onClick={() => { setRecordedBlob(null); setDuration(0); setAppState(AppState.IDLE); setTranscript(''); }} className="w-14 h-14 rounded-full bg-ios-card border border-white/10 flex items-center justify-center text-ios-gray">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        )}

        <button
          onClick={hasRecording ? () => (isPlaying ? audioRef.current?.pause() : audioRef.current?.play()) : (isRecording ? stopRecording : startRecording)}
          className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${isRecording ? 'border-4 border-ios-gray' : hasRecording ? 'bg-ios-blue shadow-lg' : 'bg-ios-red shadow-xl'}`}
        >
          {isRecording ? <div className="w-8 h-8 bg-ios-red rounded-sm" /> : hasRecording ? (isPlaying ? <svg className="w-10 h-10 text-white fill-current" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> : <svg className="w-10 h-10 text-white fill-current ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>) : <div className="w-4 h-4 bg-white rounded-full" />}
        </button>

        {hasRecording && (
          <button onClick={handleAnalyze} className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center text-white shadow-lg">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default Recorder;
