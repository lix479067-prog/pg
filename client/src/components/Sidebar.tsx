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
    { id: 'coins', label: '充值', icon: '💰' },
    { id: 'profile', label: '个人中心', icon: '👤' },
    { id: 'service', label: '网页客服', icon: '💬' },
  ];

  const sidebarClasses = `
    w-32 lg:w-40 bg-white/90 backdrop-blur-sm border-r-2 border-amber-500/70 flex-shrink-0
    ${isOpen ? 'fixed top-20 left-0 h-full z-40 shadow-2xl lg:relative lg:top-0' : ''}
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
                transition-all duration-300 border border-amber-500/50 backdrop-blur-sm
                ${currentSection === item.id 
                  ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg border-amber-400' 
                  : 'bg-white/80 text-amber-800 hover:bg-amber-50/80 hover:border-amber-400 hover:shadow-md'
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
