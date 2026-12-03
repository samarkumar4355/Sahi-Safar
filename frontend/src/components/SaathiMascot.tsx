import React from 'react';
import { motion } from 'framer-motion';

interface SaathiMascotProps {
  isThinking?: boolean;
  isSpeaking?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const SaathiMascot: React.FC<SaathiMascotProps> = ({
  isThinking = false,
  isSpeaking = false,
  size = 'md',
}) => {
  const pixelSize = size === 'sm' ? 44 : size === 'lg' ? 96 : 64;

  return (
    <motion.div
      animate={{
        y: isThinking ? [-4, 4, -4] : [-2, 2, -2],
        rotate: isSpeaking ? [-2, 2, -2] : [0, 0, 0],
      }}
      transition={{
        repeat: Infinity,
        duration: isThinking ? 1.4 : 2.8,
        ease: 'easeInOut',
      }}
      className="relative select-none inline-block"
      style={{ width: pixelSize, height: pixelSize }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
        {/* Yellow Body */}
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="#FFC93C"
          stroke="#1F2A44"
          strokeWidth="4"
        />

        {/* Floating AI Gemma Lilac Halo */}
        <motion.circle
          cx="50"
          cy="50"
          r="47"
          fill="none"
          stroke="#B388FF"
          strokeWidth="3"
          strokeDasharray="6 8"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
        />

        {/* Cute Blushing Cheeks */}
        <circle cx="28" cy="56" r="6" fill="#FFB997" opacity="0.85" />
        <circle cx="72" cy="56" r="6" fill="#FFB997" opacity="0.85" />

        {/* Eyes with blinking animation */}
        <motion.g
          animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
          transition={{ repeat: Infinity, duration: 3.5, times: [0, 0.9, 0.93, 0.96, 1] }}
          style={{ originX: '50px', originY: '44px' }}
        >
          {/* Left Eye */}
          <ellipse cx="36" cy="44" rx="5.5" ry="7.5" fill="#1F2A44" />
          <circle cx="38" cy="42" r="2.2" fill="#FFFFFF" />

          {/* Right Eye */}
          <ellipse cx="64" cy="44" rx="5.5" ry="7.5" fill="#1F2A44" />
          <circle cx="66" cy="42" r="2.2" fill="#FFFFFF" />
        </motion.g>

        {/* Smiling Mouth */}
        {isSpeaking ? (
          <motion.ellipse
            cx="50"
            cy="64"
            rx="8"
            ry="6"
            fill="#FF6B6B"
            stroke="#1F2A44"
            strokeWidth="3"
            animate={{ scaleY: [0.7, 1.2, 0.7] }}
            transition={{ repeat: Infinity, duration: 0.35 }}
          />
        ) : (
          <path
            d="M 36 60 Q 50 74 64 60"
            fill="none"
            stroke="#1F2A44"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        )}

        {/* Waving Hand */}
        <motion.g
          animate={{ rotate: [-8, 22, -8] }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
          style={{ originX: '84px', originY: '38px' }}
        >
          <ellipse
            cx="86"
            cy="36"
            rx="7"
            ry="9"
            fill="#FFC93C"
            stroke="#1F2A44"
            strokeWidth="3.5"
          />
        </motion.g>
      </svg>
    </motion.div>
  );
};
