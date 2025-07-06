import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import tigerIcon from '@assets/18842fb5e8032d294073f44fab44a28e3529842c20cb6b-GItLIu_1751814739953.png';
import mahjongTigerIcon from '@assets/18842fb5e8032d294073f44fab44a28e3529842c20cb6b-GItLIu_1751827628589.png';

interface WinNotificationProps {
  show: boolean;
  amount: number;
  gameType: string;
}

export default function WinNotification({ show, amount, gameType }: WinNotificationProps) {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        // Auto close after 3 seconds
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [show]);

  if (gameType !== '财神老虎' && gameType !== '麻将糊了') {
    // 其他游戏暂时不显示自定义通知
    return null;
  }

  // 根据游戏类型选择图标和文字
  const icon = gameType === '财神老虎' ? tigerIcon : mahjongTigerIcon;
  const winText = gameType === '财神老虎' ? '恭喜中奖！' : '麻将糊了！';

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          transition={{ duration: 0.3 }}
          className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50"
        >
          <div className="flex items-center gap-3 px-6 py-4 rounded-lg backdrop-blur-sm bg-transparent">
            {/* 游戏图标 */}
            <img 
              src={icon} 
              alt="Game Icon" 
              className="w-16 h-16 object-contain"
            />
            
            {/* 中奖文字 */}
            <div className="text-center">
              <h3 className="text-2xl font-bold text-yellow-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                {winText}
              </h3>
              <p className="text-xl text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                您赢得了 ¥{amount.toFixed(2)}！
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}