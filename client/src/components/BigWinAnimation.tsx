import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface BigWinAnimationProps {
  show: boolean;
  amount: number;
  betAmount: number;
  gameType?: string; // 游戏类型，用于定制不同游戏的动画
}

export default function BigWinAnimation({ show, amount, betAmount, gameType = 'default' }: BigWinAnimationProps) {
  const [displayAmount, setDisplayAmount] = useState(0);
  const multiplier = amount / betAmount;
  
  // 根据倍数决定动画类型
  const isSuperWin = multiplier >= 50;
  const isMegaWin = multiplier >= 100;
  const isEpicWin = multiplier >= 200;
  
  // 数字滚动效果
  useEffect(() => {
    if (show) {
      const duration = 2000;
      const steps = 60;
      const increment = amount / steps;
      let current = 0;
      
      const timer = setInterval(() => {
        current += increment;
        if (current >= amount) {
          setDisplayAmount(amount);
          clearInterval(timer);
        } else {
          setDisplayAmount(current);
        }
      }, duration / steps);
      
      return () => clearInterval(timer);
    } else {
      setDisplayAmount(0);
    }
  }, [show, amount]);

  if (!show) return null;

  // 根据游戏类型定制文字
  const getWinText = () => {
    if (gameType === '财神老虎') {
      return isEpicWin ? "虎虎生威" : 
             isMegaWin ? "财神降临" :
             isSuperWin ? "金虎献瑞" : "恭喜发财";
    }
    if (gameType === '麻将糊了') {
      return isEpicWin ? "龙王降临" : 
             isMegaWin ? "麻将王者" :
             isSuperWin ? "糊了大奖" : "恭喜糊了";
    }
    // 默认文字
    return isEpicWin ? "史诗大奖" : 
           isMegaWin ? "超级大奖" :
           isSuperWin ? "巨额大奖" : "恭喜中奖";
  };

  const winText = getWinText();

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ 
            background: 'radial-gradient(circle at center, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.95) 100%)',
            backdropFilter: 'blur(10px)'
          }}
        >
          {/* 背景金光效果 */}
          <div className="absolute inset-0 overflow-hidden">
            {[...Array(12)].map((_, i) => (
              <motion.div
                key={`ray-${i}`}
                className="absolute"
                style={{
                  width: '200%',
                  height: '2px',
                  background: 'linear-gradient(90deg, transparent, rgba(255,215,0,0.8), transparent)',
                  left: '50%',
                  top: '50%',
                  transformOrigin: 'left center',
                }}
                animate={{
                  rotate: [0, 360],
                  opacity: [0.3, 0.8, 0.3],
                }}
                transition={{
                  rotate: {
                    duration: 20,
                    repeat: Infinity,
                    ease: "linear",
                    delay: i * 0.5,
                  },
                  opacity: {
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.2,
                  }
                }}
              />
            ))}
          </div>

          {/* 3D金币效果 */}
          <div className="absolute inset-0">
            {[...Array(30)].map((_, i) => (
              <motion.div
                key={`coin-${i}`}
                className="absolute w-16 h-16"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: -100,
                }}
                animate={{
                  y: window.innerHeight + 200,
                  rotateY: [0, 720],
                  rotateZ: [0, 360],
                }}
                transition={{
                  duration: 3 + Math.random() * 2,
                  delay: i * 0.1,
                  repeat: Infinity,
                  ease: "linear",
                }}
              >
                <div 
                  className="w-full h-full rounded-full"
                  style={{
                    background: 'radial-gradient(circle at 30% 30%, #FFD700, #FFA500)',
                    boxShadow: '0 0 20px rgba(255,215,0,0.8), inset -5px -5px 10px rgba(0,0,0,0.3)',
                    transform: 'rotateX(60deg)',
                  }}
                />
              </motion.div>
            ))}
          </div>

          {/* 主要内容容器 */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ 
              type: "spring",
              damping: 10,
              stiffness: 100
            }}
            className="relative z-10"
          >
            {/* 闪光环效果 */}
            <motion.div
              className="absolute inset-0 -inset-20"
              animate={{ 
                scale: [1, 1.5, 1],
                opacity: [0.5, 0.8, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div 
                className="w-full h-full rounded-full"
                style={{
                  background: 'radial-gradient(circle, transparent 30%, rgba(255,215,0,0.3) 50%, transparent 70%)',
                  filter: 'blur(40px)',
                }}
              />
            </motion.div>

            {/* 游戏专属图片 - 在中奖文字上方 */}
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.5 }}
              animate={{ 
                opacity: 1, 
                y: 0, 
                scale: 1,
              }}
              transition={{
                delay: 0.2,
                duration: 0.5,
                type: "spring",
                damping: 10,
              }}
              className="mb-6"
            >
              <motion.img 
                src={gameType === '麻将糊了' ? 
                  "/attached_assets/b0411eadc00cbaa40e521e465dcac49a0b53a596b0977-Jndfpv_fw1200_1751827328553.png" :
                  "/attached_assets/121bf58ff2474c991d1c44d5907f65d1b5381ac81079b-8IDVwS_fw1200_1751745713274.png"
                }
                alt={gameType === '麻将糊了' ? "MAHJONG WAYS" : "JW TOGEL"}
                className="w-64 md:w-80 h-auto"
                animate={{
                  scale: [1, 1.05, 1],
                  filter: [
                    'drop-shadow(0 0 20px rgba(255,215,0,0.5))',
                    'drop-shadow(0 0 40px rgba(255,215,0,0.8))',
                    'drop-shadow(0 0 20px rgba(255,215,0,0.5))'
                  ]
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
            </motion.div>

            {/* 中奖文字 - 专业3D效果 */}
            <motion.div
              className="relative mb-8"
              animate={{
                scale: [1, 1.05, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <h1 
                className="text-7xl md:text-9xl font-black tracking-wider"
                style={{
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 50%, #FFD700 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  textShadow: '0 10px 40px rgba(255,215,0,0.5)',
                  transform: 'perspective(500px) rotateY(-5deg)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                }}
              >
                {winText}
              </h1>
              
              {/* 文字描边效果 */}
              <h1 
                className="absolute inset-0 text-7xl md:text-9xl font-black tracking-wider"
                style={{
                  WebkitTextStroke: '3px rgba(255,215,0,0.3)',
                  WebkitTextFillColor: 'transparent',
                  transform: 'perspective(500px) rotateY(-5deg)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  filter: 'blur(2px)',
                }}
              >
                {winText}
              </h1>
            </motion.div>

            {/* 金额显示 - 数字滚动效果 */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="relative"
            >
              <div 
                className="text-6xl md:text-8xl font-bold"
                style={{
                  color: '#FFFFFF',
                  textShadow: `
                    0 0 40px rgba(255,215,0,1),
                    0 0 80px rgba(255,215,0,0.8),
                    0 0 120px rgba(255,215,0,0.6)
                  `,
                }}
              >
                <span className="text-5xl md:text-6xl">¥</span>
                {displayAmount.toFixed(2)}
              </div>
              
              {/* 金额下划线动画 */}
              <motion.div
                className="h-1 mt-2 mx-auto"
                style={{
                  background: 'linear-gradient(90deg, transparent, #FFD700, transparent)',
                  boxShadow: '0 0 20px rgba(255,215,0,0.8)',
                }}
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ delay: 1, duration: 0.5 }}
              />
            </motion.div>

            {/* 倍数显示 - 爆炸效果 */}
            {multiplier >= 10 && (
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ 
                  opacity: 1, 
                  scale: [0, 1.2, 1],
                }}
                transition={{ 
                  delay: 1.5,
                  scale: {
                    type: "spring",
                    damping: 10,
                  }
                }}
                className="mt-6"
              >
                <div 
                  className="text-4xl md:text-5xl font-bold px-8 py-3 rounded-full inline-block"
                  style={{
                    background: 'linear-gradient(135deg, #FF6347 0%, #FF4500 100%)',
                    boxShadow: '0 10px 40px rgba(255,99,71,0.5), inset 0 -5px 10px rgba(0,0,0,0.2)',
                    border: '3px solid rgba(255,215,0,0.5)',
                  }}
                >
                  <motion.span
                    animate={{ 
                      scale: [1, 1.1, 1],
                      rotate: [0, 5, -5, 0],
                    }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="inline-block"
                  >
                    {multiplier.toFixed(0)}X
                  </motion.span>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* 粒子爆炸效果 */}
          {isSuperWin && (
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(50)].map((_, i) => (
                <motion.div
                  key={`particle-${i}`}
                  className="absolute w-2 h-2 rounded-full"
                  style={{
                    background: i % 2 ? '#FFD700' : '#FFA500',
                    left: '50%',
                    top: '50%',
                    boxShadow: '0 0 10px currentColor',
                  }}
                  initial={{ 
                    x: 0, 
                    y: 0,
                    scale: 0,
                  }}
                  animate={{
                    x: (Math.random() - 0.5) * window.innerWidth,
                    y: (Math.random() - 0.5) * window.innerHeight,
                    scale: [0, 1, 0],
                    opacity: [1, 1, 0],
                  }}
                  transition={{
                    duration: 2,
                    delay: Math.random() * 0.5,
                    ease: "easeOut",
                  }}
                />
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}