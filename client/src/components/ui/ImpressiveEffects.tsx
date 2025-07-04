import { useEffect, useRef } from 'react';

interface ImpressiveEffectsProps {
  isActive: boolean;
  gameType: 'slot' | 'fishing';
  winAnimation?: boolean;
}

export default function ImpressiveEffects({ isActive, gameType, winAnimation = false }: ImpressiveEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    let time = 0;

    const animate = () => {
      time += 0.05;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (gameType === 'slot') {
        // 绘制闪烁的金币雨
        for (let i = 0; i < (isActive ? 20 : 10); i++) {
          const x = (i * 50 + Math.sin(time + i) * 30) % canvas.width;
          const y = (time * 100 + i * 40) % canvas.height;
          
          ctx.save();
          ctx.globalAlpha = 0.7 + Math.sin(time * 2 + i) * 0.3;
          
          // 绘制发光金币
          const gradient = ctx.createRadialGradient(x, y, 0, x, y, 15);
          gradient.addColorStop(0, '#FFD700');
          gradient.addColorStop(0.5, '#FFA500');
          gradient.addColorStop(1, 'rgba(255, 165, 0, 0)');
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(x, y, 15, 0, Math.PI * 2);
          ctx.fill();
          
          // 添加闪光效果
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.beginPath();
          ctx.arc(x - 5, y - 5, 3, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.restore();
        }

        // 中奖爆发效果
        if (winAnimation) {
          const centerX = canvas.width / 2;
          const centerY = canvas.height / 2;
          
          for (let i = 0; i < 30; i++) {
            const angle = (i / 30) * Math.PI * 2;
            const distance = Math.sin(time * 3) * 100 + 50;
            const x = centerX + Math.cos(angle) * distance;
            const y = centerY + Math.sin(angle) * distance;
            
            ctx.save();
            ctx.globalAlpha = Math.sin(time * 5) * 0.5 + 0.5;
            
            const starGradient = ctx.createRadialGradient(x, y, 0, x, y, 10);
            starGradient.addColorStop(0, '#FFFFFF');
            starGradient.addColorStop(0.5, '#FFD700');
            starGradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
            
            ctx.fillStyle = starGradient;
            drawStar(ctx, x, y, 10, 5);
            ctx.restore();
          }
        }

        // 背景脉冲光效
        ctx.save();
        ctx.globalAlpha = 0.1 + Math.sin(time * 2) * 0.1;
        const bgGradient = ctx.createRadialGradient(
          canvas.width / 2, canvas.height / 2, 0,
          canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) / 2
        );
        bgGradient.addColorStop(0, '#FFD700');
        bgGradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }

      if (isActive) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive, gameType, winAnimation]);

  const drawStar = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, points: number) => {
    const outerRadius = size;
    const innerRadius = size * 0.4;
    const angle = Math.PI / points;
    
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const currentAngle = i * angle;
      const px = x + Math.cos(currentAngle) * radius;
      const py = y + Math.sin(currentAngle) * radius;
      
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fill();
  };

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 5 }}
    />
  );
}