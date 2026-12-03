import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Camera, Upload, CheckCircle2, AlertCircle, Volume2, Sparkles } from 'lucide-react';
import { uploadVisionImage } from '../services/api';
import { VisionResult } from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';

interface VisionModalProps {
  onClose: () => void;
  onSpeak: (text: string) => void;
}

export const VisionModal: React.FC<VisionModalProps> = ({ onClose, onSpeak }) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [visionResult, setVisionResult] = useState<VisionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setVisionResult(null);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result as string;
      setImagePreview(base64Data);

      // Extract raw base64 string
      const rawBase64 = base64Data.split(',')[1] || base64Data;
      const mimeType = file.type || 'image/jpeg';

      setIsScanning(true);
      try {
        const result = await uploadVisionImage(rawBase64, mimeType);
        setVisionResult(result);
        if (result.saathi_explanation) {
          onSpeak(result.saathi_explanation);
        }
      } catch (err: any) {
        setError(err.message || 'Vision verification failed.');
      } finally {
        setIsScanning(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const loadSampleSign = async () => {
    // Demo fixture for quick evaluation
    setIsScanning(true);
    setError(null);
    setImagePreview('/sample_bus_sign.png');
    setTimeout(async () => {
      try {
        const res = await uploadVisionImage(
          'sample_sign_base64',
          'image/png',
          'Does bus 534 go to Nehru Place?'
        );
        setVisionResult(res);
        if (res.saathi_explanation) {
          onSpeak(res.saathi_explanation);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsScanning(false);
      }
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg bg-cream rounded-4xl p-6 shadow-2xl border-4 border-sunshine relative flex flex-col max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-sunshine/40 mb-4">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-full bg-sunshine text-navy">
              <Camera className="w-5 h-5 text-coral" />
            </span>
            <div>
              <h3 className="font-display font-extrabold text-lg text-navy">Point & Ask (Gemma Vision)</h3>
              <p className="text-xs text-navy/70">Snap a bus stop board, metro sign, or route chart</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-white hover:bg-coral/20 text-navy transition-all border border-sunshine/40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Upload or Capture Area */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {!imagePreview ? (
          <div className="flex flex-col items-center justify-center border-2 border-dashed border-sunshine rounded-3xl p-8 bg-white/70 text-center my-4">
            <Camera className="w-12 h-12 text-sunshine mb-3 animate-bounce" />
            <h4 className="font-display font-bold text-base text-navy mb-1">Upload or Snap Transit Sign</h4>
            <p className="text-xs text-navy/70 max-w-xs mb-4">
              Gemma 4 Multimodal will extract the text, and Saathi will verify routes against official Delhi GTFS data!
            </p>

            <div className="flex flex-wrap gap-2 justify-center">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 bg-sunshine hover:bg-sunshine/90 text-navy font-bold px-4 py-2.5 rounded-full text-xs shadow-sm transition-all active:scale-95"
              >
                <Upload className="w-4 h-4" />
                <span>Upload / Take Photo</span>
              </button>
              <button
                onClick={loadSampleSign}
                className="flex items-center gap-1.5 bg-white hover:bg-peach/30 border border-sunshine/60 text-navy font-bold px-4 py-2.5 rounded-full text-xs shadow-xs transition-all active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-lilac" />
                <span>Demo Bus 534 Sign</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="relative rounded-3xl overflow-hidden border-2 border-sunshine bg-black/10 my-3">
            <img
              src={imagePreview}
              alt="Scanned sign"
              className="w-full max-h-56 object-cover"
              onError={(e) => {
                // If dummy sample image fails to load, show placeholder graphic
                (e.target as HTMLElement).style.display = 'none';
              }}
            />

            {/* Laser scanning beam */}
            {isScanning && (
              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-coral to-transparent shadow-[0_0_12px_#FF6B6B] animate-laser" />
            )}

            <button
              onClick={() => {
                setImagePreview(null);
                setVisionResult(null);
              }}
              className="absolute top-2 right-2 bg-navy/70 text-white p-1.5 rounded-full hover:bg-navy transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Scanning State */}
        {isScanning && (
          <div className="flex items-center justify-center gap-2.5 p-4 my-2 bg-white rounded-2xl border border-sunshine/40 text-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
              className="w-5 h-5 rounded-full border-2 border-sunshine border-t-navy"
            />
            <span className="text-xs font-bold text-navy">
              Gemma 4 is reading the sign & cross-checking Delhi GTFS...
            </span>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="p-3 my-2 bg-coral/10 border border-coral/30 rounded-2xl text-xs text-coral font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Vision Result Card: What Gemma Saw vs What Data Confirmed */}
        {visionResult && (
          <div className="space-y-3 my-2">
            {/* What Gemma Read */}
            <div className="bg-white p-4 rounded-3xl border border-sunshine/40 shadow-xs">
              <span className="text-[11px] font-bold text-lilac uppercase tracking-wide block mb-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-lilac" /> What Gemma 4 Saw (OCR Reading)
              </span>
              <p className="text-xs font-semibold text-navy bg-lilac/10 p-2.5 rounded-xl border border-lilac/20 font-mono">
                "{visionResult.gemma_extracted_text}"
              </p>
            </div>

            {/* Official GTFS Verification */}
            <div className="bg-white p-4 rounded-3xl border border-mint/40 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-mint uppercase tracking-wide flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-mint" /> Official GTFS Verification
                </span>
                <ProvenanceBadge type={visionResult.verification.provenance} size="sm" />
              </div>

              <div className="space-y-1.5 text-xs text-navy">
                <div className="flex items-center justify-between font-bold pb-1 border-b border-gray-100">
                  <span>Matched Entity:</span>
                  <span className="text-coral">{visionResult.verification.matched_name}</span>
                </div>
                {Object.entries(visionResult.verification.official_details).map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between text-[11px]">
                    <span className="capitalize text-navy/60">{k.replace('_', ' ')}:</span>
                    <span className="font-semibold text-navy text-right max-w-[65%]">
                      {Array.isArray(v) ? v.join(', ') : String(v)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Saathi Explanation & Voice Repeat */}
            <div className="bg-sunshine/20 p-3.5 rounded-2xl border border-sunshine/50 flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-navy leading-relaxed">
                {visionResult.saathi_explanation}
              </p>
              <button
                onClick={() => onSpeak(visionResult.saathi_explanation)}
                className="p-2 rounded-full bg-white hover:bg-sunshine/40 text-navy transition-all shadow-2xs shrink-0"
                aria-label="Repeat explanation"
              >
                <Volume2 className="w-4 h-4 text-mint" />
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
