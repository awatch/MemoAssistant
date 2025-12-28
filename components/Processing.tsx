import React from 'react';

interface ProcessingProps {
  status?: string;
}

const Processing: React.FC<ProcessingProps> = ({ status = "Analyzing..." }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-ios-bg">
      <div className="relative w-24 h-24 mb-10">
        <div className="absolute inset-0 border-4 border-white/5 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-t-ios-blue border-transparent rounded-full animate-spin"></div>
      </div>
      <h2 className="text-2xl font-bold text-white tracking-tight animate-pulse">{status}</h2>
      <p className="mt-4 text-ios-gray text-center max-w-[250px] text-sm leading-relaxed">
        Our AI models are listening and organizing your conversation data.
      </p>
    </div>
  );
};

export default Processing;
