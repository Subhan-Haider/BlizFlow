'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

// Animated colorful characters component
export default function AnimatedCharacters() {
  const [particlePositions, setParticlePositions] = useState<Array<{ left: number; top: number }>>([]);
  const [mounted, setMounted] = useState(false);

  // Generate particle positions only on client side to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
    setParticlePositions(
      Array.from({ length: 40 }, () => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
      }))
    );
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Background gradient - very light pinkish-purple to subtle peach */}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/50 via-pink-50/30 to-orange-50/20" />
      
      {/* Subtle purple dots (particle effect) - more and fainter */}
      {mounted && particlePositions.map((pos, i) => (
        <motion.div
          key={`dot-${i}`}
          className="absolute w-0.5 h-0.5 bg-emerald-200 rounded-full"
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0.1, 0.3, 0.1],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 4 + (i % 4),
            repeat: Infinity,
            delay: i * 0.15,
          }}
          style={{
            left: `${pos.left}%`,
            top: `${pos.top}%`,
          }}
        />
      ))}

      {/* Light Orange Circle (top-left) - LARGER */}
      <motion.div
        className="absolute"
        initial={{ x: -100, y: 100, opacity: 0, scale: 0.8 }}
        animate={{ 
          x: [0, 20, 0],
          y: [0, -20, 0],
          opacity: 1,
          scale: [1, 1.05, 1],
          rotate: [0, 5, 0]
        }}
        transition={{ 
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        style={{ left: '8%', top: '20%' }}
      >
        <div className="w-32 h-32 bg-gradient-to-br from-orange-200 to-orange-300 rounded-full relative shadow-lg">
          {/* Two horizontal lines for eyes */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -mt-3">
            <div className="flex gap-3">
              <div className="w-1 h-1 bg-gray-700 rounded-full" />
              <div className="w-1 h-1 bg-gray-700 rounded-full" />
            </div>
          </div>
          {/* Upward-curving arc for smile */}
          <motion.div
            className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 mt-2 w-8 h-4 border-2 border-gray-700 rounded-full border-t-transparent border-l-transparent border-r-transparent"
            animate={{ scaleX: [1, 1.1, 1] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          />
        </div>
      </motion.div>

      {/* Pale Yellow Circle (mid-right) - MUCH LARGER */}
      <motion.div
        className="absolute"
        initial={{ x: -50, y: 50, opacity: 0, scale: 0.8 }}
        animate={{ 
          x: [0, -15, 0],
          y: [0, 15, 0],
          opacity: 1,
          scale: [1, 1.08, 1],
          rotate: [0, -3, 0]
        }}
        transition={{ 
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.8
        }}
        style={{ left: '58%', top: '35%' }}
      >
        <div className="w-48 h-48 bg-gradient-to-br from-yellow-200 to-yellow-100 rounded-full relative shadow-lg">
          {/* Three horizontal dots (ellipsis) */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div className="flex gap-3">
              <div className="w-2 h-2 bg-gray-600 rounded-full" />
              <div className="w-2 h-2 bg-gray-600 rounded-full" />
              <div className="w-2 h-2 bg-gray-600 rounded-full" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Black Blob (lower-right) - LARGER */}
      <motion.div
        className="absolute"
        initial={{ x: 50, y: -50, opacity: 0, scale: 0.8 }}
        animate={{ 
          x: [0, -18, 0],
          y: [0, 18, 0],
          opacity: 1,
          scale: [1, 1.06, 1],
          rotate: [0, -4, 0]
        }}
        transition={{ 
          duration: 5.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1.5
        }}
        style={{ left: '68%', top: '60%' }}
      >
        <div className="w-28 h-36 bg-black rounded-tl-[60px] rounded-tr-[40px] rounded-bl-[40px] rounded-br-[20px] relative shadow-xl">
          {/* Tiny white dot and short line on upper-left edge */}
          <div className="absolute top-4 left-4">
            <div className="w-1.5 h-1.5 bg-white rounded-full mb-1" />
            <div className="w-3 h-0.5 bg-white rounded" />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

