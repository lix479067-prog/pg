import { useQuery } from "@tanstack/react-query";
import GameCard from "./GameCard";
import { Game } from "@shared/schema";

interface GameGridProps {
  category: string;
}

export default function GameGrid({ category }: GameGridProps) {
  const { data: games = [], isLoading, error } = useQuery<Game[]>({
    queryKey: [`/api/games?category=${category}`],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-4 lg:gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white/90 border-2 border-amber-400 rounded-lg overflow-hidden animate-pulse">
            <div className="w-full h-32 lg:h-40 bg-amber-100" />
            <div className="p-3 lg:p-4">
              <div className="h-4 bg-amber-200 rounded mb-2" />
              <div className="h-3 bg-amber-200 rounded mb-2" />
              <div className="flex justify-between">
                <div className="h-3 bg-amber-200 rounded w-16" />
                <div className="h-6 w-6 bg-amber-200 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div 
          className="text-lg font-bold mb-2"
          style={{
            color: '#DC2626',
            textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(220,38,38,0.6)',
            fontWeight: '900',
            letterSpacing: '0.5px'
          }}
        >
          加载游戏失败
        </div>
        <p 
          className="font-bold"
          style={{
            color: '#F59E0B',
            textShadow: '0 1px 3px rgba(0,0,0,0.7), 0 0 8px rgba(251,191,36,0.6)',
            fontWeight: '700'
          }}
        >
          请稍后重试
        </p>
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div className="text-center py-8">
        <div 
          className="text-lg font-bold mb-2"
          style={{
            color: '#F59E0B',
            textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 12px rgba(251,191,36,0.8)',
            fontWeight: '900',
            letterSpacing: '0.8px'
          }}
        >
          暂无游戏
        </div>
        <p 
          className="font-bold"
          style={{
            color: '#FBBF24',
            textShadow: '0 1px 3px rgba(0,0,0,0.7), 0 0 8px rgba(251,191,36,0.6)',
            fontWeight: '700'
          }}
        >
          更多精彩游戏即将上线
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-4 lg:gap-6 mb-8">
      {games.map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
