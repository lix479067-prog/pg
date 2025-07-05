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
    <div className="min-h-screen">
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
                <h2 
                  className="text-xl lg:text-2xl font-bold mb-2"
                  style={{
                    color: '#B45309',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 0 12px rgba(245,158,11,0.6)',
                    background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {currentSection === 'pg' && 'PG电子游戏'}
                  {currentSection === 'wg' && 'WG电子捕鱼'}  
                  {currentSection === 'ag' && 'AG游戏'}
                  {currentSection === 'activity' && '活动中心'}
                  {currentSection === 'coins' && '充值'}
                  {currentSection === 'profile' && '个人中心'}
                  {currentSection === 'service' && '客服中心'}
                </h2>
                <p 
                  className="text-sm lg:text-base font-medium"
                  style={{
                    color: '#92400E',
                    textShadow: '0 1px 2px rgba(0,0,0,0.3)'
                  }}
                >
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
                <div className="bg-white/90 border-2 border-amber-400 rounded-lg p-8 text-center shadow-lg shadow-amber-400/30">
                  <div className="text-6xl mb-6">🚧</div>
                  <h3 
                    className="text-2xl font-bold mb-4"
                    style={{
                      color: '#B45309',
                      textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 0 12px rgba(245,158,11,0.6)',
                      background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    开发中 尽情期待
                  </h3>
                  <p className="text-amber-700 text-lg mb-6 font-medium">
                    AG平台经典游戏正在精心开发中<br/>
                    敬请期待更多精彩内容
                  </p>
                  <div 
                    className="rounded-lg p-4 inline-block"
                    style={{
                      background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                      boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
                    }}
                  >
                    <span className="text-white font-bold text-shadow">即将上线</span>
                  </div>
                </div>
              )}

              {currentSection === 'activity' && (
                <div className="bg-white/90 border-2 border-amber-400 rounded-lg p-6 shadow-lg shadow-amber-400/30">
                  <h3 
                    className="text-lg font-bold mb-4"
                    style={{
                      color: '#B45309',
                      textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 0 12px rgba(245,158,11,0.6)',
                      background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    热门活动
                  </h3>
                  <div className="space-y-4">
                    <div 
                      className="rounded-lg p-4 text-white"
                      style={{
                        background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                        boxShadow: '0 4px 12px rgba(245,158,11,0.4)'
                      }}
                    >
                      <h4 className="font-bold mb-2" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
                        新手专享大礼包
                      </h4>
                      <p className="text-sm opacity-90" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>
                        注册即送1000金币，首充更有300%奖励
                      </p>
                      <button 
                        className="mt-3 px-4 py-2 rounded font-bold transition-all duration-300 transform hover:scale-105"
                        style={{
                          background: 'white',
                          color: '#B45309',
                          textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#FEF3C7';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'white';
                        }}
                      >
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
