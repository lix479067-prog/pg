import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useGameState } from "@/contexts/GameContext";
import { apiRequest } from "@/lib/queryClient";
import { useI18n } from "@/lib/i18n";

interface GameGridProps {
  category: string;
  vendorCode?: string; // 添加可选的vendorCode属性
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

// 供应商名称映射
const vendorNames: Record<string, string> = {
  'slot-pgsoft': 'PG电子',
  'slot-cq9': 'CQ9',
  'slot-jili': 'JILI',
  'slot-jdb': 'JDB',
  'slot-pragmatic': 'Pragmatic',
  'slot-habanero': 'Habanero',
  'slot-dreamtech': 'DreamTech',
  'slot-booongo': 'Booongo',
  'slot-hacksaw': 'Hacksaw',
  'slot-evoplay': 'Evoplay',
  'slot-fachai': 'FaChai',
  'slot-3oaks': '3Oaks',
  'slot-rubyplay': 'Ruby',
  'slot-playson': 'Playson',
  'slot-tada': 'TADA',
  'slot-popiplay': 'Popiplay',
  'slot-mascot': 'Mascot',
  'slot-popok': 'PopOk',
  'slot-homeslot': '金鸡报喜',
  'fishing-jdb': 'JDB捕鱼',
  'mini-aviator': 'Aviator',
  'live-ag': 'AG真人',
  'casino-ag': 'AG真人'
};

export default function GameGrid({ category, vendorCode }: GameGridProps) {
  const { openGame } = useGameState();
  const { t, language } = useI18n();
  
  // 获取当前供应商的实际代码
  const actualVendorCode = vendorCode || (category === 'pg' ? 'slot-pgsoft' : category);
  const vendorName = vendorNames[actualVendorCode] || actualVendorCode;
  
  // 获取游戏列表
  const { data: games, isLoading, error } = useQuery<Game[]>({
    queryKey: [`/api/games/list/${actualVendorCode}/${language}`], // 添加语言到缓存键
    queryFn: async () => {
      const res = await apiRequest('POST', `/api/games/list`, {
        vendorCode: actualVendorCode,
        language: language // 使用当前选择的语言
      });
      const data = await res.json();
      return data.games || [];
    },
    enabled: !!actualVendorCode, // 当有vendorCode时才启用
    staleTime: 10 * 60 * 1000, // 10分钟缓存
    refetchOnMount: false, // 组件挂载时不重新获取，使用缓存
    refetchOnWindowFocus: false, // 窗口聚焦时不重新获取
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
          {t.errors.notFound}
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
          <div className="rounded-lg overflow-hidden border-2 border-amber-600 shadow-lg bg-gray-800"
               style={{
                 boxShadow: '0 0 20px rgba(251,191,36,0.4), inset 0 0 10px rgba(251,191,36,0.2)',
                 minHeight: '120px'
               }}>
            <img
              src={game.thumbnail}
              alt={game.gameName}
              className="w-full h-28 sm:h-32 lg:h-36 object-cover"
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