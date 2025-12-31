
import React from 'react';

interface KeySetupViewProps {
  onComplete: () => void;
}

const KeySetupView: React.FC<KeySetupViewProps> = ({ onComplete }) => {
  const handleConnectKey = async () => {
    try {
      // Trigger the official AI Studio key selection dialog
      // This allows the user to fill in their key securely
      if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
      }
      // Per platform rules: Proceed after triggering assignment
      onComplete();
    } catch (error) {
      console.error("Failed to open key selection:", error);
      onComplete();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen w-full px-6 bg-ios-bg">
      <div className="w-full max-w-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-ios-blue rounded-[2.5rem] mx-auto flex items-center justify-center shadow-2xl shadow-ios-blue/20">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Gemini AI Setup</h1>
          <p className="text-ios-gray text-sm leading-relaxed px-4">
            Assign your Gemini API key to enable intelligent conversation analysis and key point extraction.
          </p>
        </div>

        <div className="bg-ios-card/50 backdrop-blur-2xl p-8 rounded-[2rem] border border-white/10 shadow-2xl space-y-6">
          <div className="space-y-4">
            <div className="p-4 bg-white/5 rounded-xl border border-white/10 text-center">
              <p className="text-[10px] uppercase font-bold text-ios-blue tracking-[0.2em] mb-1">Status</p>
              <p className="text-white text-sm font-semibold italic">Key Assignment Required</p>
            </div>
            
            <button
              onClick={handleConnectKey}
              className="w-full bg-ios-blue text-white font-bold py-4 rounded-xl shadow-lg shadow-ios-blue/30 active:scale-[0.98] transition-transform flex items-center justify-center gap-3"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Assign Gemini Key
            </button>
          </div>

          <div className="pt-4 border-t border-white/5">
            <a 
              href="https://ai.google.dev/gemini-api/docs/billing" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block text-center text-[11px] font-semibold text-ios-blue hover:underline"
            >
              API Key Management Documentation
            </a>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 opacity-40">
          <div className="h-px w-8 bg-white/20"></div>
          <span className="text-[10px] uppercase tracking-[0.2em] text-white">Secure Configuration</span>
          <div className="h-px w-8 bg-white/20"></div>
        </div>
      </div>
    </div>
  );
};

export default KeySetupView;
