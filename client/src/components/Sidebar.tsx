import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useI18n } from "@/lib/i18n";

interface SidebarProps {
  currentSection: string;
  onSectionChange: (section: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function Sidebar({ currentSection, onSectionChange }: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { t } = useI18n();
  
  const navItems = [
    { id: 'ag', label: 'AG' + t.nav.games },
    { id: 'pg', label: 'PG' + t.nav.games },
    { id: 'activity', label: t.nav.activity },
    { id: 'coins', label: t.nav.recharge },
    { id: 'profile', label: t.nav.profile },
    { id: 'service', label: t.nav.customerService },
  ];

  const handleSectionChange = (section: string) => {
    onSectionChange(section);
    setIsExpanded(false); // 选择功能后自动隐藏侧边栏
  };

  return (
    <>
      {/* 浮动菜单按钮 */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="fixed top-24 left-4 z-50 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shadow-lg transition-all duration-300"
        style={{
          background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
          boxShadow: '0 4px 16px rgba(245,158,11,0.4)',
          border: '2px solid rgba(251,191,36,0.3)'
        }}
      >
        {isExpanded ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* 遮罩层 */}
      {isExpanded && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsExpanded(false)}
        />
      )}

      {/* 滑动侧边栏 */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 bg-black/80 backdrop-blur-sm z-50 
        transform transition-transform duration-300 ease-in-out
        ${isExpanded ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="pt-20 px-4">
          <nav className="space-y-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSectionChange(item.id)}
                className={`
                  w-full px-4 py-4 text-base font-bold 
                  transition-all duration-300 border-0 backdrop-blur-none
                  golden-hexagon-button flex items-center justify-center
                  ${currentSection === item.id 
                    ? 'golden-button-active text-white shadow-lg' 
                    : 'golden-button text-amber-100 hover:golden-button-hover hover:shadow-md hover:text-white'
                  }
                `}
                style={{
                  backgroundImage: 'url(/attached_assets/花瓣素材_矢量金色按钮免抠元素_193294574_1751730937499.png)',
                  backgroundSize: '120% 120%',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  borderRadius: '0',
                  opacity: currentSection === item.id ? 1 : 0.8,
                  border: 'none',
                  outline: 'none'
                }}
              >
                <span className="text-center leading-tight sidebar-text-shadow">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
