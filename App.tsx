
import React, { useState, useCallback, useEffect } from 'react';
import { AppState, NoteData, ProcessingMethod, WhisperModel, LLMModel } from './types';
import Recorder from './components/Recorder';
import Processing from './components/Processing';
import ResultView from './components/ResultView';
import HistoryView from './components/HistoryView';
import { processAudioDirectly, transcribeAudio, analyzeTranscriptText } from './services/gemini';
import { transcribeWithWhisper } from './services/whisper';
import { analyzeTranscriptOffline } from './services/localLLM';

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [currentNote, setCurrentNote] = useState<NoteData | null>(null);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<NoteData[]>([]);
  const [processingStatus, setProcessingStatus] = useState<string>("Analyzing...");

  useEffect(() => {
    const saved = localStorage.getItem('memo_mind_history_v1');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('memo_mind_history_v1', JSON.stringify(history));
  }, [history]);

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        if (base64String) resolve(base64String);
        else reject(new Error("Failed to convert audio to base64"));
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleRecordingComplete = useCallback(async (
    audioBlob: Blob, 
    duration: number, 
    method: ProcessingMethod, 
    existingTranscript?: string,
    whisperModel?: WhisperModel,
    llmModel?: LLMModel
  ) => {
    const url = URL.createObjectURL(audioBlob);
    setCurrentAudioUrl(url);
    setAppState(AppState.PROCESSING);
    
    try {
      let finalNote: NoteData;
      const mimeType = audioBlob.type || 'audio/mp4';

      if (method === ProcessingMethod.WHISPER && whisperModel && llmModel) {
        let whisperText = existingTranscript || "";
        
        if (!whisperText.trim()) {
          setProcessingStatus("Running Local Speech AI...");
          whisperText = await transcribeWithWhisper(audioBlob, whisperModel);
        }
        
        try {
          setProcessingStatus("Generating Offline Summary...");
          const analysis = await analyzeTranscriptOffline(whisperText, llmModel, (p) => {
            setProcessingStatus(p.status);
          });
          finalNote = { ...analysis, id: crypto.randomUUID(), timestamp: Date.now(), duration, method, whisperModel, llmModel };
        } catch (llmError) {
          console.warn("Local LLM failed, falling back to Gemini:", llmError);
          setProcessingStatus("Local AI failed. Using Cloud AI...");
          const analysis = await analyzeTranscriptText(whisperText);
          finalNote = { ...analysis, id: crypto.randomUUID(), timestamp: Date.now(), duration, method, transcript: whisperText };
        }
      } 
      else if (method === ProcessingMethod.NATIVE) {
        setProcessingStatus("Generating summary...");
        let transcriptToUse = existingTranscript || "";
        
        if (!transcriptToUse.trim()) {
           setProcessingStatus("Native failed. Extracting via AI...");
           const base64Audio = await blobToBase64(audioBlob);
           transcriptToUse = await transcribeAudio(base64Audio, mimeType);
        }

        const analysis = await analyzeTranscriptText(transcriptToUse);
        finalNote = { ...analysis, id: crypto.randomUUID(), timestamp: Date.now(), duration, method };
      } else {
        setProcessingStatus("Uploading to Gemini...");
        const base64Audio = await blobToBase64(audioBlob);
        const result = await processAudioDirectly(base64Audio, mimeType);
        finalNote = { ...result, duration, method };
      }
      
      setCurrentNote(finalNote);
      setHistory(prev => [finalNote, ...prev]);
      setAppState(AppState.RESULT);
    } catch (error: any) {
      console.error("Processing Error:", error);
      alert(`Processing failed: ${error.message || "Connection issue"}`);
      setAppState(AppState.IDLE);
    }
    setProcessingStatus("Analyzing...");
  }, []);

  return (
    <div className="h-full w-full bg-ios-bg text-white overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-blue-900/10 to-transparent pointer-events-none"></div>
      <main className="h-full w-full relative z-10">
        {(appState === AppState.IDLE || appState === AppState.RECORDING) && (
          <Recorder onRecordingComplete={handleRecordingComplete} setAppState={setAppState} />
        )}
        
        {appState === AppState.PROCESSING && <Processing status={processingStatus} />}
        
        {appState === AppState.HISTORY && (
          <HistoryView 
            history={history} 
            onSelectNote={(n) => { setCurrentNote(n); setAppState(AppState.RESULT); }} 
            onBack={() => setAppState(AppState.IDLE)} 
            onDeleteNote={(id) => setHistory(h => h.filter(x => x.id !== id))}
            onUpdateHistory={setHistory}
          />
        )}
        
        {appState === AppState.RESULT && currentNote && (
          <ResultView 
            data={currentNote} 
            audioUrl={currentAudioUrl} 
            onBack={() => { setAppState(AppState.IDLE); setCurrentNote(null); }} 
          />
        )}
      </main>
    </div>
  );
}

export default App;
