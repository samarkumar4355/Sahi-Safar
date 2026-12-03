import { useState, useEffect, useRef } from 'react';

export const useAudioWaveform = (isActive: boolean) => {
  const [waveformLevels, setWaveformLevels] = useState<number[]>([0.2, 0.4, 0.6, 0.4, 0.2]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isActive) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setWaveformLevels([0.2, 0.4, 0.6, 0.4, 0.2]);
      return;
    }

    let isCancelled = false;

    const setupAudio = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (isCancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        analyserRef.current = analyser;

        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateLevels = () => {
          if (!analyserRef.current || isCancelled) return;
          analyserRef.current.getByteFrequencyData(dataArray);

          // Sample 5 distinct frequency bands
          const bands = [dataArray[1], dataArray[3], dataArray[5], dataArray[7], dataArray[9]];
          const normalized = bands.map((val) => Math.max(0.15, Math.min(1.0, val / 180)));
          setWaveformLevels(normalized);

          animFrameRef.current = requestAnimationFrame(updateLevels);
        };

        updateLevels();
      } catch (err) {
        // Fallback to organic pulsing simulation if mic hardware is blocked
        const simulate = () => {
          if (isCancelled) return;
          const time = Date.now() / 200;
          const sim = [
            0.2 + 0.5 * Math.abs(Math.sin(time)),
            0.3 + 0.6 * Math.abs(Math.cos(time * 1.2)),
            0.4 + 0.6 * Math.abs(Math.sin(time * 1.5)),
            0.3 + 0.6 * Math.abs(Math.cos(time * 1.1)),
            0.2 + 0.5 * Math.abs(Math.sin(time * 0.8)),
          ];
          setWaveformLevels(sim);
          animFrameRef.current = requestAnimationFrame(simulate);
        };
        simulate();
      }
    };

    setupAudio();

    return () => {
      isCancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [isActive]);

  return waveformLevels;
};
