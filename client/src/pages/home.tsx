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
import { useI18n } from "@/lib/i18n";

export default function Home() {
  const [currentSection, setCurrentSection] = useState("slot-pgsoft"); // 默认显示PG电子游戏
  const { currentGameId, closeGame } = useGameState();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  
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
      alert(`${t.auth.loginTitle} - ${t.auth.loginTitle}`);
      toast({
        title: t.auth.loginTitle,
        description: t.auth.loginTitle,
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

        {/* 电子游戏（老虎机）供应商 */}
        {currentSection.startsWith('slot-') && (
          <GameGrid category={currentSection} vendorCode={currentSection} />
        )}
        
        {/* 捕鱼游戏 */}
        {currentSection === 'fishing' && (
          <GameGrid category={currentSection} vendorCode="fishing-jdb" />
        )}
        
        {/* 迷你游戏 */}
        {currentSection === 'mini' && (
          <GameGrid category={currentSection} vendorCode="mini-aviator" />
        )}

        {currentSection === 'ag' && (
          <div 
            className="relative rounded-lg overflow-hidden text-center shadow-lg shadow-amber-400/30"
            style={{
              minHeight: '400px',
              backgroundImage: 'url(/attached_assets/couple_bg_compressed.jpg)',
              backgroundPosition: 'center',
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat'
            }}
          >
            <div 
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.5) 100%)'
              }}
            />
            <div className="relative z-10 p-8 flex flex-col items-center justify-center h-full" style={{ minHeight: '400px' }}>
              <h3 
                className="text-4xl lg:text-5xl font-bold mb-6"
                style={{
                  color: '#FFFFFF',
                  textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
                  fontWeight: '900',
                  letterSpacing: '2px'
                }}
              >
                {t.activity.comingSoon}
              </h3>
              <p className="text-white text-xl lg:text-2xl mb-8 font-medium">
                {t.activity.comingSoon}<br/>
                {t.activity.comingSoon}
              </p>
              <div 
                className="rounded-lg px-8 py-4 inline-block"
                style={{
                  background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                  boxShadow: '0 4px 12px rgba(245,158,11,0.6)'
                }}
              >
                <span className="text-white font-bold text-xl">{t.activity.comingSoon}</span>
              </div>
            </div>
          </div>
        )}

        {currentSection === 'activity' && (
          <div className="w-full">
            {activitySettings.isActive && (activitySettings.image1Url || activitySettings.image2Url || activitySettings.image3Url) && (
              <div className="space-y-4">
                {/* 显示活动图片 */}
                {activitySettings.image1Url && (
                  <div className="relative w-full">
                    <img 
                      src={activitySettings.image1Url} 
                      alt={`${t.activity.activityCenter}1`} 
                      className="w-full h-auto"
                      style={{ 
                        maxWidth: '100%',
                        display: 'block',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }}
                    />
                  </div>
                )}
                
                {activitySettings.image2Url && (
                  <div className="relative w-full">
                    <img 
                      src={activitySettings.image2Url} 
                      alt={`${t.activity.activityCenter}2`} 
                      className="w-full h-auto"
                      style={{ 
                        maxWidth: '100%',
                        display: 'block',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }}
                    />
                  </div>
                )}
                
                {activitySettings.image3Url && (
                  <div className="relative w-full">
                    <img 
                      src={activitySettings.image3Url} 
                      alt={`${t.activity.activityCenter}3`} 
                      className="w-full h-auto"
                      style={{ 
                        maxWidth: '100%',
                        display: 'block',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }}
                    />
                  </div>
                )}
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
          <div 
            className="relative border-2 border-amber-400 rounded-lg text-center shadow-lg shadow-amber-400/30 overflow-hidden"
            style={{
              backgroundImage: 'url(/attached_assets/service_bg_compressed.jpg)',
              backgroundPosition: 'center',
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
              backgroundColor: '#f0f9ff',
              aspectRatio: '343/515'
            }}
          >
            <div className="absolute inset-0 flex flex-col justify-center items-center z-10 p-2">
              <h3 
                className="text-lg font-bold"
                style={{
                  color: '#F59E0B',
                  textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
                  fontWeight: '900',
                  letterSpacing: '1.5px'
                }}
              >
                客服中心
              </h3>
              <div className="text-white text-sm font-bold whitespace-pre-line my-1"
                style={{
                  textShadow: '2px 2px 4px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.6)'
                }}
              >
                {customerServiceSettings.serviceContent || '如需帮助，请联系我们的专业客服团队\n我们将为您提供专业的技术支持'}
              </div>
              <div className="flex gap-2 justify-center mt-1">
              {customerServiceSettings.onlineServiceUrl && (
                <a 
                  href={customerServiceSettings.onlineServiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg px-4 py-2 inline-block text-white font-bold text-sm text-shadow no-underline hover:opacity-90 transition-opacity"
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
                  className="rounded-lg px-4 py-2 inline-block text-white font-bold text-sm text-shadow no-underline hover:opacity-90 transition-opacity"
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
          </div>
        )}
      </main>
    </div>
  );
}