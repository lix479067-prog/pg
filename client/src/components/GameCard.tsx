import { Game } from "@shared/schema";
import { useGameState } from "@/contexts/GameContext";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface GameCardProps {
  game: Game;
}

export default function GameCard({ game }: GameCardProps) {
  const { openGame } = useGameState();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const handleGameClick = () => {
    if (!game.isActive) {
      toast({
        title: "游戏即将开放",
        description: "该游戏正在准备中，敬请期待！",
        variant: "default",
      });
      return;
    }
    
    if (!isAuthenticated) {
      toast({
        title: "请先登录",
        description: "体验游戏前需要先注册登录账号",
        variant: "destructive",
      });
      return;
    }
    openGame(game);
  };

  return (
    <div 
      onClick={handleGameClick}
      className={`bg-white border-2 border-casino-red rounded-lg overflow-hidden hover:shadow-lg transition-all duration-300 hover:border-casino-orange cursor-pointer group relative ${!game.isActive ? 'opacity-75' : ''}`}
    >
      <div className="relative">
        <img 
          src={game.imageUrl || `https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?auto=format&fit=crop&w=400&h=240`}
          alt={game.name}
          className={`w-full h-28 md:h-40 lg:h-48 object-cover group-hover:scale-105 transition-transform duration-300 ${!game.isActive ? 'filter grayscale' : ''}`}
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?auto=format&fit=crop&w=400&h=240`;
          }}
        />
        {!game.isActive && (
          <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center">
            <div className="text-center text-white">
              <div className="text-lg font-bold mb-1">即将开放</div>
              <div className="text-sm">Coming Soon</div>
            </div>
          </div>
        )}
      </div>
      <div className="p-2 md:p-3 lg:p-4 pb-0 md:pb-0 lg:pb-0">
        <h3 className="font-bold text-sm md:text-base lg:text-lg text-gray-800 mb-1 truncate">{game.name}</h3>
        <p className="text-xs lg:text-sm text-gray-600 mb-2 hidden md:block">
          {game.type === 'slot' && '经典老虎机游戏'}
          {game.type === 'fishing' && '刺激捕鱼游戏'}
        </p>
      </div>
      <button 
        onClick={(e) => {
          e.stopPropagation();
          handleGameClick();
        }}
        className="w-full bg-casino-red text-white py-1.5 rounded-b-lg text-sm font-semibold hover:bg-casino-orange transition-colors duration-300"
      >
        立即游戏
      </button>
    </div>
  );
}
