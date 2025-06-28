import { useState } from "react";
import { Game } from "@shared/schema";
import { Button } from "@/components/ui/button";
import SlotGame from "./SlotGame";
import FishingGame from "./FishingGame";

interface GameCanvasProps {
  game: Game;
  onClose: () => void;
}

export default function GameCanvas({ game, onClose }: GameCanvasProps) {
  return (
    <div className="bg-white border-2 border-casino-red rounded-lg p-4 lg:p-6">
      {/* Game Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-bold casino-red">{game.name}</h2>
          <p className="text-sm text-gray-600">
            {game.type === 'slot' ? 'RTP' : '返奖率'}: {game.rtp}% | 
            最小投注: {game.minBet} | 最大投注: {game.maxBet}
          </p>
        </div>
        <Button 
          onClick={onClose}
          variant="outline"
          className="border-casino-red casino-red hover:bg-casino-red hover:text-white"
        >
          ✕ 关闭
        </Button>
      </div>

      {/* Game Content */}
      <div className="game-canvas min-h-[400px] lg:min-h-[500px] rounded-lg overflow-hidden">
        {game.type === 'slot' ? (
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
