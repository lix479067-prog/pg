import { useState } from "react";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import GameGrid from "@/components/GameGrid";
import GameCanvas from "@/components/GameCanvas";
import { useGameState } from "@/contexts/GameContext";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [currentSection, setCurrentSection] = useState("pg");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { currentGame, closeGame } = useGameState();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  // Debug current game state
  console.log("Home component - currentGame:", currentGame?.name || "null");

  const handleSectionChange = (section: string) => {
    console.log("Section change requested:", section, "isAuthenticated:", isAuthenticated);
    
    // Check if section requires authentication
    const requiresAuth = ['profile', 'coins'];
    
    if (requiresAuth.includes(section) && !isAuthenticated) {
      console.log("Access denied, showing login prompt");
      alert("请先登录 - 访问此功能需要先注册登录账号");
      toast({
        title: "请先登录",
        description: "访问此功能需要先注册登录账号",
        variant: "destructive",
      });
      return;
    }
    
    console.log("Setting current section to:", section);
    setCurrentSection(section);
  };

  return (
    <div className="min-h-screen bg-casino-bg">
      <Header />
      
      <div className="flex">
        <Sidebar 
          currentSection={currentSection}
          onSectionChange={handleSectionChange}
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
        />
        
        <main className="flex-1 p-4 lg:p-6">
          {currentGame ? (
            <GameCanvas 
              game={currentGame}
              onClose={closeGame}
            />
          ) : (
            <>
              {/* Section Header */}
              <div className="mb-6">
                <h2 className="text-xl lg:text-2xl font-bold casino-red mb-2">
                  {currentSection === 'pg' && 'PG电子游戏'}
                  {currentSection === 'wg' && 'WG电子捕鱼'}  
                  {currentSection === 'ag' && 'AG游戏'}
                  {currentSection === 'activity' && '活动中心'}
                  {currentSection === 'coins' && '充值'}
                  {currentSection === 'profile' && '个人中心'}
                  {currentSection === 'service' && '客服中心'}
                </h2>
                <p className="text-gray-600 text-sm lg:text-base">
                  {currentSection === 'pg' && '精选热门电子游戏，公平公正，安全可靠'}
                  {currentSection === 'wg' && '刺激的捕鱼游戏，多人竞技，丰厚奖励'}
                  {currentSection === 'ag' && 'AG平台经典游戏，品质保证'}
                  {currentSection === 'activity' && '丰富活动等你参与，好礼不断'}
                  {currentSection === 'coins' && '安全便捷的充值服务，联系客服办理'}
                  {currentSection === 'profile' && '管理您的账户信息和游戏记录'}
                  {currentSection === 'service' && '24小时在线客服，为您解答疑问'}
                </p>
              </div>

              {(currentSection === 'pg' || currentSection === 'wg') && (
                <GameGrid category={currentSection} />
              )}

              {currentSection === 'ag' && (
                <div className="bg-white border-2 border-casino-red rounded-lg p-8 text-center">
                  <div className="text-6xl mb-6">🚧</div>
                  <h3 className="text-2xl font-bold casino-red mb-4">开发中 尽情期待</h3>
                  <p className="text-gray-600 text-lg mb-6">
                    AG平台经典游戏正在精心开发中<br/>
                    敬请期待更多精彩内容
                  </p>
                  <div className="bg-casino-bg rounded-lg p-4 inline-block">
                    <span className="casino-orange font-semibold">即将上线</span>
                  </div>
                </div>
              )}

              {currentSection === 'activity' && (
                <div className="bg-white border-2 border-casino-red rounded-lg p-6">
                  <h3 className="text-lg font-bold casino-red mb-4">热门活动</h3>
                  <div className="space-y-4">
                    <div className="bg-gradient-to-r from-casino-red to-casino-orange rounded-lg p-4 text-white">
                      <h4 className="font-bold mb-2">新手专享大礼包</h4>
                      <p className="text-sm opacity-90">注册即送1000金币，首充更有300%奖励</p>
                      <button className="mt-3 bg-white casino-red px-4 py-2 rounded font-semibold hover:bg-gray-100 transition-colors">
                        立即领取
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {currentSection === 'coins' && (
                <div className="bg-white border-2 border-casino-red rounded-lg p-8 text-center">
                  <div className="text-6xl mb-6">💬</div>
                  <h3 className="text-2xl font-bold casino-red mb-4">充值服务</h3>
                  <p className="text-gray-600 text-lg mb-6">
                    如需充值服务，请联系我们的专业客服团队<br/>
                    我们将为您提供安全便捷的充值方案
                  </p>
                  <button className="bg-casino-red text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-casino-orange transition-colors">
                    联系客服
                  </button>
                </div>
              )}



              {/* Promotion Banner for game categories */}
              {(currentSection === 'pg' || currentSection === 'wg' || currentSection === 'ag') && (
                <div className="bg-gradient-to-r from-casino-red to-casino-orange rounded-lg p-4 lg:p-6 text-white">
                  <div className="flex items-center justify-between flex-col lg:flex-row gap-4">
                    <div>
                      <h3 className="text-lg lg:text-xl font-bold mb-2">新手专享大礼包</h3>
                      <p className="text-sm lg:text-base opacity-90">注册即送1000金币，首充更有300%奖励</p>
                    </div>
                    <button className="bg-white casino-red px-4 py-2 rounded font-semibold hover:bg-gray-100 transition-colors whitespace-nowrap">
                      立即领取
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>


    </div>
  );
}
