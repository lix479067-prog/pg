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
    <div className="w-full h-full bg-gradient-to-b from-blue-800 to-blue-900 rounded-lg p-4">
      {/* Game Canvas */}
      <canvas 
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="w-full h-96 lg:h-80 mb-4 rounded border-2 border-casino-red cursor-crosshair"
        style={{ background: 'linear-gradient(180deg, #0077be 0%, #004d7a 100%)' }}
      />

      {/* Game Controls */}
      <div className="bg-white rounded-lg p-4 flex flex-col lg:flex-row items-center justify-between space-y-4 lg:space-y-0 lg:space-x-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium">投注金额:</label>
            <Input
              type="number"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              min={game.minBet}
              max={game.maxBet}
              step="0.5"
              className="w-24"
              disabled={isFishing}
            />
          </div>
          
          {targetFish && (
            <div className="flex items-center space-x-2 text-sm">
              <span>目标:</span>
              <span className="text-lg">{targetFish.type}</span>
              <span className="text-casino-orange font-medium">{targetFish.value}x</span>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-4">
          <Button
            onClick={() => setTargetFish(null)}
            variant="outline"
            disabled={isFishing}
            size="sm"
          >
            清除目标
          </Button>
          
          <Button 
            onClick={handleFish}
            disabled={isFishing || fishMutation.isPending}
            className="bg-casino-red hover:bg-red-700 text-white px-8 py-3 text-lg font-bold"
          >
            {isFishing ? "捕鱼中..." : "🎣 开始捕鱼"}
          </Button>
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-4 p-4 bg-white rounded-lg">
        <div className="text-center text-sm text-gray-600">
          <p>点击鱼儿选择目标，然后点击"开始捕鱼"按钮。不同的鱼有不同的倍率奖励！</p>
        </div>
      </div>

      {/* Game Result */}
      {gameResult && !isFishing && (
        <div className="mt-4 p-4 bg-white rounded-lg">
          <div className="text-center">
            {lastWin > 0 ? (
              <div className="text-green-600 font-bold text-lg">
                🎣 捕鱼成功！捕获 {gameResult.fishCaught.join('')} 赢得 {lastWin.toFixed(2)} 金币
              </div>
            ) : (
              <div className="text-gray-600">
                鱼儿游走了，再试一次！
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
