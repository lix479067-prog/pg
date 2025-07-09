import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import GameGrid from "@/components/GameGrid";
import PersonalCenter from "@/components/PersonalCenter";
import RechargePage from "@/components/RechargePage";

import { useGameState } from "@/contexts/GameContext";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function Home() {
  const [currentSection, setCurrentSection] = useState("pg");
  const { currentGameId, closeGame } = useGameState();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  
  // 客服设置状态
  const [customerServiceSettings, setCustomerServiceSettings] = useState({
    onlineServiceUrl: '',
    telegramUrl: '',
    serviceContent: ''
  });
  
  // 活动设置状态
  const [activitySettings, setActivitySettings] = useState({
    image1Url: '',
    image2Url: '',
    image3Url: '',
    title: '',
    description: '',
    buttonText: '',
    isActive: false
  });

  // Debug current game state
  console.log("Home component - currentGameId:", currentGameId || "null");
  
  // 加载客服设置和活动设置
  useEffect(() => {
    const loadSettings = async () => {
      try {
        // 加载客服设置
        const customerRes = await apiRequest('GET', '/api/settings/customer-service');
        const customerData = await customerRes.json();
        if (customerData.success && customerData.settings) {
          setCustomerServiceSettings(customerData.settings);
        }
        
        // 加载活动设置
        const activityRes = await apiRequest('GET', '/api/settings/activity');
        const activityData = await activityRes.json();
        if (activityData.success && activityData.settings) {
          setActivitySettings(activityData.settings);
        }
      } catch (error) {
        console.error('加载设置失败:', error);
      }
    };
    loadSettings();
  }, []);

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
          <div className="w-full">
            {activitySettings.isActive && (activitySettings.image1Url || activitySettings.image2Url || activitySettings.image3Url) ? (
              <div className="space-y-4">
                {/* 显示活动图片 */}
                {activitySettings.image1Url && (
                  <div className="bg-white/90 border-2 border-amber-400 rounded-lg shadow-lg shadow-amber-400/30 overflow-hidden">
                    <img 
                      src={activitySettings.image1Url} 
                      alt="活动图片1" 
                      className="w-full h-auto object-contain"
                      style={{ maxHeight: '80vh' }}
                    />
                  </div>
                )}
                
                {activitySettings.image2Url && (
                  <div className="bg-white/90 border-2 border-amber-400 rounded-lg shadow-lg shadow-amber-400/30 overflow-hidden">
                    <img 
                      src={activitySettings.image2Url} 
                      alt="活动图片2" 
                      className="w-full h-auto object-contain"
                      style={{ maxHeight: '80vh' }}
                    />
                  </div>
                )}
                
                {activitySettings.image3Url && (
                  <div className="bg-white/90 border-2 border-amber-400 rounded-lg shadow-lg shadow-amber-400/30 overflow-hidden">
                    <img 
                      src={activitySettings.image3Url} 
                      alt="活动图片3" 
                      className="w-full h-auto object-contain"
                      style={{ maxHeight: '80vh' }}
                    />
                  </div>
                )}
                
                {/* 显示活动标题、描述和按钮（如果有） */}
                {(activitySettings.title || activitySettings.description || activitySettings.buttonText) && (
                  <div className="bg-white/90 border-2 border-amber-400 rounded-lg p-8 text-center shadow-lg shadow-amber-400/30">
                    {activitySettings.title && (
                      <h3 
                        className="text-2xl font-bold mb-4"
                        style={{
                          color: '#F59E0B',
                          textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
                          fontWeight: '900',
                          letterSpacing: '1.5px'
                        }}
                      >
                        {activitySettings.title}
                      </h3>
                    )}
                    
                    {activitySettings.description && (
                      <p className="text-amber-700 text-lg mb-6 font-medium whitespace-pre-line">
                        {activitySettings.description}
                      </p>
                    )}
                    
                    {activitySettings.buttonText && (
                      <div 
                        className="rounded-lg p-4 inline-block cursor-pointer hover:opacity-90 transition-opacity"
                        style={{
                          background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                          boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
                        }}
                      >
                        <span className="text-white font-bold text-shadow">{activitySettings.buttonText}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* 默认显示（当没有活动或活动未启用时） */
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
          </div>
        )}

        {currentSection === 'coins' && (
          <RechargePage />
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
            <div className="text-amber-700 text-lg mb-6 font-medium whitespace-pre-line">
              {customerServiceSettings.serviceContent || '如需帮助，请联系我们的专业客服团队\n我们将为您提供专业的技术支持'}
            </div>
            <div className="flex gap-4 justify-center">
              {customerServiceSettings.onlineServiceUrl && (
                <a 
                  href={customerServiceSettings.onlineServiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg px-6 py-3 inline-block text-white font-bold text-shadow no-underline hover:opacity-90 transition-opacity"
                  style={{
                    background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                    boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
                  }}
                >
                  在线客服
                </a>
              )}
              {customerServiceSettings.telegramUrl && (
                <a 
                  href={customerServiceSettings.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg px-6 py-3 inline-block text-white font-bold text-shadow no-underline hover:opacity-90 transition-opacity"
                  style={{
                    background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 50%, #1E40AF 100%)',
                    boxShadow: '0 2px 8px rgba(59,130,246,0.4)'
                  }}
                >
                  Telegram客服
                </a>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}