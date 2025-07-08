import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";
import { useGameState } from "@/contexts/GameContext";

export default function TestGamePage() {
  const { openGame, closeGame, isLoading, gameUrl, currentGameId } = useGameState();
  const [error, setError] = useState<string | null>(null);

  const testGames = [
    { vendorCode: "casino-evolution", gameCode: "lobby", name: "Evolution大厅" },
    { vendorCode: "slot-pragmatic", gameCode: "vs20doghouse", name: "狗屋老虎机" },
    { vendorCode: "mini-crash", gameCode: "mini-crash", name: "Crash小游戏" },
  ];

  const handleTestGame = async (vendorCode: string, gameCode: string) => {
    setError(null);
    try {
      await openGame(gameCode, vendorCode);
    } catch (err: any) {
      setError(err.message || "游戏启动失败");
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>GoldenGateX 游戏测试页面</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>
              服务器IP: 34.169.81.15 (请确保已加入白名单)
            </AlertDescription>
          </Alert>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <h3 className="font-semibold">测试游戏列表：</h3>
            {testGames.map((game) => (
              <div key={game.gameCode} className="flex items-center gap-4">
                <Button
                  onClick={() => handleTestGame(game.vendorCode, game.gameCode)}
                  disabled={isLoading || currentGameId === game.gameCode}
                  className="min-w-[200px]"
                >
                  {isLoading && currentGameId === game.gameCode ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      加载中...
                    </>
                  ) : (
                    `测试 ${game.name}`
                  )}
                </Button>
                <span className="text-sm text-muted-foreground">
                  {game.vendorCode} / {game.gameCode}
                </span>
              </div>
            ))}
          </div>

          {gameUrl && (
            <div className="mt-6">
              <h3 className="font-semibold mb-2">游戏已启动：</h3>
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm break-all mb-4">游戏URL: {gameUrl}</p>
                <iframe
                  src={gameUrl}
                  className="w-full h-[600px] border rounded"
                  allowFullScreen
                />
                <Button onClick={closeGame} className="mt-4" variant="outline">
                  关闭游戏
                </Button>
              </div>
            </div>
          )}

          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h4 className="font-semibold mb-2">API状态检查：</h4>
            <ul className="text-sm space-y-1">
              <li>✅ Balance API - 正常工作</li>
              <li>✅ Transaction API - 已实现</li>
              <li>⏳ Token API - 等待白名单激活</li>
              <li>⏳ Game Launch - 依赖Token认证</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}