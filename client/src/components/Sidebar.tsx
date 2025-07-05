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
    w-32 lg:w-40 bg-transparent backdrop-blur-none border-r-2 border-amber-500/30 flex-shrink-0
    ${isOpen ? 'fixed top-20 left-0 h-full z-40 shadow-2xl lg:relative lg:top-0' : ''}
  `;

  return (
    <aside className={sidebarClasses}>
      <nav className="p-2 lg:p-4">
        <div className="space-y-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={`
                w-full px-2 py-4 lg:px-3 lg:py-5 text-xs lg:text-sm font-bold 
                transition-all duration-300 border-2 backdrop-blur-sm
                golden-hexagon-button
                ${currentSection === item.id 
                  ? 'golden-button-active text-white shadow-lg border-amber-400' 
                  : 'golden-button text-amber-100 hover:golden-button-hover hover:border-amber-400 hover:shadow-md hover:text-white'
                }
              `}
              style={{
                backgroundImage: 'url(/attached_assets/85e7cbf8b7b715c9fc21fbea22196a53fd2027ba4fec0-t42pJX_fw658webp_1751730129610.webp)',
                backgroundSize: '100% 100%',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                borderRadius: '0',
                opacity: currentSection === item.id ? 1 : 0.7
              }}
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
