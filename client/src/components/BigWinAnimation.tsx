import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface BigWinAnimationProps {
  show: boolean;
  amount: number;
  betAmount: number;
}

export default function BigWinAnimation({ show, amount, betAmount }: BigWinAnimationProps) {
  const [showCoins, setShowCoins] = useState(false);
  const multiplier = amount / betAmount;
  
  // 根据倍数决定动画类型
  const isSuperWin = multiplier >= 50;
  const isMegaWin = multiplier >= 100;
  const isEpicWin = multiplier >= 200;
  
  useEffect(() => {
    if (show) {
      setShowCoins(true);
      const timer = setTimeout(() => setShowCoins(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [show]);

  if (!show) return null;

  const winText = isEpicWin ? "史诗大奖！" : 
                  isMegaWin ? "超级大奖！" :
                  isSuperWin ? "巨额大奖！" : "恭喜中奖！";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(255,215,0,0.2) 0%, transparent 70%)' }}
        >
          {/* 金币飞舞效果 */}
          {showCoins && (
            <div className="absolute inset-0">
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute text-6xl"
                  initial={{ 
                    x: window.innerWidth / 2 - 30,
                    y: window.innerHeight / 2,
                    opacity: 1 
                  }}
                  animate={{
                    x: Math.random() * window.innerWidth,
                    y: Math.random() * window.innerHeight,
                    rotate: Math.random() * 720,
                    opacity: 0
                  }}
                  transition={{
                    duration: 2,
                    delay: i * 0.1,
                    ease: "easeOut"
                  }}
                >
                  💰
                </motion.div>
              ))}
            </div>
          )}

          {/* 主要文字动画 */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ 
              type: "spring",
              damping: 10,
              stiffness: 100
            }}
            className="text-center"
          >
            {/* 光芒效果 */}
            <motion.div
              className="absolute inset-0 -z-10"
              animate={{ rotate: 360 }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            >
              <div className="w-96 h-96 mx-auto"
                style={{
                  background: 'conic-gradient(from 0deg, transparent, rgba(255,215,0,0.8), transparent)',
                  filter: 'blur(20px)'
                }}
              />
            </motion.div>

            {/* 中奖文字 */}
            <motion.h1 
              className="text-6xl md:text-8xl font-bold mb-4"
              style={{
                color: '#FFD700',
                textShadow: `
                  0 0 20px rgba(255,215,0,0.8),
                  0 0 40px rgba(255,140,0,0.6),
                  0 0 60px rgba(255,140,0,0.4),
                  0 0 80px rgba(255,140,0,0.2)
                `
              }}
              animate={{
                scale: [1, 1.2, 1],
                textShadow: [
                  '0 0 20px rgba(255,215,0,0.8)',
                  '0 0 40px rgba(255,215,0,1)',
                  '0 0 20px rgba(255,215,0,0.8)'
                ]
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
                repeatType: "reverse"
              }}
            >
              {winText}
            </motion.h1>

            {/* 金额显示 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-4xl md:text-6xl font-bold"
              style={{
                color: '#FFFF00',
                textShadow: '0 0 20px rgba(255,215,0,0.8)'
              }}
            >
              <motion.span
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatType: "reverse" }}
              >
                ¥{amount.toFixed(2)}
              </motion.span>
            </motion.div>

            {/* 倍数显示 */}
            {multiplier >= 10 && (
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1 }}
                className="mt-4 text-3xl font-bold"
                style={{
                  color: '#FF6347',
                  textShadow: '0 0 15px rgba(255,99,71,0.8)'
                }}
              >
                {multiplier.toFixed(0)}倍大奖！
              </motion.div>
            )}
          </motion.div>

          {/* 烟花效果 */}
          {isSuperWin && (
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={`firework-${i}`}
                  className="absolute"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{
                    duration: 1.5,
                    delay: i * 0.3,
                    repeat: Infinity,
                    repeatDelay: 1
                  }}
                  style={{
                    left: `${20 + i * 15}%`,
                    top: `${20 + (i % 2) * 30}%`
                  }}
                >
                  <div className="relative w-32 h-32">
                    {[...Array(8)].map((_, j) => (
                      <motion.div
                        key={j}
                        className="absolute w-2 h-16 bg-gradient-to-t from-yellow-400 to-transparent"
                        style={{
                          left: '50%',
                          bottom: '50%',
                          transformOrigin: 'center bottom',
                          transform: `rotate(${j * 45}deg)`
                        }}
                        animate={{
                          scaleY: [0, 1, 0],
                          opacity: [1, 1, 0]
                        }}
                        transition={{
                          duration: 1,
                          delay: i * 0.3
                        }}
                      />
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}