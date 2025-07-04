import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  type: 'coin' | 'star' | 'bubble' | 'spark';
}

interface ParticleSystemProps {
  isActive: boolean;
  gameType: 'slot' | 'fishing';
  intensity?: 'low' | 'medium' | 'high';
  triggerBurst?: boolean;
  onBurstComplete?: () => void;
}

export default function ParticleSystem({ 
  isActive, 
  gameType, 
  intensity = 'medium',
  triggerBurst = false,
  onBurstComplete 
}: ParticleSystemProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationIdRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const createParticle = (x: number, y: number, type: Particle['type']): Particle => {
      const colors = {
        coin: ['#FFD700', '#FFA500', '#FF8C00'],
        star: ['#FFFFFF', '#FFFF00', '#FFD700'],
        bubble: ['rgba(173, 216, 230, 0.8)', 'rgba(135, 206, 235, 0.6)'],
        spark: ['#FF6B6B', '#FF4444', '#FFFF00']
      };

      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 60,
        maxLife: 60,
        size: Math.random() * 6 + 2,
        color: colors[type][Math.floor(Math.random() * colors[type].length)],
        type
      };
    };

    const updateParticle = (particle: Particle) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life--;

      if (particle.type === 'bubble') {
        particle.vy -= 0.1; // 气泡上浮
        particle.vx += (Math.random() - 0.5) * 0.1; // 轻微摆动
      } else if (particle.type === 'coin') {
        particle.vy += 0.2; // 金币下落
      } else {
        particle.vy += 0.05; // 轻微重力
      }
    };

    const drawParticle = (particle: Particle) => {
      const alpha = particle.life / particle.maxLife;
      
      ctx.save();
      ctx.globalAlpha = alpha;
      
      if (particle.type === 'coin') {
        // 绘制金币
        const gradient = ctx.createRadialGradient(
          particle.x, particle.y, 0,
          particle.x, particle.y, particle.size
        );
        gradient.addColorStop(0, '#FFD700');
        gradient.addColorStop(0.5, '#FFA500');
        gradient.addColorStop(1, '#FF8C00');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        
        // 添加光泽
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(particle.x - particle.size * 0.3, particle.y - particle.size * 0.3, particle.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
      } else if (particle.type === 'star') {
        // 绘制星星
        ctx.fillStyle = particle.color;
        drawStar(ctx, particle.x, particle.y, particle.size, 5);
        
      } else if (particle.type === 'bubble') {
        // 绘制气泡
        const gradient = ctx.createRadialGradient(
          particle.x, particle.y, 0,
          particle.x, particle.y, particle.size
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
        gradient.addColorStop(0.7, particle.color);
        gradient.addColorStop(1, 'rgba(173, 216, 230, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        
      } else if (particle.type === 'spark') {
        // 绘制火花
        ctx.fillStyle = particle.color;
        ctx.shadowColor = particle.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      
      ctx.restore();
    };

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

    const addRandomParticles = () => {
      if (!isActive) return;
      
      const particleCount = {
        low: 1,
        medium: 2,
        high: 3
      }[intensity];

      for (let i = 0; i < particleCount; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        
        if (gameType === 'slot') {
          const type = Math.random() < 0.6 ? 'coin' : 'star';
          particlesRef.current.push(createParticle(x, y, type));
        } else {
          const type = Math.random() < 0.7 ? 'bubble' : 'spark';
          particlesRef.current.push(createParticle(x, y, type));
        }
      }
    };

    const createBurst = () => {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      
      for (let i = 0; i < 30; i++) {
        const angle = (i / 30) * Math.PI * 2;
        const distance = Math.random() * 100 + 50;
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;
        
        const type = gameType === 'slot' ? 'coin' : 'bubble';
        const particle = createParticle(x, y, type);
        particle.vx = Math.cos(angle) * 3;
        particle.vy = Math.sin(angle) * 3;
        particle.life = 120;
        particle.maxLife = 120;
        
        particlesRef.current.push(particle);
      }
      
      setTimeout(() => {
        onBurstComplete?.();
      }, 2000);
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // 更新和绘制粒子
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const particle = particlesRef.current[i];
        
        updateParticle(particle);
        drawParticle(particle);
        
        // 移除生命周期结束的粒子
        if (particle.life <= 0 || 
            particle.x < 0 || particle.x > canvas.width ||
            particle.y < 0 || particle.y > canvas.height) {
          particlesRef.current.splice(i, 1);
        }
      }
      
      // 随机添加新粒子
      if (Math.random() < 0.1) {
        addRandomParticles();
      }
      
      animationIdRef.current = requestAnimationFrame(animate);
    };

    if (triggerBurst) {
      createBurst();
    }

    animate();

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [isActive, gameType, intensity, triggerBurst, onBurstComplete]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 10 }}
    />
  );
}