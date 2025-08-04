import { useState } from 'react';
import { Menu, X, ChevronRight, ChevronDown } from 'lucide-react';
import { useI18n } from "@/lib/i18n";

interface SidebarProps {
  currentSection: string;
  onSectionChange: (section: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

// 老虎机游戏供应商列表
const slotVendors = [
  { code: 'slot-pgsoft', name: 'PG', gameCount: 135 },
  { code: 'slot-cq9', name: 'CQ9', gameCount: 167 },
  { code: 'slot-jili', name: 'JILI', gameCount: 78 },
  { code: 'slot-jdb', name: 'JDB', gameCount: 54 },
  { code: 'slot-pragmatic', name: 'Pragmatic' },
  { code: 'slot-habanero', name: 'Habanero' },
  { code: 'slot-dreamtech', name: 'DreamTech' },
  { code: 'slot-booongo', name: 'Booongo' },
  { code: 'slot-hacksaw', name: 'Hacksaw' },
  { code: 'slot-evoplay', name: 'Evoplay' },
  { code: 'slot-fachai', name: 'FaChai' },
  { code: 'slot-3oaks', name: '3Oaks' },
  { code: 'slot-rubyplay', name: 'Ruby' },
  { code: 'slot-playson', name: 'Playson' },
  { code: 'slot-tada', name: 'TADA' },
  { code: 'slot-popiplay', name: 'Popiplay' },
  { code: 'slot-mascot', name: 'Mascot' },
  { code: 'slot-popok', name: 'PopOk' },
  { code: 'slot-homeslot', name: '金鸡报喜' }
];

export default function Sidebar({ currentSection, onSectionChange }: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isElectronicExpanded, setIsElectronicExpanded] = useState(false);
  const { t } = useI18n();
  
  const navItems = [
    { id: 'ag', label: 'AG' + t.nav.games },
    { id: 'electronic', label: t.nav.electronicGames, hasSubmenu: true },
    { id: 'fishing', label: t.nav.fishingGames },
    { id: 'mini', label: t.nav.miniGames },
    { id: 'activity', label: t.nav.activity },
    { id: 'coins', label: t.nav.recharge },
    { id: 'profile', label: t.nav.profile },
    { id: 'service', label: t.nav.customerService },
  ];

  const handleSectionChange = (section: string) => {
    if (section === 'electronic') {
      // 切换电子游戏子菜单展开状态
      setIsElectronicExpanded(!isElectronicExpanded);
    } else if (section.startsWith('slot-')) {
      // 选择具体的老虎机供应商
      onSectionChange(section);
      setIsExpanded(false);
    } else if (section === 'ag') {
      // AG游戏使用 live-ag 作为实际的 section
      onSectionChange('live-ag');
      setIsExpanded(false);
    } else {
      onSectionChange(section);
      setIsExpanded(false);
    }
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
        fixed top-0 left-0 h-full w-48 bg-black/80 backdrop-blur-sm z-50 
        transform transition-transform duration-300 ease-in-out overflow-y-auto
        ${isExpanded ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="pt-20 px-4 pb-8">
          <nav className="space-y-4">
            {navItems.map((item) => (
              <div key={item.id}>
                <button
                  onClick={() => handleSectionChange(item.id)}
                  className={`
                    w-full px-4 py-4 text-base font-bold 
                    transition-all duration-300 border-0 backdrop-blur-none
                    golden-hexagon-button flex items-center justify-between
                    ${currentSection === item.id || 
                     (item.id === 'electronic' && currentSection.startsWith('slot-')) ||
                     (item.id === 'ag' && currentSection === 'live-ag')
                      ? 'golden-button-active text-white shadow-lg' 
                      : 'golden-button text-amber-100 hover:golden-button-hover hover:shadow-md hover:text-white'
                    }
                  `}
                  style={{
                    backgroundImage: 'url(/attached_assets/golden_button_compressed.png)',
                    backgroundSize: '120% 120%',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                    borderRadius: '0',
                    opacity: currentSection === item.id || 
                            (item.id === 'electronic' && currentSection.startsWith('slot-')) ||
                            (item.id === 'ag' && currentSection === 'live-ag') ? 1 : 0.8,
                    border: 'none',
                    outline: 'none'
                  }}
                >
                  <span className="text-center flex-1 leading-tight sidebar-text-shadow">{item.label}</span>
                  {item.hasSubmenu && (
                    <span className="ml-2">
                      {isElectronicExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </span>
                  )}
                </button>
                
                {/* 电子游戏子菜单 */}
                {item.id === 'electronic' && isElectronicExpanded && (
                  <div className="mt-2 ml-4 space-y-2 max-h-96 overflow-y-auto">
                    {slotVendors.map((vendor) => (
                      <button
                        key={vendor.code}
                        onClick={() => handleSectionChange(vendor.code)}
                        className={`
                          w-full px-3 py-2 text-sm font-medium text-left
                          transition-all duration-300
                          ${currentSection === vendor.code
                            ? 'bg-amber-600/30 text-white' 
                            : 'bg-black/40 text-amber-200 hover:bg-amber-600/20 hover:text-white'
                          }
                        `}
                        style={{
                          borderLeft: currentSection === vendor.code ? '3px solid #f59e0b' : '3px solid transparent'
                        }}
                      >
                        {vendor.name}
                        {vendor.gameCount && <span className="text-xs ml-1">({vendor.gameCount})</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
