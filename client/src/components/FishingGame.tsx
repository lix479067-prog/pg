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

interface FishingResult {
  fishCaught: string[];
  multipliers: number[];
  totalMultiplier: number;
}

interface FishingResponse {
  result: FishingResult;
  winAmount: number;
  newBalance: string;
  isWin: boolean;
}

interface Fish {
  id: number;
  type: string;
  x: number;
  y: number;
  speed: number;
  size: number;
  value: number;
}

interface FishingGameProps {
  game: Game;
}

export default function FishingGame({ game }: FishingGameProps) {
  const [betAmount, setBetAmount] = useState(game.minBet || "1.00");
  const [isFishing, setIsFishing] = useState(false);
  const [fish, setFish] = useState<Fish[]>([]);
  const [gameResult, setGameResult] = useState<FishingResult | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);
  const [targetFish, setTargetFish] = useState<Fish | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current user for balance
  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  // Fish mutation
  const fishMutation = useMutation({
    mutationFn: async (data: { betAmount: string; targetFish?: string }) => {
      const response = await apiRequest("POST", `/api/games/${game.id}/fish`, data);
      return response.json() as Promise<FishingResponse>;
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
          title: "捕鱼成功！",
          description: `您捕获了 ${data.result.fishCaught.length} 条鱼，赢得 ${data.winAmount.toFixed(2)} 金币！`,
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "捕鱼失败",
        description: error.message.includes("余额不足") ? "余额不足，请充值后再试" : "捕鱼出现错误，请稍后重试",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsFishing(false);
    },
  });

  // Initialize fish
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const fishTypes = [
      { type: '🐟', value: 2, size: 30 },
      { type: '🐠', value: 3, size: 35 },
      { type: '🐡', value: 5, size: 40 },
      { type: '🦈', value: 10, size: 60 },
      { type: '🐙', value: 8, size: 50 },
      { type: '🦀', value: 6, size: 45 },
      { type: '🐳', value: 20, size: 80 },
      { type: '🐬', value: 15, size: 70 },
    ];

    const newFish: Fish[] = [];
    for (let i = 0; i < 12; i++) {
      const fishType = fishTypes[Math.floor(Math.random() * fishTypes.length)];
      newFish.push({
        id: i,
        type: fishType.type,
        x: Math.random() * (canvas.width - fishType.size),
        y: Math.random() * (canvas.height - fishType.size - 100) + 50, // Leave space for UI
        speed: Math.random() * 2 + 1,
        size: fishType.size,
        value: fishType.value,
      });
    }
    setFish(newFish);
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      // Set canvas size
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;

      // Clear canvas with ocean background
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#0077be');
      gradient.addColorStop(1, '#004d7a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw bubbles
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = 'rgba(173, 216, 230, 0.6)';
        ctx.beginPath();
        ctx.arc(
          Math.random() * canvas.width,
          Math.random() * canvas.height,
          Math.random() * 8 + 2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Update and draw fish
      setFish(prevFish => {
        return prevFish.map(f => {
          let newX = f.x + f.speed;
          if (newX > canvas.width) {
            newX = -f.size;
          }

          // Draw fish
          ctx.font = `${f.size}px Arial`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          // Highlight target fish
          if (targetFish && targetFish.id === f.id) {
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 3;
            ctx.strokeRect(newX - f.size/2, f.y - f.size/2, f.size, f.size);
          }

          ctx.fillText(f.type, newX, f.y);

          // Draw fish value
          ctx.font = '12px Arial';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(`${f.value}x`, newX, f.y + f.size/2 + 15);

          return { ...f, x: newX };
        });
      });

      // Draw fishing net if targeting
      if (targetFish) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(targetFish.x, targetFish.y, targetFish.size + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw game info
      ctx.fillStyle = '#ffffff';
      ctx.font = '16px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(`投注: ${betAmount}`, 20, canvas.height - 60);
      
      if (lastWin > 0) {
        ctx.fillStyle = '#ffd700';
        ctx.fillText(`赢得: ${lastWin.toFixed(2)}`, 150, canvas.height - 60);
      }

      if (user) {
        ctx.fillStyle = '#90ee90';
        ctx.textAlign = 'right';
        ctx.fillText(`余额: ${user.balance}`, canvas.width - 20, canvas.height - 60);
      }

      if (isFishing) {
        ctx.fillStyle = '#ff6b6b';
        ctx.textAlign = 'center';
        ctx.font = '20px Arial';
        ctx.fillText('捕鱼中...', canvas.width / 2, canvas.height - 30);
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [betAmount, lastWin, user, targetFish, isFishing]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isFishing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Find clicked fish
    const clickedFish = fish.find(f => {
      const distance = Math.sqrt((f.x - x) ** 2 + (f.y - y) ** 2);
      return distance <= f.size / 2;
    });

    if (clickedFish) {
      setTargetFish(clickedFish);
    }
  };

  const handleFish = () => {
    console.log("Fish button clicked, user:", user?.username, "betAmount:", betAmount);
    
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

    setIsFishing(true);
    fishMutation.mutate({
      betAmount,
      targetFish: targetFish?.type
    });
  };

  return (
    <div className="w-full h-full bg-gradient-to-b from-cyan-400 to-blue-800 rounded-lg p-4 relative overflow-hidden">
      {/* Ocean Background Decoration */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-10 left-10 text-6xl animate-pulse">🌊</div>
        <div className="absolute top-20 right-20 text-4xl animate-bounce">🐙</div>
        <div className="absolute bottom-20 left-20 text-5xl animate-pulse">🪸</div>
        <div className="absolute bottom-10 right-10 text-3xl animate-bounce">🦀</div>
      </div>
      
      {/* Fishing Boat Header */}
      <div className="bg-gradient-to-r from-amber-600 to-amber-800 rounded-lg p-4 mb-4 border-4 border-amber-300 relative z-10">
        <div className="text-center">
          <div className="text-white text-xl font-bold mb-2">🚤 {game.name} 🚤</div>
          <div className="flex justify-between text-yellow-200 text-sm">
            <span>🪙 余额: {user?.balance || '0.00'}</span>
            <span>🎣 本次收获: {lastWin.toFixed(2)}</span>
          </div>
        </div>
      </div>
      
      {/* Ocean Game Area */}
      <canvas 
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="w-full h-80 rounded-lg border-4 border-blue-300 cursor-crosshair shadow-inner relative z-10"
        style={{ background: 'linear-gradient(180deg, #38bdf8 0%, #0ea5e9 30%, #0284c7 60%, #0369a1 100%)' }}
      />

      {/* Fishing Controls */}
      <div className="bg-gradient-to-r from-teal-600 to-cyan-600 rounded-lg p-4 border-4 border-teal-300 relative z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between space-y-4 lg:space-y-0 lg:space-x-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label className="text-white text-sm font-medium">🎣 鱼饵价格:</label>
              <Input
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                min={game.minBet || "1"}
                max={game.maxBet || "100"}
                step="0.5"
                className="w-24"
                disabled={isFishing}
              />
            </div>
            
            {targetFish && (
              <div className="flex items-center space-x-2 text-sm bg-amber-500 px-3 py-1 rounded-full">
                <span className="text-white">🎯 目标:</span>
                <span className="text-lg">{targetFish.type}</span>
                <span className="text-white font-bold">{targetFish.value}x</span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4">
            <Button
              onClick={() => setTargetFish(null)}
              variant="outline"
              disabled={isFishing}
              size="sm"
              className="bg-red-500 hover:bg-red-600 text-white border-red-300"
            >
              🗑️ 清除目标
            </Button>
            
            <Button 
              onClick={handleFish}
              disabled={isFishing || fishMutation.isPending}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-8 py-3 text-lg font-bold border-4 border-blue-300 shadow-xl"
            >
              {isFishing ? "🎣 捕鱼中..." : "🎣 开始捕鱼"}
            </Button>
          </div>
        </div>
      </div>

      {/* Fishing Instructions */}
      <div className="mt-4 p-4 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-lg border-4 border-blue-200 relative z-10">
        <div className="text-center text-sm text-blue-800">
          <p className="flex items-center justify-center">
            <span className="mr-2">🎣</span>
            点击海洋中的鱼儿选择目标，然后下饵捕鱼
            <span className="ml-2">🐟</span>
          </p>
          <p className="mt-2 flex items-center justify-center">
            <span className="mr-2">💰</span>
            不同的鱼有不同的倍率奖励！越稀有的鱼奖励越高
            <span className="ml-2">🏆</span>
          </p>
        </div>
      </div>

      {/* Fishing Result */}
      {gameResult && !isFishing && (
        <div className="mt-4 p-4 bg-gradient-to-r from-emerald-100 to-teal-100 rounded-lg border-4 border-emerald-300 relative z-10">
          <div className="text-center">
            {lastWin > 0 ? (
              <div className="text-emerald-700 font-bold text-lg">
                🎣 捕鱼成功！捕获 {gameResult.fishCaught.join('')} 赢得 {lastWin.toFixed(2)} 金币 💰
              </div>
            ) : (
              <div className="text-blue-600">
                🌊 鱼儿游走了，再试一次！好运就在下一次 🍀
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
