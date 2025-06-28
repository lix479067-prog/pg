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
          <div key={i} className="bg-white border-2 border-casino-red rounded-lg overflow-hidden animate-pulse">
            <div className="w-full h-32 lg:h-40 bg-gray-200" />
            <div className="p-3 lg:p-4">
              <div className="h-4 bg-gray-200 rounded mb-2" />
              <div className="h-3 bg-gray-200 rounded mb-2" />
              <div className="flex justify-between">
                <div className="h-3 bg-gray-200 rounded w-16" />
                <div className="h-6 w-6 bg-gray-200 rounded-full" />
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
        <div className="text-casino-red text-lg font-semibold mb-2">加载游戏失败</div>
        <p className="text-gray-600">请稍后重试</p>
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-500 text-lg font-semibold mb-2">暂无游戏</div>
        <p className="text-gray-600">更多精彩游戏即将上线</p>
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
