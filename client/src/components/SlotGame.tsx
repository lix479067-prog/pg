import { useState, useRef, useEffect } from "react";
import { Game } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ImpressiveEffects from "@/components/ui/ImpressiveEffects";
import { playSound, initSounds } from "@/utils/soundEffects";
import { getGameTheme, getRandomSymbol } from "@/utils/gameThemes";

interface User {
  id: number;
  username: string;
  balance: string;
}

interface SlotResult {
  reels: string[][];
  lines: number[];
  multiplier: number;
  isBonus: boolean;
}

interface SpinResponse {
  result: SlotResult;
  winAmount: number;
  newBalance: string;
  isWin: boolean;
}

interface SlotGameProps {
  game: Game;
}

export default function SlotGame({ game }: SlotGameProps) {
  const [betAmount, setBetAmount] = useState(game.minBet || "1.00");
  const [isSpinning, setIsSpinning] = useState(false);
  const [gameResult, setGameResult] = useState<SlotResult | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);
  const [triggerWinBurst, setTriggerWinBurst] = useState(false);
  const [showWinAnimation, setShowWinAnimation] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // 获取当前游戏主题
  const gameTheme = getGameTheme(game.name);

  // 初始化音效系统和增强效果
  useEffect(() => {
    initSounds();
    console.log('音效系统已初始化');
  }, []);

  // Get current user for balance
  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  // Spin mutation
  const spinMutation = useMutation({
    mutationFn: async (betAmount: string) => {
      const response = await apiRequest("POST", `/api/games/${game.id}/spin`, { betAmount });
      return response.json() as Promise<SpinResponse>;
    },
    onSuccess: (data) => {
      setGameResult(data.result);
      setLastWin(data.winAmount);
      
      // Update user balance in cache
      queryClient.setQueryData(["/api/auth/me"], (oldData: User | undefined) => 
        oldData ? { ...oldData, balance: data.newBalance } : oldData
      );

      if (data.isWin) {
        // 播放中奖音效
        if (data.winAmount >= parseFloat(betAmount) * 10) {
          playSound.slotBigWin();
        } else {
          playSound.slotWin();
        }
        
        // 触发粒子爆发效果
        setTriggerWinBurst(true);
        setShowWinAnimation(true);
        
        // 播放金币掉落音效
        setTimeout(() => playSound.coinDrop(), 500);
        
        toast({
          title: "🎰 恭喜中奖！",
          description: `您赢得了 ${data.winAmount.toFixed(2)} 金币！`,
        });
        
        // 重置动画状态
        setTimeout(() => {
          setTriggerWinBurst(false);
          setShowWinAnimation(false);
        }, 3000);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "游戏错误",
        description: error.message.includes("余额不足") ? "余额不足，请充值后再试" : "游戏出现错误，请稍后重试",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSpinning(false);
    },
  });

  const handleSpin = () => {
    console.log("Spin button clicked, user:", user?.username, "betAmount:", betAmount);
    
    if (!user) {
      console.log("No user, showing login toast");
      toast({
        title: "请先登录",
        description: "需要登录后才能游戏",
        variant: "destructive",
      });
      return;
    }

    const bet = parseFloat(betAmount);
    const minBet = parseFloat(game.minBet || "1");
    const maxBet = parseFloat(game.maxBet || "100");
    const balance = parseFloat(user.balance);

    if (bet < minBet || bet > maxBet) {
      toast({
        title: "投注金额无效",
        description: `投注金额必须在 ${minBet} - ${maxBet} 之间`,
        variant: "destructive",
      });
      return;
    }

    if (bet > balance) {
      toast({
        title: "余额不足",
        description: "请充值后再试",
        variant: "destructive",
      });
      return;
    }

    setIsSpinning(true);
    spinMutation.mutate(betAmount);
  };

  // Draw slot machine on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // 使用主题背景
    const bgGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    const primaryColor = gameTheme.background.primary.match(/#[0-9A-Fa-f]{6}/g)?.[0] || '#1a202c';
    const secondaryColor = gameTheme.background.secondary.match(/#[0-9A-Fa-f]{6}/g)?.[0] || '#2d3748';
    bgGradient.addColorStop(0, primaryColor);
    bgGradient.addColorStop(1, secondaryColor);
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 主题化游戏框架
    ctx.strokeStyle = gameTheme.background.accent;
    ctx.lineWidth = 4;
    ctx.shadowColor = gameTheme.background.accent;
    ctx.shadowBlur = 10;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
    ctx.shadowBlur = 0;

    // Draw reels
    const reelWidth = (canvas.width - 80) / 5;
    const reelHeight = (canvas.height - 80) / 3;

    for (let reel = 0; reel < 5; reel++) {
      for (let row = 0; row < 3; row++) {
        const x = 40 + reel * reelWidth;
        const y = 40 + row * reelHeight;

        // 主题化卷轴背景
        const reelGradient = ctx.createLinearGradient(x, y, x, y + reelHeight);
        const reelBgColor = gameTheme.reelBackground.match(/#[0-9A-Fa-f]{6}/g)?.[0] || '#4a5568';
        const reelBgColor2 = gameTheme.reelBackground.match(/#[0-9A-Fa-f]{6}/g)?.[1] || '#2d3748';
        reelGradient.addColorStop(0, reelBgColor);
        reelGradient.addColorStop(1, reelBgColor2);
        ctx.fillStyle = reelGradient;
        ctx.fillRect(x, y, reelWidth - 2, reelHeight - 2);

        // 获取符号（图片路径或emoji）
        let symbol = gameTheme.symbols[0];
        if (gameResult && !isSpinning) {
          symbol = gameResult.reels[reel]?.[row] || gameTheme.symbols[0];
        } else if (isSpinning) {
          symbol = gameTheme.symbols[Math.floor(Math.random() * gameTheme.symbols.length)];
        }

        // 判断是图片还是emoji
        if (symbol.startsWith('attached_assets/')) {
          // 绘制图片符号
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const imgSize = Math.min(reelWidth - 10, reelHeight - 10) * 0.9;
            const imgX = x + (reelWidth - imgSize) / 2;
            const imgY = y + (reelHeight - imgSize) / 2;
            
            // 清除之前的内容
            ctx.clearRect(x + 2, y + 2, reelWidth - 4, reelHeight - 4);
            
            // 重新绘制背景
            const reelGradient2 = ctx.createLinearGradient(x, y, x, y + reelHeight);
            reelGradient2.addColorStop(0, reelBgColor);
            reelGradient2.addColorStop(1, reelBgColor2);
            ctx.fillStyle = reelGradient2;
            ctx.fillRect(x + 2, y + 2, reelWidth - 4, reelHeight - 4);
            
            // 添加图片发光效果
            ctx.shadowColor = gameTheme.symbolStyle.glowColor;
            ctx.shadowBlur = 15;
            
            // 绘制图片，保持纵横比
            const aspectRatio = img.width / img.height;
            let drawWidth = imgSize;
            let drawHeight = imgSize;
            
            if (aspectRatio > 1) {
              drawHeight = imgSize / aspectRatio;
            } else {
              drawWidth = imgSize * aspectRatio;
            }
            
            const drawX = x + (reelWidth - drawWidth) / 2;
            const drawY = y + (reelHeight - drawHeight) / 2;
            
            ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
            ctx.shadowBlur = 0;
          };
          img.onerror = () => {
            // 如果图片加载失败，显示默认emoji
            ctx.fillStyle = gameTheme.symbolStyle.glowColor;
            ctx.font = `${gameTheme.symbolStyle.size}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('💰', x + reelWidth / 2, y + reelHeight / 2);
          };
          img.src = symbol;
        } else {
          // 绘制emoji符号
          ctx.fillStyle = gameTheme.symbolStyle.glowColor;
          ctx.font = `${gameTheme.symbolStyle.size}px Arial`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = gameTheme.symbolStyle.glowColor;
          ctx.shadowBlur = 8;
          ctx.fillText(symbol, x + reelWidth / 2, y + reelHeight / 2);
          ctx.shadowBlur = 0;
        }

        // 主题化中奖线高亮
        if (gameResult && gameResult.lines && gameResult.lines.includes(row + 1)) {
          ctx.strokeStyle = gameTheme.background.accent;
          ctx.lineWidth = 4;
          ctx.shadowColor = gameTheme.background.accent;
          ctx.shadowBlur = 15;
          ctx.strokeRect(x - 2, y - 2, reelWidth + 2, reelHeight + 2);
        }
        
        // 重置阴影
        ctx.shadowBlur = 0;
      }
    }

    // Draw game info
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`投注: ${betAmount}`, 30, canvas.height - 20);
    
    if (lastWin > 0) {
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`赢得: ${lastWin.toFixed(2)}`, 150, canvas.height - 20);
    }

    if (user) {
      ctx.fillStyle = '#48bb78';
      ctx.textAlign = 'right';
      ctx.fillText(`余额: ${user.balance}`, canvas.width - 30, canvas.height - 20);
    }

  }, [gameResult, isSpinning, betAmount, lastWin, user]);

  // Animation loop for spinning
  useEffect(() => {
    let animationId: number;
    
    if (isSpinning) {
      const animate = () => {
        // Force redraw during spinning
        setGameResult(prev => ({ ...prev } as any));
        animationId = requestAnimationFrame(animate);
      };
      animationId = requestAnimationFrame(animate);
    }

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [isSpinning]);

  return (
    <div className="w-full h-full relative overflow-hidden rounded-lg">
      {/* 震撼视觉效果 */}
      <ImpressiveEffects 
        isActive={true}
        gameType="slot"
        winAnimation={showWinAnimation}
      />
      
      {/* 主题化动态背景 */}
      <div 
        className="absolute inset-0 opacity-90"
        style={{
          background: gameTheme.background.primary,
          filter: isSpinning ? 'hue-rotate(180deg)' : 'none',
          transition: 'filter 0.5s ease'
        }}
      />
      


      {/* 主题化老虎机框架 */}
      <div 
        className="relative z-20 rounded-lg p-6 shadow-2xl backdrop-blur-sm"
        style={{
          background: gameTheme.background.secondary,
          border: gameTheme.frameStyle.border,
          boxShadow: gameTheme.frameStyle.shadow
        }}
      >
        {/* 主题化LED显示屏 */}
        <div 
          className="rounded-lg p-4 mb-4 shadow-lg relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 100%)',
            border: `4px solid ${gameTheme.background.accent}`,
            boxShadow: `0 0 20px ${gameTheme.background.accent}40`
          }}
        >
          <div 
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"
            style={{ background: `linear-gradient(90deg, transparent, ${gameTheme.background.accent}20, transparent)` }}
          ></div>
          <div className="text-center relative z-10">
            <div 
              className={`text-xl font-bold mb-2 flex items-center justify-center space-x-2 ${showWinAnimation ? 'animate-bounce' : ''}`}
              style={{ color: gameTheme.background.accent }}
            >
              {gameTheme.symbols[0].startsWith('attached_assets/') ? (
                <>
                  <img src={gameTheme.symbols[0]} alt="symbol" className="w-8 h-8" />
                  <span>{game.name}</span>
                  <img src={gameTheme.symbols[0]} alt="symbol" className="w-8 h-8" />
                </>
              ) : (
                <span>{gameTheme.symbols[0]} {game.name} {gameTheme.symbols[0]}</span>
              )}
            </div>
            <div className="flex justify-between text-sm">
              <span className="flex items-center" style={{ color: gameTheme.symbolStyle.glowColor }}>
                💰 余额: {user?.balance || '0.00'}
              </span>
              <span 
                className={`flex items-center ${lastWin > 0 ? 'animate-pulse' : ''}`}
                style={{ color: lastWin > 0 ? gameTheme.background.accent : gameTheme.symbolStyle.glowColor }}
              >
                🏆 最后赢得: {lastWin.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
        
        {/* Premium Slot Machine Reels with 3D Effect */}
        <div className="relative">
          <canvas 
            ref={canvasRef}
            className="w-full h-80 rounded-lg border-8 border-yellow-400 shadow-inner relative z-10"
            style={{ 
              background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f172a 100%)',
              boxShadow: 'inset 0 0 50px rgba(0,0,0,0.8), 0 0 30px rgba(255,215,0,0.3)'
            }}
          />
          {isSpinning && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-ping rounded-lg"></div>
          )}
        </div>

        {/* Premium Casino Controls */}
        <div className="bg-gradient-to-r from-red-600 via-red-700 to-red-800 rounded-lg p-4 mt-4 border-4 border-yellow-400 shadow-xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-400/5 to-transparent animate-pulse"></div>
          <div className="flex flex-col lg:flex-row items-center justify-between space-y-4 lg:space-y-0 lg:space-x-4 relative z-10">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-black/30 rounded-lg p-2 border border-yellow-400/50">
                <label className="text-yellow-300 text-sm font-bold">💰 投注金额:</label>
                <Input
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(e.target.value)}
                  min={game.minBet || "1"}
                  max={game.maxBet || "100"}
                  step="0.5"
                  className="w-24 bg-black/80 text-yellow-300 border-yellow-400 focus:border-yellow-300"
                  disabled={isSpinning}
                />
              </div>
              
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBetAmount(game.minBet || "1")}
                  disabled={isSpinning}
                  className="bg-gradient-to-r from-green-600 to-green-700 text-white border-green-400 hover:from-green-500 hover:to-green-600 shadow-lg"
                >
                  🎯 最小
                </Button>
                <Button
                  size="sm"
                  variant="outline"  
                  onClick={() => setBetAmount((parseFloat(betAmount) * 2).toString())}
                  disabled={isSpinning}
                  className="bg-gradient-to-r from-orange-600 to-orange-700 text-white border-orange-400 hover:from-orange-500 hover:to-orange-600 shadow-lg"
                >
                  ⚡ 翻倍
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBetAmount(game.maxBet || "100")}
                  disabled={isSpinning}
                  className="bg-gradient-to-r from-purple-600 to-purple-700 text-white border-purple-400 hover:from-purple-500 hover:to-purple-600 shadow-lg"
                >
                  💎 最大
                </Button>
              </div>
            </div>

            <Button 
              onClick={() => {
                playSound.buttonClick();
                handleSpin();
              }}
              disabled={isSpinning || spinMutation.isPending}
              className="relative overflow-hidden"
              style={{
                background: isSpinning 
                  ? 'linear-gradient(45deg, #666, #999)' 
                  : 'linear-gradient(45deg, #FFD700, #FFA500, #FF6B6B)',
                border: '4px solid #FFD700',
                borderRadius: '15px',
                padding: '15px 30px',
                fontSize: '20px',
                fontWeight: 'bold',
                color: isSpinning ? '#ccc' : '#000',
                textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
                boxShadow: isSpinning 
                  ? '0 4px 15px rgba(0,0,0,0.3)' 
                  : `
                    0 0 20px #FFD700,
                    0 0 40px #FFD700,
                    0 4px 20px rgba(255,215,0,0.5),
                    inset 0 0 15px rgba(255,255,255,0.2)
                  `,
                transform: isSpinning ? 'scale(0.95)' : showWinAnimation ? 'scale(1.1)' : 'scale(1)',
                transition: 'all 0.3s ease',
                animation: showWinAnimation ? 'pulse 1s infinite' : isSpinning ? 'shake 0.5s ease-in-out infinite' : 'none'
              }}
            >
              <div 
                className="absolute inset-0 opacity-20"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)',
                  animation: isSpinning ? 'sweep 1s linear infinite' : 'none'
                }}
              />
              {isSpinning ? (
                <span className="flex items-center space-x-2 relative z-10">
                  <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>🎰</span>
                  <span>转动中...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-2 relative z-10">
                  <span>🎰</span>
                  <span style={{ textShadow: '0 0 10px #FFD700' }}>开始转动</span>
                  <span>🎰</span>
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Slot Machine Result */}
      {gameResult && !isSpinning && (
        <div className="mt-4 p-4 bg-gradient-to-r from-yellow-100 to-orange-100 rounded-lg border-4 border-yellow-300 relative z-10">
          <div className="text-center">
            {lastWin > 0 ? (
              <div className="text-yellow-800 font-bold text-lg">
                🎰 大奖中出！赢得 {lastWin.toFixed(2)} 金币 💰
              </div>
            ) : (
              <div className="text-orange-600">
                🎲 再转一次，财运正在路上！ 🍀
              </div>
            )}
            {gameResult.isBonus && (
              <div className="text-red-600 font-bold mt-2 animate-pulse">
                🎊 触发特殊奖励模式！🎊
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
