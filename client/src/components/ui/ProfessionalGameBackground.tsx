import { useEffect, useRef } from 'react';

interface ProfessionalGameBackgroundProps {
  gameType: 'slot' | 'fishing';
  gameName: string;
  isActive?: boolean;
}

export default function ProfessionalGameBackground({ 
  gameType, 
  gameName, 
  isActive = false 
}: ProfessionalGameBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);

    let animationId: number;
    let time = 0;

    const animate = () => {
      time += 0.02;
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);

      if (gameType === 'slot') {
        drawSlotBackground(ctx, canvas.offsetWidth, canvas.offsetHeight, time, gameName);
      } else if (gameType === 'fishing') {
        drawFishingBackground(ctx, canvas.offsetWidth, canvas.offsetHeight, time);
      }

      if (isActive) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [gameType, gameName, isActive]);

  const drawSlotBackground = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    time: number,
    gameName: string
  ) => {
    // 创建渐变背景
    const gradient = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, width/2);
    
    if (gameName.includes('财神')) {
      gradient.addColorStop(0, '#FFD700');
      gradient.addColorStop(0.3, '#FFA500');
      gradient.addColorStop(0.7, '#FF8C00');
      gradient.addColorStop(1, '#8B0000');
    } else if (gameName.includes('龙')) {
      gradient.addColorStop(0, '#DC143C');
      gradient.addColorStop(0.5, '#B22222');
      gradient.addColorStop(1, '#000000');
    } else {
      gradient.addColorStop(0, '#FF6B6B');
      gradient.addColorStop(0.5, '#FF4444');
      gradient.addColorStop(1, '#AA0000');
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // 绘制动态光效
    for (let i = 0; i < 5; i++) {
      const x = (width * 0.2) + (i * width * 0.15) + Math.sin(time + i) * 20;
      const y = height * 0.3 + Math.cos(time * 1.5 + i) * 30;
      
      const lightGradient = ctx.createRadialGradient(x, y, 0, x, y, 40);
      lightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
      lightGradient.addColorStop(0.5, 'rgba(255, 215, 0, 0.4)');
      lightGradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
      
      ctx.fillStyle = lightGradient;
      ctx.fillRect(x - 40, y - 40, 80, 80);
    }

    // 绘制装饰花纹
    drawCasinoPattern(ctx, width, height, time);
  };

  const drawFishingBackground = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    time: number
  ) => {
    // 海洋渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(0.3, '#4682B4');
    gradient.addColorStop(0.7, '#2F4F4F');
    gradient.addColorStop(1, '#191970');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // 绘制波浪效果
    drawWaves(ctx, width, height, time);
    
    // 绘制气泡
    drawBubbles(ctx, width, height, time);
    
    // 绘制海底植物
    drawSeaweed(ctx, width, height, time);
  };

  const drawCasinoPattern = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    time: number
  ) => {
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)';
    ctx.lineWidth = 2;
    
    // 绘制钻石图案
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        const x = (i * width / 3) + (width / 6);
        const y = (j * height / 2) + (height / 4);
        const size = 15 + Math.sin(time + i + j) * 5;
        
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x, y + size);
        ctx.lineTo(x - size, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  };

  const drawWaves = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    time: number
  ) => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    
    for (let layer = 0; layer < 4; layer++) {
      ctx.beginPath();
      const amplitude = 20 - layer * 3;
      const frequency = 0.02 + layer * 0.005;
      const yOffset = height * 0.2 + layer * 40;
      
      for (let x = 0; x <= width; x += 2) {
        const y = yOffset + Math.sin(x * frequency + time * (1 + layer * 0.5)) * amplitude;
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
  };

  const drawBubbles = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    time: number
  ) => {
    for (let i = 0; i < 15; i++) {
      const x = (i * width / 15) + Math.sin(time + i) * 30;
      const y = height * 0.6 + Math.sin(time * 0.8 + i) * 100;
      const radius = 3 + Math.sin(time + i) * 2;
      
      const bubbleGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      bubbleGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
      bubbleGradient.addColorStop(0.7, 'rgba(173, 216, 230, 0.3)');
      bubbleGradient.addColorStop(1, 'rgba(173, 216, 230, 0)');
      
      ctx.fillStyle = bubbleGradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawSeaweed = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    time: number
  ) => {
    ctx.strokeStyle = 'rgba(34, 139, 34, 0.4)';
    ctx.lineWidth = 3;
    
    for (let i = 0; i < 6; i++) {
      const x = (i * width / 6) + (width / 12);
      const segments = 8;
      
      ctx.beginPath();
      ctx.moveTo(x, height);
      
      for (let j = 1; j <= segments; j++) {
        const segmentY = height - (j * height / segments * 0.6);
        const sway = Math.sin(time * 2 + i + j * 0.5) * (10 + j * 2);
        ctx.lineTo(x + sway, segmentY);
      }
      ctx.stroke();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ pointerEvents: 'none' }}
    />
  );
}