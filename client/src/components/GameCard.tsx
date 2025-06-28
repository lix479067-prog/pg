import { Game } from "@shared/schema";
import { useGameState } from "@/hooks/useGameState";

interface GameCardProps {
  game: Game;
}

export default function GameCard({ game }: GameCardProps) {
  const { openGame } = useGameState();

  const handleGameClick = () => {
    openGame(game);
  };

  return (
    <div 
      onClick={handleGameClick}
      className="bg-white border-2 border-casino-red rounded-lg overflow-hidden hover:shadow-lg transition-all duration-300 hover:border-casino-orange cursor-pointer group"
    >
      <img 
        src={game.imageUrl || `https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?auto=format&fit=crop&w=400&h=240`}
        alt={game.name}
        className="w-full h-20 md:h-32 lg:h-40 object-cover group-hover:scale-105 transition-transform duration-300"
        onError={(e) => {
          (e.target as HTMLImageElement).src = `https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?auto=format&fit=crop&w=400&h=240`;
        }}
      />
      <div className="p-2 md:p-3 lg:p-4">
        <h3 className="font-bold text-sm md:text-base lg:text-lg text-gray-800 mb-1 truncate">{game.name}</h3>
        <p className="text-xs lg:text-sm text-gray-600 mb-2 hidden md:block">
          {game.type === 'slot' && '经典老虎机游戏'}
          {game.type === 'fishing' && '刺激捕鱼游戏'}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-xs casino-orange font-medium">
            RTP: {game.rtp}%
          </span>
          <div className="text-casino-red text-sm md:text-lg lg:text-xl group-hover:casino-orange transition-colors">
            ▶️
          </div>
        </div>
      </div>
    </div>
  );
}
