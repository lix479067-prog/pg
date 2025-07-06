import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { PlayCircle, PauseCircle, RotateCcw } from 'lucide-react';
import WinNotification from "./WinNotification";
import BigWinAnimation from "./BigWinAnimation";
import { playSound, initSounds } from "@/utils/soundEffects";
import { Game } from "@shared/schema";

interface MahjongSlotGameProps {
  game: Game;
}

// 麻将牌面图案
const MAHJONG_TILES = [
  { symbol: '🀄', name: '红中', value: 10 },
  { symbol: '🀅', name: '发财', value: 9 },
  { symbol: '🀆', name: '白板', value: 8 },
  { symbol: '一万', name: '一万', value: 7 },
  { symbol: '九万', name: '九万', value: 6 },
  { symbol: '一条', name: '一条', value: 5 },
  { symbol: '九条', name: '九条', value: 4 },
  { symbol: '一筒', name: '一筒', value: 3 },
  { symbol: '九筒', name: '九筒', value: 2 },
  { symbol: '东风', name: '东风', value: 1 },
];

interface User {
  id: number;
  username: string;
  balance: string;
}

export default function MahjongSlotGame({ game }: MahjongSlotGameProps) {
  const [tiles, setTiles] = useState<string[][]>(() => 
    Array(4).fill(null).map(() => 
      Array(4).fill(null).map(() => 
        MAHJONG_TILES[Math.floor(Math.random() * MAHJONG_TILES.length)].symbol
      )
    )
  );
  const [isSpinning, setIsSpinning] = useState(false);
  const [betAmount, setBetAmount] = useState(Number(game.minBet || "1.00"));
  const [lastWin, setLastWin] = useState(0);
  const [showBigWin, setShowBigWin] = useState(false);
  const [showWinNotification, setShowWinNotification] = useState(false);
  const [isAutoSpinning, setIsAutoSpinning] = useState(false);
  const autoSpinTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current user for balance
  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  // Initialize sound system
  useEffect(() => {
    initSounds();
  }, []);

  const spinMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/games/${game.id}/play`, {
        betAmount: betAmount.toString()
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.tiles) {
        // 使用翻牌动画更新牌面
        setTiles(data.tiles);
      }
      
      // Update user balance in cache
      queryClient.setQueryData(["/api/auth/me"], (oldData: User | undefined) => 
        oldData ? { ...oldData, balance: data.newBalance } : oldData
      );
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      
      const winAmount = parseFloat(data.winAmount);
      setLastWin(winAmount);

      if (winAmount > 0) {
        playSound.slotWin();
        setShowWinNotification(true);
        
        // 大赢判定：赢得金额是下注金额的10倍或以上
        if (winAmount >= betAmount * 10) {
          setShowBigWin(true);
          playSound.slotBigWin();
        }
      }

      // 自动旋转逻辑
      if (isAutoSpinning && user && parseFloat(user.balance) >= betAmount) {
        autoSpinTimeoutRef.current = setTimeout(() => {
          handleSpin();
        }, 2000);
      } else if (isAutoSpinning && user && parseFloat(user.balance) < betAmount) {
        setIsAutoSpinning(false);
        toast({
          title: "余额不足",
          description: "自动旋转已停止",
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "游戏失败",
        description: error.message,
        variant: "destructive",
      });
      setIsAutoSpinning(false);
    }
  });

  const handleSpin = () => {
    if (isSpinning || !user || parseFloat(user.balance) < betAmount) {
      if (user && parseFloat(user.balance) < betAmount) {
        toast({
          title: "余额不足",
          description: "请充值后继续游戏",
          variant: "destructive",
        });
        setIsAutoSpinning(false);
      }
      return;
    }

    setIsSpinning(true);
    setLastWin(0);
    playSound.slotSpin();
    
    // 开始翻牌动画
    setTimeout(() => {
      spinMutation.mutate();
      setTimeout(() => {
        setIsSpinning(false);
      }, 1000);
    }, 500);
  };

  const toggleAutoSpin = () => {
    if (!isAutoSpinning) {
      setIsAutoSpinning(true);
      handleSpin();
    } else {
      setIsAutoSpinning(false);
      if (autoSpinTimeoutRef.current) {
        clearTimeout(autoSpinTimeoutRef.current);
        autoSpinTimeoutRef.current = null;
      }
    }
  };

  useEffect(() => {
    return () => {
      if (autoSpinTimeoutRef.current) {
        clearTimeout(autoSpinTimeoutRef.current);
      }
    };
  }, []);

  const TileCard = ({ symbol, isSpinning, delay }: { symbol: string; isSpinning: boolean; delay: number }) => {
    const [isFlipping, setIsFlipping] = useState(false);

    useEffect(() => {
      if (isSpinning) {
        setIsFlipping(true);
        setTimeout(() => setIsFlipping(false), 1000);
      }
    }, [isSpinning]);

    return (
      <motion.div
        className="relative w-full h-full preserve-3d"
        initial={false}
        animate={{ rotateY: isFlipping ? 180 : 0 }}
        transition={{ duration: 0.6, delay: delay * 0.1 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 牌背 */}
        <div className="absolute inset-0 backface-hidden rounded-lg bg-gradient-to-br from-amber-600 to-amber-800 border-2 border-amber-900 shadow-lg flex items-center justify-center">
          <div className="text-4xl">🀫</div>
        </div>
        
        {/* 牌面 */}
        <div 
          className="absolute inset-0 backface-hidden rounded-lg bg-gradient-to-br from-amber-50 to-amber-100 border-2 border-amber-600 shadow-lg flex items-center justify-center"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <div className="text-3xl md:text-4xl font-bold text-amber-900">
            {symbol}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
      <style>{`
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
      `}</style>

      {/* 游戏标题 */}
      <h2 className="text-2xl md:text-3xl font-bold text-yellow-400 mb-4 text-shadow-lg">
        {game.name}
      </h2>

      {/* 麻将牌网格 - 4x4布局 */}
      <div className="grid grid-cols-4 gap-2 md:gap-3 mb-6 p-4 bg-gradient-to-br from-amber-900/30 to-amber-800/30 rounded-xl backdrop-blur-sm">
        {tiles.map((row, rowIndex) => 
          row.map((tile, colIndex) => (
            <div 
              key={`${rowIndex}-${colIndex}`} 
              className="w-16 h-20 md:w-20 md:h-24"
            >
              <TileCard 
                symbol={tile} 
                isSpinning={isSpinning} 
                delay={rowIndex * 4 + colIndex}
              />
            </div>
          ))
        )}
      </div>

      {/* 控制面板 */}
      <div className="flex flex-col md:flex-row items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-yellow-400 font-semibold">下注金额:</span>
          <select
            value={betAmount}
            onChange={(e) => setBetAmount(Number(e.target.value))}
            disabled={isSpinning || isAutoSpinning}
            className="px-3 py-1 rounded bg-amber-900/50 text-yellow-400 border border-yellow-600"
          >
            {[1, 5, 10, 20, 50, 100, 200].map(amount => (
              amount >= Number(game.minBet) && amount <= Number(game.maxBet) && (
                <option key={amount} value={amount}>¥{amount}</option>
              )
            ))}
          </select>
        </div>
        <div className="text-yellow-400">
          余额: <span className="font-bold">¥{user?.balance || '0.00'}</span>
        </div>
      </div>

      {/* 按钮组 */}
      <div className="flex gap-4">
        <Button
          onClick={handleSpin}
          disabled={isSpinning || !user || parseFloat(user.balance) < betAmount}
          className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-8 py-4 text-lg font-bold shadow-lg transform transition-all hover:scale-105"
        >
          <PlayCircle className="mr-2 h-6 w-6" />
          {isSpinning ? '翻牌中...' : '开始游戏'}
        </Button>

        <Button
          onClick={toggleAutoSpin}
          disabled={isSpinning && !isAutoSpinning}
          variant={isAutoSpinning ? "destructive" : "secondary"}
          className={`px-6 py-4 text-lg font-bold shadow-lg transform transition-all hover:scale-105 ${
            isAutoSpinning 
              ? 'animate-pulse bg-gradient-to-r from-red-600 to-red-700' 
              : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800'
          }`}
        >
          {isAutoSpinning ? (
            <>
              <PauseCircle className="mr-2 h-6 w-6" />
              停止自动
            </>
          ) : (
            <>
              <RotateCcw className="mr-2 h-6 w-6" />
              自动翻牌
            </>
          )}
        </Button>
      </div>

      {/* 最后赢得金额 */}
      {lastWin > 0 && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mt-4 text-2xl md:text-3xl font-bold text-yellow-400 text-shadow-lg"
        >
          赢得: ¥{lastWin.toFixed(2)}
        </motion.div>
      )}

      {/* 赢钱通知 */}
      <WinNotification
        show={showWinNotification && lastWin > 0}
        amount={lastWin}
        gameType="麻将糊了"
      />

      {/* 大赢动画 */}
      <BigWinAnimation
        show={showBigWin}
        amount={lastWin}
        betAmount={betAmount}
        gameType="麻将糊了"
      />
    </div>
  );
}