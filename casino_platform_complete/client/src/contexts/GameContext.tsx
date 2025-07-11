import { createContext, ReactNode, useContext, useState } from "react";
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

// Context for external game integration
interface GameContextType {
  currentGameId: string | null;
  gameUrl: string | null;
  isLoading: boolean;
  openGame: (gameCode: string, vendorCode?: string) => Promise<void>;
  closeGame: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [currentGameId, setCurrentGameId] = useState<string | null>(null);
  const [gameUrl, setGameUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const openGame = async (gameCode: string, vendorCode: string = 'casino-evolution') => {
    setIsLoading(true);
    try {
      // 调用API获取游戏URL
      const response = await apiRequest('POST', '/api/games/launch', { gameCode, vendorCode });
      const data = await response.json();
      
      if (data.success && data.gameUrl) {
        setCurrentGameId(gameCode);
        setGameUrl(data.gameUrl);
        
        // 在新窗口中打开游戏
        window.open(data.gameUrl, '_blank');
      } else {
        throw new Error(data.message || '启动游戏失败');
      }
    } catch (error: any) {
      console.error('启动游戏失败:', error);
      toast({
        title: '启动游戏失败',
        description: error.message || '请稍后再试',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const closeGame = () => {
    setCurrentGameId(null);
    setGameUrl(null);
  };

  return (
    <GameContext.Provider value={{ 
      currentGameId, 
      gameUrl,
      isLoading,
      openGame, 
      closeGame 
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGameState() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGameState must be used within a GameProvider");
  }
  return context;
}