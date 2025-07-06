import { useState } from "react";
import { Game } from "@shared/schema";
import { Button } from "@/components/ui/button";
import SlotGame from "./SlotGame";
import MahjongSlotGame from "./MahjongSlotGame";
import FishingGame from "./FishingGame";

interface GameCanvasProps {
  game: Game;
  onClose: () => void;
}

export default function GameCanvas({ game, onClose }: GameCanvasProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
      {/* Game Header - 顶部固定栏 */}
      <div className="flex items-center justify-between p-4 bg-black/80 backdrop-blur-sm border-b border-yellow-500/30">
        <div>
          <h2 className="text-lg font-bold text-yellow-400">{game.name}</h2>
          <p className="text-xs text-yellow-300/80">
            投注: {game.minBet}-{game.maxBet}
          </p>
        </div>
        <Button 
          onClick={onClose}
          variant="outline"
          size="sm"
          className="border-yellow-500 text-yellow-400 hover:bg-yellow-500 hover:text-black"
        >
          ✕ 关闭
        </Button>
      </div>

      {/* Game Content - 全屏内容区 */}
      <div className="flex-1 overflow-hidden">
        {game.name === '麻将糊了' ? (
          <MahjongSlotGame game={game} />
        ) : game.type === 'slot' ? (
          <SlotGame game={game} />
        ) : game.type === 'fishing' ? (
          <FishingGame game={game} />
        ) : (
          <div className="flex items-center justify-center h-full text-white">
            <div className="text-center">
              <div className="text-4xl mb-4">🚧</div>
              <h3 className="text-xl font-bold mb-2">游戏开发中</h3>
              <p>该游戏类型正在开发中，敬请期待！</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
