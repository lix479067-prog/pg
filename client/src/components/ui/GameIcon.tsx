interface GameIconProps {
  gameType: string;
  gameName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function GameIcon({ gameType, gameName, size = 'md', className = '' }: GameIconProps) {
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-16 h-16', 
    lg: 'w-24 h-24'
  };

  // 根据游戏类型和名称生成SVG图标
  const renderIcon = () => {
    if (gameType === 'slot') {
      if (gameName.includes('财神')) {
        return (
          <svg viewBox="0 0 100 100" className={`${sizeClasses[size]} ${className}`}>
            <defs>
              <radialGradient id="goldGradient" cx="50%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFD700" />
                <stop offset="50%" stopColor="#FFA500" />
                <stop offset="100%" stopColor="#FF8C00" />
              </radialGradient>
            </defs>
            <circle cx="50" cy="50" r="45" fill="url(#goldGradient)" stroke="#B8860B" strokeWidth="3"/>
            <text x="50" y="38" textAnchor="middle" fontSize="20" fill="#8B0000" fontWeight="bold">财</text>
            <text x="50" y="62" textAnchor="middle" fontSize="20" fill="#8B0000" fontWeight="bold">神</text>
            <circle cx="50" cy="50" r="40" fill="none" stroke="#FFD700" strokeWidth="2" strokeDasharray="5,5"/>
          </svg>
        );
      } else if (gameName.includes('龙')) {
        return (
          <svg viewBox="0 0 100 100" className={`${sizeClasses[size]} ${className}`}>
            <defs>
              <linearGradient id="dragonGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#DC143C" />
                <stop offset="50%" stopColor="#B22222" />
                <stop offset="100%" stopColor="#8B0000" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="45" fill="url(#dragonGradient)" stroke="#FFD700" strokeWidth="3"/>
            <text x="50" y="58" textAnchor="middle" fontSize="24" fill="#FFD700" fontWeight="bold">龙</text>
            <path d="M20 30 Q30 20 40 30 Q50 15 60 30 Q70 20 80 30" stroke="#FFD700" strokeWidth="2" fill="none"/>
            <path d="M20 70 Q30 80 40 70 Q50 85 60 70 Q70 80 80 70" stroke="#FFD700" strokeWidth="2" fill="none"/>
          </svg>
        );
      } else {
        return (
          <svg viewBox="0 0 100 100" className={`${sizeClasses[size]} ${className}`}>
            <defs>
              <linearGradient id="slotGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF6B6B" />
                <stop offset="50%" stopColor="#FF5252" />
                <stop offset="100%" stopColor="#E53935" />
              </linearGradient>
            </defs>
            <rect x="15" y="20" width="70" height="60" rx="10" fill="url(#slotGradient)" stroke="#FFD700" strokeWidth="3"/>
            <rect x="25" y="30" width="15" height="40" rx="5" fill="#FFD700"/>
            <rect x="42.5" y="30" width="15" height="40" rx="5" fill="#FFD700"/>
            <rect x="60" y="30" width="15" height="40" rx="5" fill="#FFD700"/>
            <text x="50" y="88" textAnchor="middle" fontSize="8" fill="#FFD700" fontWeight="bold">SLOT</text>
          </svg>
        );
      }
    } else if (gameType === 'fishing') {
      return (
        <svg viewBox="0 0 100 100" className={`${sizeClasses[size]} ${className}`}>
          <defs>
            <radialGradient id="oceanGradient" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#87CEEB" />
              <stop offset="50%" stopColor="#4682B4" />
              <stop offset="100%" stopColor="#191970" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="45" fill="url(#oceanGradient)" stroke="#00CED1" strokeWidth="3"/>
          <path d="M30 45 Q40 35 50 45 Q60 35 70 45" stroke="#00CED1" strokeWidth="2" fill="none"/>
          <path d="M25 55 Q35 65 50 55 Q65 65 75 55" stroke="#00CED1" strokeWidth="2" fill="none"/>
          <ellipse cx="45" cy="50" rx="8" ry="5" fill="#FFD700"/>
          <circle cx="42" cy="48" r="1.5" fill="#000"/>
          <path d="M25 40 L35 45 M35 45 L30 50" stroke="#8B4513" strokeWidth="2" fill="none"/>
          <text x="50" y="88" textAnchor="middle" fontSize="6" fill="#00CED1" fontWeight="bold">FISHING</text>
        </svg>
      );
    } else {
      return (
        <svg viewBox="0 0 100 100" className={`${sizeClasses[size]} ${className}`}>
          <circle cx="50" cy="50" r="45" fill="#666" stroke="#999" strokeWidth="3"/>
          <text x="50" y="58" textAnchor="middle" fontSize="16" fill="#FFF" fontWeight="bold">?</text>
        </svg>
      );
    }
  };

  return renderIcon();
}