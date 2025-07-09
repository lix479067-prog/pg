import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useGameState } from "@/contexts/GameContext";
import { apiRequest } from "@/lib/queryClient";

interface GameGridProps {
  category: string;
}

interface Game {
  provider: string;
  vendorCode: string;
  gameId: string;
  gameCode: string;
  gameName: string;
  slug: string;
  thumbnail: string;
  isNew: boolean;
  underMaintenance: boolean;
}

export default function GameGrid({ category }: GameGridProps) {
  const { openGame } = useGameState();
  
  // 获取游戏列表
  const { data: games, isLoading, error } = useQuery<Game[]>({
    queryKey: [`/api/games/list/${category}`],
    queryFn: async () => {
      const vendorCode = 'slot-pgsoft';
      const res = await apiRequest('POST', `/api/games/list`, {
        vendorCode,
        language: 'zh'
      });
      const data = await res.json();
      return data.games || [];
    },
    enabled: category === 'pg', // 目前只支持PG游戏
    staleTime: 5 * 60 * 1000, // 5分钟缓存
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
      </div>
    );
  }

  if (error || !games || games.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-amber-400 font-bold">
          暂无游戏数据
        </p>
      </div>
    );
  }

  const handleGameClick = async (game: Game) => {
    try {
      await openGame(game.gameCode, game.vendorCode);
    } catch (error) {
      console.error('Failed to open game:', error);
    }
  };

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-1 sm:gap-2 px-1 sm:px-2">
      {games.map((game) => (
        <div
          key={game.gameCode}
          className="relative cursor-pointer transform transition-transform hover:scale-105"
          onClick={() => handleGameClick(game)}
        >
          <div className="rounded-lg overflow-hidden border-2 border-amber-600 shadow-lg"
               style={{
                 boxShadow: '0 0 20px rgba(251,191,36,0.4), inset 0 0 10px rgba(251,191,36,0.2)'
               }}>
            <img
              src={game.thumbnail}
              alt={game.gameName}
              className="w-full h-28 sm:h-32 lg:h-36 object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/placeholder-game.png';
              }}
            />
            <div className="p-1 sm:p-2 bg-gradient-to-b from-amber-900/80 to-amber-950/90">
              <h3 className="text-xs sm:text-sm font-bold text-amber-300 truncate">
                {game.gameName}
              </h3>
              {game.isNew && (
                <span className="absolute top-1 right-1 bg-red-600 text-white text-xs px-1 py-0.5 rounded">
                  新游戏
                </span>
              )}
              {game.underMaintenance && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg">
                  <span className="text-amber-400 font-bold text-xs sm:text-sm">维护中</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}