import { useState } from 'react';
import { motion } from 'framer-motion';

// 演示用的简单3D卷轴组件
export default function Slot3DDemo() {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);

  // 模拟符号数组
  const symbols = [
    '/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_optimized.webp',
    '/attached_assets/42231fd3211947e3ae87350872c4394e03fcfaf11dafb-h24t1v_optimized.webp',
    '/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_optimized.webp',
    '/attached_assets/39cf095b13359b0d2767494e57044683b37824322ffaf-qRUbx4_optimized.webp',
    '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_optimized.webp',
    '/attached_assets/d2b2e16e98c029bda27ba9ec347591e57f21e25c2913a-5JHiJd_fw658webp_1751818035442.webp',
    '/attached_assets/f7acf0b12e8503b420fb6d246d6c457e2cd8cc5d4aed3-Z3fdZx_fw658webp_1751818041340.webp',
    '/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp',
    '/attached_assets/7e1941d8abd008047560674a36001e26c13f45443bdc3-SaDU60_optimized.webp',
    '/attached_assets/9337e7573ac62f5b1aa9643c754d138d7185a3fdcce3-UymJ1k_fw1200_1751819545229.jpg'
  ];

  const handleSpin = () => {
    if (!isSpinning) {
      setIsSpinning(true);
      // 旋转多圈后停止
      const newRotation = rotation + 360 * 5 + Math.floor(Math.random() * 360);
      setRotation(newRotation);
      
      setTimeout(() => {
        setIsSpinning(false);
      }, 3000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
      <div className="bg-gradient-to-b from-amber-900/50 to-amber-800/50 p-8 rounded-lg">
        <h2 className="text-2xl text-yellow-400 font-bold mb-6 text-center">3D卷轴效果演示</h2>
        
        {/* 3D容器 */}
        <div className="relative w-96 h-96 perspective-1000">
          {/* 圆柱体卷轴 */}
          <div 
            className="absolute inset-0 transform-style-3d"
            style={{
              transform: `rotateX(-10deg)`,
            }}
          >
            <motion.div
              className="relative w-full h-full transform-style-3d"
              animate={{ rotateY: rotation }}
              transition={{ duration: 3, ease: "easeOut" }}
            >
              {/* 创建圆柱体的多个面 */}
              {symbols.map((symbol, index) => {
                const angle = (index / symbols.length) * 360;
                const radius = 150; // 圆柱体半径
                
                return (
                  <div
                    key={index}
                    className="absolute w-32 h-32 flex items-center justify-center"
                    style={{
                      transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
                      left: '50%',
                      top: '50%',
                      marginLeft: '-64px',
                      marginTop: '-64px',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <img 
                      src={symbol} 
                      alt="symbol"
                      className="w-full h-full object-contain rounded-lg shadow-2xl"
                      style={{
                        filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.8))',
                      }}
                    />
                  </div>
                );
              })}
            </motion.div>
          </div>
          
          {/* 前景遮罩 - 创建圆柱体的深度感 */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-black/60 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
        </div>
        
        <div className="mt-8 flex flex-col items-center gap-4">
          <button
            onClick={handleSpin}
            disabled={isSpinning}
            className="px-8 py-3 bg-gradient-to-b from-yellow-500 to-yellow-600 text-white font-bold rounded-lg shadow-lg hover:from-yellow-400 hover:to-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 transition-all"
          >
            {isSpinning ? '旋转中...' : '点击旋转'}
          </button>
          
          <p className="text-yellow-300 text-sm">这是3D圆柱体卷轴的演示效果</p>
        </div>
      </div>
    </div>
  );
}