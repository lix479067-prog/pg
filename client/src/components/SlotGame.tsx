import { useState, useRef, useEffect } from "react";
import { Game } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
        toast({
          title: "恭喜中奖！",
          description: `您赢得了 ${data.winAmount.toFixed(2)} 金币！`,
        });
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

    // Clear canvas
    ctx.fillStyle = '#1a202c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw slot machine frame
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    // Draw reels
    const reelWidth = (canvas.width - 80) / 5;
    const reelHeight = (canvas.height - 80) / 3;

    for (let reel = 0; reel < 5; reel++) {
      for (let row = 0; row < 3; row++) {
        const x = 40 + reel * reelWidth;
        const y = 40 + row * reelHeight;

        // Draw reel background
        ctx.fillStyle = isSpinning && (!gameResult || Math.random() > 0.5) ? '#4a5568' : '#f7fafc';
        ctx.fillRect(x, y, reelWidth - 2, reelHeight - 2);

        // Draw symbol
        ctx.fillStyle = '#2d3748';
        ctx.font = `${Math.min(reelWidth, reelHeight) * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        let symbol = '🎰';
        if (gameResult && !isSpinning) {
          symbol = gameResult.reels[reel]?.[row] || '🎰';
        } else if (isSpinning) {
          const symbols = ['🍎', '🍊', '🍋', '🍇', '🍒', '🔔', '💎', '7️⃣'];
          symbol = symbols[Math.floor(Math.random() * symbols.length)];
        }

        ctx.fillText(
          symbol,
          x + reelWidth / 2,
          y + reelHeight / 2
        );

        // Highlight winning lines
        if (gameResult && gameResult.lines && gameResult.lines.includes(row + 1)) {
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 3;
          ctx.strokeRect(x - 1, y - 1, reelWidth, reelHeight);
        }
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
    <div className="w-full h-full bg-gradient-to-b from-yellow-600 to-red-700 rounded-lg p-4 relative">
      {/* Slot Machine Frame */}
      <div className="bg-gradient-to-b from-gray-300 to-gray-600 rounded-lg p-6 shadow-2xl">
        {/* Top Display */}
        <div className="bg-black rounded-lg p-4 mb-4 border-4 border-yellow-400">
          <div className="text-center">
            <div className="text-yellow-400 text-xl font-bold mb-2">{game.name}</div>
            <div className="flex justify-between text-green-400 text-sm">
              <span>余额: {user?.balance || '0.00'}</span>
              <span>最后赢得: {lastWin.toFixed(2)}</span>
            </div>
          </div>
        </div>
        
        {/* Slot Machine Reels */}
        <canvas 
          ref={canvasRef}
          className="w-full h-80 rounded-lg border-8 border-yellow-400 shadow-inner"
          style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
        />

        {/* Game Controls */}
        <div className="bg-gradient-to-b from-red-600 to-red-800 rounded-lg p-4 mt-4 border-4 border-yellow-400">
          <div className="flex flex-col lg:flex-row items-center justify-between space-y-4 lg:space-y-0 lg:space-x-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <label className="text-white text-sm font-medium">投注金额:</label>
                <Input
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(e.target.value)}
                  min={game.minBet || "1"}
                  max={game.maxBet || "100"}
                  step="0.5"
                  className="w-24"
                  disabled={isSpinning}
                />
              </div>
              
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBetAmount(game.minBet || "1")}
                  disabled={isSpinning}
                >
                  最小
                </Button>
                <Button
                  size="sm"
                  variant="outline"  
                  onClick={() => setBetAmount((parseFloat(betAmount) * 2).toString())}
                  disabled={isSpinning}
                >
                  翻倍
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBetAmount(game.maxBet || "100")}
                  disabled={isSpinning}
                >
                  最大
                </Button>
              </div>
            </div>

            <Button 
              onClick={handleSpin}
              disabled={isSpinning || spinMutation.isPending}
              className="bg-yellow-500 hover:bg-yellow-600 text-black px-8 py-3 text-lg font-bold border-4 border-yellow-300 shadow-xl"
            >
              {isSpinning ? "🎰 转动中..." : "🎰 开始转动"}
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
