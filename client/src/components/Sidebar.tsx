interface SidebarProps {
  currentSection: string;
  onSectionChange: (section: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function Sidebar({ currentSection, onSectionChange, isOpen }: SidebarProps) {
  const navItems = [
    { id: 'ag', label: 'AG游戏' },
    { id: 'wg', label: 'WG电子捕鱼' },
    { id: 'pg', label: 'PG游戏' },
    { id: 'activity', label: '活动' },
    { id: 'coins', label: '充值' },
    { id: 'profile', label: '个人中心' },
    { id: 'service', label: '网页客服' },
  ];

  const sidebarClasses = `
    w-32 lg:w-40 bg-transparent backdrop-blur-none border-none flex-shrink-0
    ${isOpen ? 'fixed top-20 left-0 h-full z-40 lg:relative lg:top-0' : ''}
  `;

  return (
    <aside className={sidebarClasses}>
      <nav className="p-1 lg:p-2">
        <div className="space-y-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={`
                w-full px-3 py-6 lg:px-4 lg:py-7 text-sm lg:text-base font-bold 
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
        </div>
      </nav>
    </aside>
  );
}
