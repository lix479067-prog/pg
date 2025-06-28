interface SidebarProps {
  currentSection: string;
  onSectionChange: (section: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function Sidebar({ currentSection, onSectionChange, isOpen }: SidebarProps) {
  const navItems = [
    { id: 'ag', label: 'AG游戏', icon: '🎰' },
    { id: 'wg', label: 'WG电子捕鱼', icon: '🐟' },
    { id: 'pg', label: 'PG游戏', icon: '💎' },
    { id: 'activity', label: '活动', icon: '🎁' },
    { id: 'coins', label: '获取金币', icon: '💰' },
    { id: 'profile', label: '个人中心', icon: '👤' },
    { id: 'service', label: '网页客服', icon: '💬' },
  ];

  const sidebarClasses = `
    w-32 lg:w-40 bg-white border-r-2 border-casino-red flex-shrink-0
    ${isOpen ? 'fixed top-20 left-0 h-full z-40 shadow-lg lg:relative lg:top-0' : ''}
  `;

  return (
    <aside className={sidebarClasses}>
      <nav className="p-2 lg:p-4">
        <div className="space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={`
                w-full px-2 py-3 lg:px-3 lg:py-4 rounded text-xs lg:text-sm font-medium 
                transition-colors border border-casino-red
                ${currentSection === item.id 
                  ? 'bg-casino-red text-white' 
                  : 'bg-white casino-red hover:bg-casino-bg'
                }
              `}
            >
              <div className="flex flex-col items-center space-y-1">
                <span className="text-base lg:text-lg">{item.icon}</span>
                <span className="text-center leading-tight">{item.label}</span>
              </div>
            </button>
          ))}
        </div>
      </nav>
    </aside>
  );
}
