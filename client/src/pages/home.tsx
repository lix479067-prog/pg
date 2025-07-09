import { useState } from "react";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import GameGrid from "@/components/GameGrid";
import PersonalCenter from "@/components/PersonalCenter";

import { useGameState } from "@/contexts/GameContext";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [currentSection, setCurrentSection] = useState("pg");
  const { currentGameId, closeGame } = useGameState();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  // Debug current game state
  console.log("Home component - currentGameId:", currentGameId || "null");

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
      
      <Sidebar 
        currentSection={currentSection}
        onSectionChange={handleSectionChange}
        isOpen={false}
        onToggle={() => {}}
      />
      
      <main className="w-full p-4 lg:p-6 bg-transparent">
        {/* Section Header */}
        <div className="mb-6">
          <h2 
            className="text-xl lg:text-2xl font-bold mb-2"
            style={{
              color: '#F59E0B',
              textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 15px rgba(251,191,36,0.9), 0 0 30px rgba(251,191,36,0.4)',
              fontWeight: '900',
              letterSpacing: '1px'
            }}
          >
            {currentSection === 'pg' && 'PG电子游戏'}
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
            {currentSection === 'ag' && 'AG平台经典游戏，品质保证'}
            {currentSection === 'activity' && '丰富活动等你参与，好礼不断'}
            {currentSection === 'coins' && '安全便捷的充值服务，联系客服办理'}
            {currentSection === 'profile' && '管理您的账户信息和游戏记录'}
            {currentSection === 'service' && '24小时在线客服，为您解答疑问'}
          </p>
        </div>

        {currentSection === 'pg' && (
          <GameGrid category={currentSection} />
        )}

        {currentSection === 'ag' && (
          <div className="bg-white/90 border-2 border-amber-400 rounded-lg p-8 text-center shadow-lg shadow-amber-400/30">
            <div className="text-6xl mb-6">🚧</div>
            <h3 
              className="text-2xl font-bold mb-4"
              style={{
                color: '#F59E0B',
                textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
                fontWeight: '900',
                letterSpacing: '1.5px'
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
          <div className="bg-white/90 border-2 border-amber-400 rounded-lg p-8 text-center shadow-lg shadow-amber-400/30">
            <div className="text-6xl mb-6">🎯</div>
            <h3 
              className="text-2xl font-bold mb-4"
              style={{
                color: '#F59E0B',
                textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
                fontWeight: '900',
                letterSpacing: '1.5px'
              }}
            >
              活动中心
            </h3>
            <p className="text-amber-700 text-lg mb-6 font-medium">
              精彩活动即将推出<br/>
              敬请期待更多惊喜
            </p>
            <div 
              className="rounded-lg p-4 inline-block"
              style={{
                background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
              }}
            >
              <span className="text-white font-bold text-shadow">敬请期待</span>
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
        
        {currentSection === 'profile' && (
          <PersonalCenter />
        )}

        {currentSection === 'service' && (
          <div className="bg-white/90 border-2 border-amber-400 rounded-lg p-8 text-center shadow-lg shadow-amber-400/30">
            <div className="text-6xl mb-6">🎧</div>
            <h3 
              className="text-2xl font-bold mb-4"
              style={{
                color: '#F59E0B',
                textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
                fontWeight: '900',
                letterSpacing: '1.5px'
              }}
            >
              客服中心
            </h3>
            <p className="text-amber-700 text-lg mb-6 font-medium">
              如需帮助，请联系我们的专业客服团队<br/>
              我们将为您提供专业的技术支持
            </p>
            <div 
              className="rounded-lg p-4 inline-block"
              style={{
                background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
              }}
            >
              <span className="text-white font-bold text-shadow">在线客服</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}