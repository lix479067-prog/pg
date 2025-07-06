interface GameGridProps {
  category: string;
}

export default function GameGrid({ category }: GameGridProps) {
  // Placeholder while integrating external PG API
  const categoryName = category === 'pg' ? 'PG电子游戏' : 'WG电子捕鱼';
  
  return (
    <div className="text-center py-12">
      <div 
        className="text-2xl font-bold mb-4"
        style={{
          color: '#F59E0B',
          textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 12px rgba(251,191,36,0.8)',
          fontWeight: '900',
          letterSpacing: '0.8px'
        }}
      >
        {categoryName}游戏集成中
      </div>
      <p 
        className="text-lg font-bold mb-6"
        style={{
          color: '#FBBF24',
          textShadow: '0 1px 3px rgba(0,0,0,0.7), 0 0 8px rgba(251,191,36,0.6)',
          fontWeight: '700'
        }}
      >
        正在对接外部游戏API，敬请期待
      </p>
      <div className="flex justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-400 border-t-transparent"></div>
      </div>
    </div>
  );
}