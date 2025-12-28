import React, { useEffect, useRef } from 'react';
import { AudioVisualizerProps } from '../types';

const Visualizer: React.FC<AudioVisualizerProps> = ({ stream, isRecording }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const contextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!stream || !isRecording || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Setup Audio Context
    if (!contextRef.current) {
      contextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioContext = contextRef.current;

    // Handle potential null contextRef (though initialized above)
    if (!audioContext) return;
    
    // Resume context if suspended (browser policy)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    analyserRef.current = analyser;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, width, height);

      // Draw mirrored bars from center
      const barWidth = (width / bufferLength) * 2.5;
      let x = 0;

      // Create gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#FF3B30'); // iOS Red
      gradient.addColorStop(1, '#FF9F0A'); // iOS Orange

      ctx.fillStyle = gradient;

      // We only draw the lower half of frequencies (bass/voice usually) for better aesthetic
      for (let i = 0; i < bufferLength; i++) {
        // Smooth out the movement
        const barHeight = (dataArray[i] / 255) * height * 0.8;
        
        // Draw centered
        const y = (height - barHeight) / 2;

        // Rounded caps aesthetic
        ctx.beginPath();
        ctx.roundRect(width/2 + x, y, barWidth - 2, barHeight, 5);
        ctx.roundRect(width/2 - x - barWidth, y, barWidth - 2, barHeight, 5);
        ctx.fill();

        x += barWidth;
        
        if (x > width / 2) break;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      source.disconnect();
    };
  }, [stream, isRecording]);

  // Reset canvas when not recording
  useEffect(() => {
    if (!isRecording && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw a flat line
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height / 2);
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();
      }
    }
  }, [isRecording]);

  return (
    <canvas 
      ref={canvasRef} 
      width={window.innerWidth} 
      height={200} 
      className="w-full h-48 pointer-events-none"
    />
  );
};

export default Visualizer;