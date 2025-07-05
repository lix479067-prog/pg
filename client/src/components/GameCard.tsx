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
      className={`bg-white/90 border-2 border-amber-400 rounded-lg overflow-hidden hover:shadow-xl hover:shadow-amber-400/50 transition-all duration-300 hover:border-amber-300 cursor-pointer group relative transform hover:scale-105 ${!game.isActive ? 'opacity-75' : ''}`}
      style={{
        boxShadow: '0 4px 20px rgba(245, 158, 11, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.8)'
      }}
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
          <div className="absolute inset-0 bg-gradient-to-br from-amber-900/80 to-amber-700/80 flex items-center justify-center">
            <div className="text-center">
              <div 
                className="text-lg font-bold mb-1"
                style={{
                  color: '#FBBF24',
                  textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 12px rgba(251,191,36,0.6)',
                  background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 50%, #D97706 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}
              >
                即将开放
              </div>
              <div 
                className="text-sm font-medium"
                style={{
                  color: '#FDE68A',
                  textShadow: '0 1px 2px rgba(0,0,0,0.8)'
                }}
              >
                Coming Soon
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="p-2 md:p-3 lg:p-4 pb-0 md:pb-0 lg:pb-0">
        <h3 
          className="font-bold text-sm md:text-base lg:text-lg mb-1 truncate"
          style={{
            color: '#B45309',
            textShadow: '0 1px 2px rgba(0,0,0,0.5), 0 0 8px rgba(245,158,11,0.6)',
            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}
        >
          {game.name}
        </h3>
        <p className="text-xs lg:text-sm text-amber-700 mb-2 hidden md:block font-medium">
          {game.type === 'slot' && '经典老虎机游戏'}
          {game.type === 'fishing' && '刺激捕鱼游戏'}
        </p>
      </div>
      <button 
        onClick={(e) => {
          e.stopPropagation();
          handleGameClick();
        }}
        className="w-full py-1.5 rounded-b-lg text-sm font-bold transition-all duration-300 transform hover:scale-105 hover:shadow-lg"
        style={{
          background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
          color: 'white',
          textShadow: '0 1px 2px rgba(0,0,0,0.8)',
          boxShadow: '0 2px 8px rgba(245,158,11,0.4), inset 0 1px 0 rgba(255,255,255,0.3)'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 50%, #D97706 100%)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)';
        }}
      >
        立即游戏
      </button>
    </div>
  );
}
