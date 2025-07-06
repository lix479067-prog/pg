import { useState, useRef, useEffect } from "react";
import { Game } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ImpressiveEffects from "@/components/ui/ImpressiveEffects";
import { playSound, initSounds } from "@/utils/soundEffects";
import { getGameTheme, getRandomSymbol } from "@/utils/gameThemes";
import BigWinAnimation from "./BigWinAnimation";
import WinNotification from "./WinNotification";
import { preloadImages, addImageLoadListener } from "@/utils/imageOptimizer";
import Slot3DDemo from "./Slot3DDemo";

interface User {
  id: number;
  username: string;
  balance: string;
}

interface SlotResult {
  reels: string[][];
  lines: number[];
  multiplier: number;
  isBonus: boolean;
  freeSpins?: number;
  scatterCount?: number;
}

interface SpinResponse {
  result: SlotResult;
  winAmount: number;
  newBalance: string;
  isWin: boolean;
}

interface SlotGameProps {
  game: Game;
}

// 动态生成游戏规则的辅助函数
const generateGameRules = (gameName: string) => {
  // 游戏符号和赔付表映射
  const gamePayouts: Record<string, { symbols: string[], payouts: Record<string, Record<number, number>>, wildSymbol?: string, scatterSymbol?: string, hasAlternatingAnimation?: boolean }> = {
    '财神老虎': {
      symbols: [
        '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_1751595121287.png',
        '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_1751595121287.png',
        '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_1751595121286.png',
        '/attached_assets/b967e6aaf502dae20ec248b74e2cee41aa633fe621deb-ShFsxZ_fw658webp_1751621454051.webp',
        '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp',
        '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp',
        '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp',
        '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_1751595110106.png',
        '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp'
      ],
      payouts: {
        '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_1751595121287.png': { 3: 50, 4: 200, 5: 500 },
        '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_1751595121287.png': { 3: 20, 4: 80, 5: 200 },
        '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_1751595121286.png': { 3: 15, 4: 60, 5: 150 },
        '/attached_assets/b967e6aaf502dae20ec248b74e2cee41aa633fe621deb-ShFsxZ_fw658webp_1751621454051.webp': { 3: 10, 4: 40, 5: 100 },
        '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': { 3: 8, 4: 30, 5: 80 },
        '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': { 3: 5, 4: 20, 5: 50 },
        '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': { 3: 3, 4: 10, 5: 25 },
        '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_1751595110106.png': { 3: 2, 4: 5, 5: 10 },
        '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': { 3: 2, 4: 5, 5: 10 }
      },
      wildSymbol: '/attached_assets/678ebf33f7eff4490025c32f2c1b6bc2346b4821a61f-YDhdgb_fw1200_1751734326452.png',
      scatterSymbol: '/attached_assets/c7ee84bc7821e4c028d9717a30775a93d39cfa364a406-uyugTs_1751734217482.png'
    },
    '麻将糊了': {
      symbols: [
        '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_1751818021708.png',
        '/attached_assets/9337e7573ac62f5b1aa9643c754d138d7185a3fdcce3-UymJ1k_fw1200_1751819545229.jpg',
        '/attached_assets/d2b2e16e98c029bda27ba9ec347591e57f21e25c2913a-5JHiJd_fw658webp_1751818035442.webp',
        '/attached_assets/39cf095b13359b0d2767494e57044683b37824322ffaf-qRUbx4_1751818015491.png',
        '/attached_assets/f7acf0b12e8503b420fb6d246d6c457e2cd8cc5d4aed3-Z3fdZx_fw658webp_1751818041340.webp',
        '/attached_assets/7e1941d8abd008047560674a36001e26c13f45443bdc3-SaDU60_1751819504831.png',
        '/attached_assets/42231fd3211947e3ae87350872c4394e03fcfaf11dafb-h24t1v_1751818871648.png',
        '/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_1751818015491.png',
        '/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp',
        '/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_1751819368608.png'
      ],
      payouts: {
        '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_1751818021708.png': { 3: 50, 4: 200, 5: 500 },
        '/attached_assets/9337e7573ac62f5b1aa9643c754d138d7185a3fdcce3-UymJ1k_fw1200_1751819545229.jpg': { 3: 20, 4: 80, 5: 200 },
        '/attached_assets/d2b2e16e98c029bda27ba9ec347591e57f21e25c2913a-5JHiJd_fw658webp_1751818035442.webp': { 3: 15, 4: 60, 5: 150 },
        '/attached_assets/39cf095b13359b0d2767494e57044683b37824322ffaf-qRUbx4_1751818015491.png': { 3: 10, 4: 40, 5: 100 },
        '/attached_assets/f7acf0b12e8503b420fb6d246d6c457e2cd8cc5d4aed3-Z3fdZx_fw658webp_1751818041340.webp': { 3: 8, 4: 30, 5: 80 },
        '/attached_assets/7e1941d8abd008047560674a36001e26c13f45443bdc3-SaDU60_1751819504831.png': { 3: 5, 4: 20, 5: 50 },
        '/attached_assets/42231fd3211947e3ae87350872c4394e03fcfaf11dafb-h24t1v_1751818871648.png': { 3: 3, 4: 10, 5: 25 },
        '/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_1751818015491.png': { 3: 2, 4: 5, 5: 10 },
        '/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp': { 3: 2, 4: 5, 5: 10 },
        '/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_1751819368608.png': { 3: 2, 4: 5, 5: 10 }
      },
      wildSymbol: '/attached_assets/9b9f028e578c3d6df3cfbb2008cee4604812222f6feab-oEg6ti_fw1200_1751820335413.png',
      scatterSymbol: '/attached_assets/7005607b76517e7590037e9a903928639b6eb3149e4a-NnRxMt_fw658webp_1751820311191.webp',
      hasAlternatingAnimation: true
    }
  };

  // 获取游戏配置
  const gameConfig = gamePayouts[gameName];
  
  if (!gameConfig) {
    // 默认规则
    return (
      <div className="space-y-2 text-sm">
        <p>📌 <strong>赔付线：</strong>9条（3条横线 + 2条对角线 + 2条V形 + 2条Z形）</p>
        <p>🎯 <strong>连线规则：</strong>3/4/5个相同符号连线即可获胜</p>
        <p>💰 <strong>基础赔付：</strong>根据符号价值和连线数量计算</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-sm">
      <p>📌 <strong>赔付线：</strong>9条（3条横线 + 2条对角线 + 2条V形 + 2条Z形）</p>
      
      {(gameConfig.wildSymbol || gameConfig.scatterSymbol) && (
        <div className="space-y-1">
          <p>🐲 <strong>特殊符号：</strong></p>
          {gameConfig.wildSymbol && (
            <div className="flex items-center gap-2 ml-4">
              <img src={gameConfig.wildSymbol} className="w-10 h-10 object-contain" alt="Wild" />
              <span>Wild - 可替代除 Scatter 之外的所有符号</span>
            </div>
          )}
          {gameConfig.scatterSymbol && (
            <div className="flex items-center gap-2 ml-4">
              <img src={gameConfig.scatterSymbol} className="w-10 h-10 object-contain" alt="Scatter" />
              <span>Scatter - 3=10次免费，4=15次免费，5=20次免费</span>
            </div>
          )}
        </div>
      )}
      
      <p>🎯 <strong>连线规则：</strong>3/4/5个相同符号连线即可获胜</p>
      
      <div className="space-y-1">
        <p>💰 <strong>投注¥1的赔付金额：</strong></p>
        <div className="ml-4 space-y-1 text-xs">
          {gameConfig.symbols.filter(symbol => gameConfig.payouts[symbol]).map((symbol, index) => {
            const payout = gameConfig.payouts[symbol];
            // 对于最后三个符号且是同样的赔付，合并显示
            if (gameName === '麻将糊了' && index >= gameConfig.symbols.length - 3 && payout[3] === 2) {
              if (index === gameConfig.symbols.length - 3) {
                return (
                  <div key={symbol} className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <img src="/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_1751818015491.png" 
                           className="w-8 h-8 object-contain" />
                      <img src="/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp" 
                           className="w-8 h-8 object-contain" />
                      <img src="/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_1751819368608.png" 
                           className="w-8 h-8 object-contain" />
                    </div>
                    <span>3=¥{payout[3]} | 4=¥{payout[4]} | 5=¥{payout[5]}</span>
                  </div>
                );
              }
              return null; // 跳过后面两个
            }
            // 财神老虎最后两个符号合并显示
            if (gameName === '财神老虎' && symbol === '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_1751595110106.png') {
              return (
                <div key={symbol} className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <img src="/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_1751595110106.png" 
                         className="w-8 h-8 object-contain" />
                    <img src="/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp" 
                         className="w-8 h-8 object-contain" />
                  </div>
                  <span>3=¥2 | 4=¥5 | 5=¥10</span>
                </div>
              );
            }
            if (gameName === '财神老虎' && symbol === '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp') {
              return null; // 跳过红包，已经在上面合并显示了
            }
            return (
              <div key={symbol} className="flex items-center gap-2">
                <img src={symbol} className="w-8 h-8 object-contain" />
                <span>3=¥{payout[3]} | 4=¥{payout[4]} | 5=¥{payout[5]}</span>
              </div>
            );
          })}
        </div>
      </div>
      {gameConfig.hasAlternatingAnimation && <p>🎮 <strong>特色：</strong>独特交替滚动动画（奇数列向上，偶数列向下）</p>}
    </div>
  );
};

export default function SlotGame({ game }: SlotGameProps) {
  const [betAmount, setBetAmount] = useState(game.minBet || "1.00");
  const [isSpinning, setIsSpinning] = useState(false);
  const [gameResult, setGameResult] = useState<SlotResult | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);
  const [triggerWinBurst, setTriggerWinBurst] = useState(false);
  const [showWinAnimation, setShowWinAnimation] = useState(false);
  const [freeSpinsCount, setFreeSpinsCount] = useState(0);
  const [scatterCount, setScatterCount] = useState(0);
  const [showBigWin, setShowBigWin] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [bigWinAmount, setBigWinAmount] = useState(0);
  const [showWinNotification, setShowWinNotification] = useState(false);
  const [winNotificationAmount, setWinNotificationAmount] = useState(0);
  const [isAutoSpinning, setIsAutoSpinning] = useState(false);
  const autoSpinTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [spinKey, setSpinKey] = useState(0); // 用于强制重新渲染卷轴
  const [reelAnimating, setReelAnimating] = useState<boolean[]>([false, false, false, false, false]); // 每个卷轴的动画状态
  const [showDemo3D, setShowDemo3D] = useState(false); // 控制3D演示
  // 移除Canvas，使用3D CSS
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // 获取当前游戏主题
  const gameTheme = getGameTheme(game.name);

  // 初始化音效系统和增强效果
  useEffect(() => {
    initSounds();
    preloadImages(); // 预加载关键图片
    console.log('音效系统已初始化');
  }, []);

  // Get current user for balance
  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });
  
  // 清理自动旋转定时器
  useEffect(() => {
    return () => {
      if (autoSpinTimeoutRef.current) {
        clearTimeout(autoSpinTimeoutRef.current);
      }
    };
  }, []);

  // Spin mutation
  const spinMutation = useMutation({
    mutationFn: async (betAmount: string) => {
      const response = await apiRequest("POST", `/api/games/${game.id}/spin`, { 
        betAmount: parseFloat(betAmount),
        useFreeSpins: freeSpinsCount > 0 
      });
      return response.json() as Promise<SpinResponse>;
    },
    onSuccess: (data) => {
      setGameResult(data.result);
      setLastWin(data.winAmount);
      
      // Update user balance in cache
      queryClient.setQueryData(["/api/auth/me"], (oldData: User | undefined) => 
        oldData ? { ...oldData, balance: data.newBalance } : oldData
      );
      
      // 更新免费旋转和Scatter数量
      if (data.result.freeSpins && data.result.freeSpins > 0) {
        setFreeSpinsCount(prev => prev + data.result.freeSpins!);
      }
      // 如果使用了免费旋转，减少次数
      if (freeSpinsCount > 0) {
        setFreeSpinsCount(prev => prev - 1);
      }
      if (data.result.scatterCount) {
        setScatterCount(data.result.scatterCount);
      }

      if (data.isWin) {
        // 播放中奖音效
        if (data.winAmount >= parseFloat(betAmount) * 10) {
          playSound.slotBigWin();
          // 触发大奖动画
          setBigWinAmount(data.winAmount);
          setShowBigWin(true);
          // 3秒后关闭大奖动画
          setTimeout(() => setShowBigWin(false), 3000);
        } else {
          playSound.slotWin();
        }
        
        // 触发粒子爆发效果
        setTriggerWinBurst(true);
        setShowWinAnimation(true);
        
        // 播放金币掉落音效
        setTimeout(() => playSound.coinDrop(), 500);
        
        // 根据游戏类型显示不同的中奖通知
        if (game.name === '财神老虎' || game.name === '麻将糊了') {
          // 使用自定义通知
          setWinNotificationAmount(data.winAmount);
          setShowWinNotification(true);
          setTimeout(() => setShowWinNotification(false), 3000);
        } else {
          // 其他游戏使用toast
          toast({
            title: "🎰 恭喜中奖！",
            description: `您赢得了 ${data.winAmount.toFixed(2)} 金币！`,
          });
        }
        
        // 重置动画状态
        setTimeout(() => {
          setTriggerWinBurst(false);
          setShowWinAnimation(false);
        }, 3000);
      }
      
      // 免费旋转提示
      const freeSpins = data.result.freeSpins || 0;
      if (freeSpins > 0) {
        toast({
          title: "🧧 触发免费旋转！",
          description: `您获得了 ${freeSpins} 次免费旋转！`,
          duration: 5000,
        });
      }
    },
    onError: (error: Error) => {
      // 如果余额不足，停止自动旋转
      if (error.message.includes("余额不足")) {
        setIsAutoSpinning(false);
        if (autoSpinTimeoutRef.current) {
          clearTimeout(autoSpinTimeoutRef.current);
          autoSpinTimeoutRef.current = null;
        }
      }
      
      toast({
        title: "游戏错误",
        description: error.message.includes("余额不足") ? "余额不足，请充值后再试" : "游戏出现错误，请稍后重试",
        variant: "destructive",
      });
    },
    onSettled: () => {
      // 逐个停止卷轴，创建老虎机效果
      [0, 1, 2, 3, 4].forEach((reelIndex) => {
        setTimeout(() => {
          setReelAnimating(prev => {
            const newAnimating = [...prev];
            newAnimating[reelIndex] = false;
            return newAnimating;
          });
        }, reelIndex * 200); // 每个卷轴间隔200ms停止
      });
      
      // 所有卷轴停止后
      setTimeout(() => {
        setIsSpinning(false);
        
        // 如果自动旋转开启，安排下一次旋转
        if (isAutoSpinning && user && parseFloat(user.balance) >= parseFloat(betAmount)) {
          autoSpinTimeoutRef.current = setTimeout(() => {
            handleSpin();
          }, 2000); // 2秒后进行下一次旋转
        } else if (isAutoSpinning && user && parseFloat(user.balance) < parseFloat(betAmount)) {
          // 余额不足，停止自动旋转
          setIsAutoSpinning(false);
          toast({
            title: "自动旋转停止",
            description: "余额不足，自动旋转已停止",
            variant: "destructive",
          });
        }
      }, 1200); // 等待所有卷轴停止
    },
  });

  const handleSpin = () => {
    console.log("Spin button clicked, user:", user?.username, "betAmount:", betAmount);
    
    if (!user) {
      console.log("No user, showing login toast");
      toast({
        title: "请先登录",
        description: "需要登录后才能游戏",
        variant: "destructive",
      });
      return;
    }

    const bet = parseFloat(betAmount);
    const minBet = parseFloat(game.minBet || "1");
    const maxBet = parseFloat(game.maxBet || "100");
    const balance = parseFloat(user.balance);

    if (bet < minBet || bet > maxBet) {
      toast({
        title: "投注金额无效",
        description: `投注金额必须在 ${minBet} - ${maxBet} 之间`,
        variant: "destructive",
      });
      return;
    }

    if (bet > balance) {
      toast({
        title: "余额不足",
        description: "请充值后再试",
        variant: "destructive",
      });
      return;
    }

    setIsSpinning(true);
    setSpinKey(prev => prev + 1); // 增加spinKey以强制重新渲染
    // 开始所有卷轴的动画
    setReelAnimating([true, true, true, true, true]);
    spinMutation.mutate(betAmount);
  };
  
  // 切换自动旋转
  const toggleAutoSpin = () => {
    if (isAutoSpinning) {
      // 停止自动旋转
      setIsAutoSpinning(false);
      if (autoSpinTimeoutRef.current) {
        clearTimeout(autoSpinTimeoutRef.current);
        autoSpinTimeoutRef.current = null;
      }
    } else {
      // 开始自动旋转
      setIsAutoSpinning(true);
      // 立即开始第一次旋转
      if (!isSpinning) {
        handleSpin();
      }
    }
  };

  // 3D CSS渲染，无需Canvas逻辑

  return (
    <div className="w-full h-full relative overflow-hidden">
      {/* 大奖动画 */}
      <BigWinAnimation 
        show={showBigWin}
        amount={bigWinAmount}
        betAmount={parseFloat(betAmount)}
        gameType={game.name}
      />
      
      {/* 财神老虎专属中奖通知 */}
      <WinNotification
        show={showWinNotification}
        amount={winNotificationAmount}
        gameType={game.name}
      />
      
      {/* 震撼视觉效果 - 禁用中奖动画以节省资源 */}
      <ImpressiveEffects 
        isActive={true}
        gameType="slot"
        winAnimation={false}
      />
      
      {/* 主题化动态背景 */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: game.name === '麻将糊了' 
            ? `url(/attached_assets/77cb0a142c1f2e280bf7fd9b30914f4fe7c12e9e19fd8-xnrDTm_fw658webp_1751824766675.webp)`
            : game.name === '财神老虎'
            ? `url(/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_1751595110106.png)`
            : `url(/attached_assets/b967e6aaf502dae20ec248b74e2cee41aa633fe621deb-ShFsxZ_fw658webp_1751621454051.webp)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          filter: 'brightness(1.0)',
          transition: 'none',
          imageRendering: '-webkit-optimize-contrast',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'translateZ(0)'
        }}
      />
      


      {/* 主题化老虎机框架 */}
      <div 
        className="relative z-20 h-full flex flex-col p-4 shadow-2xl"
        style={{
          background: (game.name === '麻将糊了' || game.name === '财神老虎')
            ? 'linear-gradient(135deg, rgba(0,0,0,0.05) 0%, rgba(139,0,0,0.02) 50%, rgba(0,0,0,0.08) 100%)'
            : 'linear-gradient(135deg, rgba(0,0,0,0.3) 0%, rgba(139,0,0,0.2) 50%, rgba(0,0,0,0.4) 100%)',
          backdropFilter: (game.name === '麻将糊了' || game.name === '财神老虎') ? 'none' : 'blur(4px)',
          border: '2px solid rgba(255, 215, 0, 0.4)',
          boxShadow: '0 0 25px rgba(255, 140, 0, 0.3), inset 0 0 15px rgba(255, 215, 0, 0.1)',
          transformStyle: 'preserve-3d'
        }}
      >
        {/* 主题化LED显示屏 */}
        <div 
          className="rounded-lg p-4 mb-4 shadow-lg relative overflow-hidden"
          style={{
            background: (game.name === '麻将糊了' || game.name === '财神老虎')
              ? 'linear-gradient(135deg, rgba(0,0,0,0.2) 0%, rgba(26,26,26,0.15) 100%)'
              : 'linear-gradient(135deg, rgba(0,0,0,0.7) 0%, rgba(26,26,26,0.6) 100%)',
            border: '2px solid rgba(255, 215, 0, 0.6)',
            boxShadow: '0 0 20px rgba(255, 215, 0, 0.4), inset 0 0 10px rgba(255, 215, 0, 0.1)',
            transform: 'translateZ(10px)',
            backdropFilter: (game.name === '麻将糊了' || game.name === '财神老虎') ? 'none' : 'blur(1px)',
            minHeight: '100px'
          }}
        >
          <div 
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            style={{ background: `linear-gradient(90deg, transparent, ${gameTheme.background.accent}20, transparent)` }}
          ></div>
          <div className="text-center relative z-10">
            <div 
              className="text-xl font-bold mb-2 flex items-center justify-center space-x-2"
              style={{ color: gameTheme.background.accent }}
            >
              {gameTheme.symbols[0].startsWith('/attached_assets/') ? (
                <>
                  <img 
                    src={gameTheme.symbols[0]} 
                    alt="财神爷" 
                    className="w-12 h-12 object-contain"
                    style={{
                      filter: 'drop-shadow(0 0 8px rgba(255, 215, 0, 0.8))',
                      transform: 'translateZ(5px)'
                    }}
                  />
                  <span className="text-2xl font-bold">{game.name}</span>
                  {freeSpinsCount > 0 && (
                    <span className="ml-2 px-3 py-1 bg-red-600 rounded-full text-yellow-300 text-sm font-bold animate-pulse">
                      🧧 {freeSpinsCount} 免费
                    </span>
                  )}
                  <img 
                    src={gameTheme.symbols[0]} 
                    alt="财神爷" 
                    className="w-12 h-12 object-contain"
                    style={{
                      filter: 'drop-shadow(0 0 8px rgba(255, 215, 0, 0.8))',
                      transform: 'translateZ(5px)'
                    }}
                  />
                </>
              ) : (
                <span>{gameTheme.symbols[0]} {game.name} {gameTheme.symbols[0]}</span>
              )}
            </div>
            <div className="flex justify-between text-sm">
              <span className="flex items-center" style={{ color: gameTheme.symbolStyle.glowColor }}>
                💰 余额: {user?.balance || '0.00'}
              </span>
              <span 
                className={`flex items-center ${lastWin > 0 ? 'animate-pulse' : ''}`}
                style={{ color: lastWin > 0 ? gameTheme.background.accent : gameTheme.symbolStyle.glowColor }}
              >
                🏆 最后赢得: {lastWin.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
        
        {/* 3D立体老虎机卷轴 */}
        <div 
          className="relative w-full rounded-lg overflow-hidden mb-4"
          style={{
            perspective: '1200px',
            border: '2px solid rgba(255, 215, 0, 0.5)',
            boxShadow: '0 0 20px rgba(255, 140, 0, 0.4), inset 0 0 15px rgba(255, 215, 0, 0.2)',
            transform: 'translateZ(5px)',
            height: '45vh',
            maxHeight: '400px'
          }}
        >
          {/* 3D卷轴容器 */}
          <div 
            className="w-full h-full grid grid-cols-5 gap-2 p-4"
            style={{
              background: (game.name === '麻将糊了' || game.name === '财神老虎')
                ? 'linear-gradient(135deg, rgba(26,26,26,0.15) 0%, rgba(45,27,45,0.1) 50%, rgba(0,0,0,0.15) 100%)'
                : 'linear-gradient(135deg, rgba(26,26,26,0.6) 0%, rgba(45,27,45,0.4) 50%, rgba(0,0,0,0.6) 100%)',
              transformStyle: 'preserve-3d',
              backdropFilter: 'blur(0.5px)'
            }}
          >
            {/* 渲染5个卷轴 */}
            {Array.from({ length: 5 }, (_, reelIndex) => (
              <div 
                key={reelIndex}
                className="relative h-full"
                style={{
                  perspective: '800px',
                  transformStyle: 'preserve-3d'
                }}
              >
                {/* 单个卷轴 */}
                <div 
                  className={`w-full h-full relative ${
                    game.name === '麻将糊了' 
                      ? (reelIndex % 2 === 0 ? 'mahjong-scroll-up' : 'mahjong-scroll-down')
                      : 'continuous-scroll'
                  } ${!reelAnimating[reelIndex] ? 'reel-stopping' : ''}`}
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: isSpinning && game.name !== '麻将糊了'
                      ? `rotateX(${Math.random() * 3600 + 1800}deg)` 
                      : 'rotateX(0deg)',
                    background: 'linear-gradient(135deg, rgba(0,0,0,0.2), rgba(255,255,255,0.1))',
                    borderRadius: '8px',
                    border: `2px solid ${gameTheme.background.accent}40`
                  }}
                >
                  {/* 3行符号 */}
                  {Array.from({ length: 3 }, (_, rowIndex) => {
                    const symbol = gameResult && !isSpinning 
                      ? gameResult.reels[reelIndex]?.[rowIndex] 
                      : gameTheme.symbols[Math.floor(Math.random() * gameTheme.symbols.length)];
                    
                    // 检查当前符号位置是否在任何中奖线上
                    const isWinningPosition = gameResult?.lines?.some(lineNum => {
                      const paylines = [
                        [[0,0], [1,0], [2,0], [3,0], [4,0]], // 线1：上线
                        [[0,1], [1,1], [2,1], [3,1], [4,1]], // 线2：中线
                        [[0,2], [1,2], [2,2], [3,2], [4,2]], // 线3：下线
                        [[0,0], [1,1], [2,2], [3,1], [4,0]], // 线4：V形
                        [[0,2], [1,1], [2,0], [3,1], [4,2]], // 线5：倒V形
                        [[0,0], [1,1], [2,2], [3,2], [4,2]], // 线6：斜下
                        [[0,2], [1,1], [2,0], [3,0], [4,0]], // 线7：斜上
                        [[0,0], [1,0], [2,1], [3,2], [4,2]], // 线8：Z形
                        [[0,2], [1,2], [2,1], [3,0], [4,0]]  // 线9：倒Z形
                      ];
                      
                      const line = paylines[lineNum - 1];
                      return line?.some(([r, row]) => r === reelIndex && row === rowIndex);
                    });
                    
                    return (
                      <div 
                        key={rowIndex}
                        className={`absolute w-full transition-all duration-500 ${
                          isWinningPosition ? 'animate-pulse' : ''
                        }`}
                        style={{
                          top: `${rowIndex * 33.33}%`,
                          height: '33.33%',
                          transform: `translateZ(20px)`,
                          background: isWinningPosition 
                            ? `radial-gradient(circle, ${gameTheme.background.accent}60, rgba(255,215,0,0.2))`
                            : 'linear-gradient(135deg, rgba(139,0,0,0.1), rgba(255,140,0,0.08), rgba(218,165,32,0.05))',
                          border: isWinningPosition 
                            ? `2px solid ${gameTheme.background.accent}` 
                            : `1px solid rgba(255,215,0,0.2)`,
                          borderRadius: '6px',
                          boxShadow: isWinningPosition 
                            ? `0 0 20px ${gameTheme.background.accent}80, inset 0 0 10px ${gameTheme.background.accent}20`
                            : `0 2px 8px rgba(139,0,0,0.15), inset 0 0 8px rgba(255,215,0,0.1)`,
                          backdropFilter: 'blur(0.2px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {/* 符号显示 - 支持图片 */}
                        <img 
                            src={
                              gameResult && !reelAnimating[reelIndex] 
                                ? gameResult.reels[reelIndex][rowIndex] 
                                : symbol
                            }
                            alt="symbol"
                            className={`w-full h-full object-contain transition-transform duration-300 ${
                              isWinningPosition ? 'scale-110 winning-symbol' : 'scale-100'
                            } ${isSpinning && game.name !== '麻将糊了' ? 'spinning-blur' : ''} symbol-3d`}
                            style={{
                              filter: isWinningPosition 
                                ? `drop-shadow(0 0 15px ${gameTheme.background.accent}) brightness(1.2) contrast(1.1) saturate(1.2)`
                                : `drop-shadow(0 4px 8px rgba(0,0,0,0.4)) contrast(1.1) saturate(1.05)`,
                              transform: `translateZ(10px) ${isWinningPosition ? 'scale(1.1)' : ''}`,
                              width: '95%',
                              height: '95%',
                              objectFit: 'contain',
                              imageRendering: 'crisp-edges'
                            }}
                            onError={(e) => {
                              // 如果图片加载失败，显示默认emoji
                              console.error('Image failed to load:', symbol);
                              e.currentTarget.style.display = 'none';
                            }}
                            onLoad={() => {
                              console.log('Image loaded successfully:', symbol);
                            }}
                          />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          
          {/* 转动时的光效覆盖 */}
          {isSpinning && (
            <div 
              className="absolute inset-0 pointer-events-none z-10"
              style={{
                background: `linear-gradient(90deg, 
                  transparent 0%, 
                  ${gameTheme.background.accent}20 25%, 
                  ${gameTheme.background.accent}40 50%, 
                  ${gameTheme.background.accent}20 75%, 
                  transparent 100%
                )`,
                animation: 'sweep 0.8s ease-in-out infinite'
              }}
            />
          )}
        </div>

        {/* 游戏规则按钮 */}
        <div className="text-center mb-3">
          <button
            onClick={() => {
              const rules = generateGameRules(game.name);
              const gameIcon = game.name === '麻将糊了' ? '🀄' : '🎰';
              toast({
                title: `${gameIcon} ${game.name}游戏规则`,
                description: rules,
                duration: game.name === '麻将糊了' ? 15000 : 10000,
              });
            }}
            className="px-4 py-2 text-yellow-300 text-sm font-medium rounded-lg"
            style={{
              background: (game.name === '麻将糊了' || game.name === '财神老虎')
                ? 'linear-gradient(135deg, rgba(0,0,0,0.2) 0%, rgba(26,26,26,0.15) 100%)'
                : 'linear-gradient(135deg, rgba(0,0,0,0.7) 0%, rgba(26,26,26,0.6) 100%)',
              border: '1px solid rgba(255, 215, 0, 0.5)',
              boxShadow: '0 0 10px rgba(255, 215, 0, 0.3)'
            }}
          >
            📖 游戏规则说明
          </button>
        </div>

        {/* Premium Casino Controls */}
        <div 
          className="rounded-lg p-3 shadow-xl relative overflow-hidden flex-shrink-0"
          style={{
            background: (game.name === '麻将糊了' || game.name === '财神老虎')
              ? 'linear-gradient(135deg, rgba(139,0,0,0.15) 0%, rgba(220,20,60,0.1) 50%, rgba(139,0,0,0.15) 100%)'
              : 'linear-gradient(135deg, rgba(139,0,0,0.5) 0%, rgba(220,20,60,0.4) 50%, rgba(139,0,0,0.5) 100%)',
            border: '2px solid rgba(255, 215, 0, 0.5)',
            boxShadow: '0 0 20px rgba(255, 140, 0, 0.3), inset 0 0 15px rgba(255, 215, 0, 0.1)',
            transform: 'perspective(1000px) rotateX(2deg) translateZ(5px)',
            transformStyle: 'preserve-3d',
            backdropFilter: (game.name === '麻将糊了' || game.name === '财神老虎') ? 'none' : 'blur(1px)'
          }}
        >
          <div 
            className="absolute inset-0 animate-pulse"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, rgba(255, 215, 0, 0.1) 50%, transparent 100%)'
            }}
          ></div>
          <div className="flex flex-col items-center justify-center space-y-3 relative z-10">
            <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-4 w-full">
              <div 
                className="flex items-center space-x-2 rounded-lg p-2"
                style={{
                  background: 'linear-gradient(135deg, rgba(0,0,0,0.4) 0%, rgba(26,26,26,0.5) 100%)',
                  border: '1px solid rgba(255, 215, 0, 0.5)',
                  boxShadow: '0 0 10px rgba(255, 215, 0, 0.3), inset 0 0 8px rgba(255, 215, 0, 0.1)',
                  transform: 'translateZ(3px)'
                }}
              >
                <label className="text-yellow-300 text-sm font-bold">💰 投注金额 (¥):</label>
                <Input
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(e.target.value)}
                  min={game.minBet || "1"}
                  max={game.maxBet || "100"}
                  step="0.5"
                  className="w-24 text-yellow-300 focus:border-yellow-300"
                  style={{
                    background: 'linear-gradient(135deg, rgba(0,0,0,0.5) 0%, rgba(26,26,26,0.4) 100%)',
                    border: '1px solid rgba(255, 215, 0, 0.4)',
                    boxShadow: 'inset 0 0 6px rgba(255, 215, 0, 0.2)'
                  }}
                  disabled={isSpinning}
                />
              </div>
              
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBetAmount(game.minBet || "1")}
                  disabled={isSpinning}
                  className="text-white text-xs px-2 py-1"
                  style={{
                    background: 'linear-gradient(135deg, #16a085 0%, #27ae60 100%)',
                    border: '1px solid rgba(46, 204, 113, 0.8)',
                    boxShadow: '0 0 10px rgba(46, 204, 113, 0.3), inset 0 0 5px rgba(46, 204, 113, 0.2)',
                    transform: 'translateZ(2px)'
                  }}
                >
                  🎯 最小
                </Button>
                <Button
                  size="sm"
                  variant="outline"  
                  onClick={() => setBetAmount((parseFloat(betAmount) * 2).toString())}
                  disabled={isSpinning}
                  className="text-white text-xs px-2 py-1"
                  style={{
                    background: 'linear-gradient(135deg, #e67e22 0%, #f39c12 100%)',
                    border: '1px solid rgba(243, 156, 18, 0.8)',
                    boxShadow: '0 0 10px rgba(243, 156, 18, 0.3), inset 0 0 5px rgba(243, 156, 18, 0.2)',
                    transform: 'translateZ(2px)'
                  }}
                >
                  ⚡ 翻倍
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBetAmount(game.maxBet || "100")}
                  disabled={isSpinning}
                  className="text-white text-xs px-2 py-1"
                  style={{
                    background: 'linear-gradient(135deg, #8e44ad 0%, #9b59b6 100%)',
                    border: '1px solid rgba(155, 89, 182, 0.8)',
                    boxShadow: '0 0 10px rgba(155, 89, 182, 0.3), inset 0 0 5px rgba(155, 89, 182, 0.2)',
                    transform: 'translateZ(2px)'
                  }}
                >
                  💎 最大
                </Button>
              </div>
            </div>

            <Button 
              onClick={() => {
                playSound.buttonClick();
                handleSpin();
              }}
              disabled={isSpinning || spinMutation.isPending}
              className="relative overflow-hidden w-full max-w-xs"
              style={{
                background: isSpinning 
                  ? 'linear-gradient(135deg, rgba(102,102,102,0.8) 0%, rgba(153,153,153,0.8) 100%)' 
                  : 'linear-gradient(135deg, #FFD700 0%, #FFA500 50%, #FF8C00 100%)',
                border: '2px solid rgba(255, 215, 0, 0.9)',
                borderRadius: '12px',
                padding: '12px 24px',
                fontSize: '18px',
                fontWeight: 'bold',
                color: isSpinning ? '#ccc' : '#000',
                textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
                boxShadow: isSpinning 
                  ? '0 4px 15px rgba(0,0,0,0.5)' 
                  : '0 0 25px rgba(255, 215, 0, 0.6), 0 0 40px rgba(255, 140, 0, 0.4), inset 0 0 15px rgba(255, 255, 255, 0.2)',
                transform: `${isSpinning ? 'scale(0.95)' : showWinAnimation ? 'scale(1.05)' : 'scale(1)'} translateZ(8px)`,
                transition: 'all 0.3s ease',
                animation: showWinAnimation ? 'pulse 1s infinite' : isSpinning ? 'shake 0.5s ease-in-out infinite' : 'none'
              }}
            >
              <div 
                className="absolute inset-0 opacity-20"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)',
                  animation: isSpinning ? 'sweep 1s linear infinite' : 'none'
                }}
              />
              {isSpinning ? (
                <span className="flex items-center space-x-2 relative z-10">
                  <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>🎰</span>
                  <span>转动中...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-2 relative z-10">
                  <span>🎰</span>
                  <span style={{ textShadow: '0 0 10px #FFD700' }}>开始转动</span>
                  <span>🎰</span>
                </span>
              )}
            </Button>
            
            {/* 自动旋转按钮 */}
            <Button
              onClick={() => {
                playSound.buttonClick();
                toggleAutoSpin();
              }}
              disabled={isSpinning && !isAutoSpinning}
              className="relative overflow-hidden mt-2 w-full max-w-xs"
              style={{
                background: isAutoSpinning 
                  ? 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)' 
                  : 'linear-gradient(135deg, #3498db 0%, #2980b9 100%)',
                border: '2px solid rgba(52, 152, 219, 0.9)',
                borderRadius: '12px',
                padding: '10px 20px',
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#fff',
                textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
                boxShadow: isAutoSpinning 
                  ? '0 0 25px rgba(231, 76, 60, 0.6), 0 0 40px rgba(192, 57, 43, 0.4)' 
                  : '0 0 25px rgba(52, 152, 219, 0.6), 0 0 40px rgba(41, 128, 185, 0.4)',
                transform: 'translateZ(5px)',
                transition: 'all 0.3s ease',
              }}
            >
              <div 
                className="absolute inset-0 opacity-20"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)',
                  animation: isAutoSpinning ? 'sweep 1s linear infinite' : 'none'
                }}
              />
              <span className="flex items-center justify-center space-x-2 relative z-10">
                <span>{isAutoSpinning ? '⏸️' : '🔄'}</span>
                <span>{isAutoSpinning ? '停止自动' : '自动旋转'}</span>
              </span>
            </Button>
            
            {/* 3D演示按钮 */}
            <Button
              onClick={() => setShowDemo3D(true)}
              size="default"
              className="relative"
              style={{
                background: 'linear-gradient(135deg, #9333ea 0%, #6b21a8 100%)',
                border: '2px solid rgba(147, 51, 234, 0.9)',
                borderRadius: '12px',
                padding: '10px 20px',
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#fff',
                textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
                boxShadow: '0 0 25px rgba(147, 51, 234, 0.6), 0 0 40px rgba(107, 33, 168, 0.4)',
                transform: 'translateZ(5px)',
                transition: 'all 0.3s ease',
              }}
            >
              <div 
                className="absolute inset-0 opacity-20"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)',
                  animation: 'sweep 2s linear infinite'
                }}
              />
              <span className="flex items-center justify-center space-x-2 relative z-10">
                <span>🎮</span>
                <span>3D 演示</span>
              </span>
            </Button>
          </div>
        </div>
      </div>

      {/* Slot Machine Result */}
      {gameResult && !isSpinning && (
        <div className="mt-4 p-4 bg-gradient-to-r from-yellow-100 to-orange-100 rounded-lg border-4 border-yellow-300 relative z-10">
          <div className="text-center">
            {lastWin > 0 ? (
              <div>
                <div className="text-yellow-800 font-bold text-lg">
                  🎰 大奖中出！赢得 {lastWin.toFixed(2)} 金币 💰
                </div>
                <div className="text-sm text-yellow-700 mt-1">
                  投注 {betAmount} 元 × {(lastWin / parseFloat(betAmount)).toFixed(0)} 倍 = {lastWin.toFixed(2)} 元
                </div>
              </div>
            ) : (
              <div className="text-orange-600">
                🎲 再转一次，财运正在路上！ 🍀
              </div>
            )}
            {gameResult.isBonus && (
              <div className="text-red-600 font-bold mt-2 animate-pulse">
                🎊 触发特殊奖励模式！🎊
              </div>
            )}
          </div>
        </div>
      )}

      {/* Game Rules Modal for 麻将糊了 */}
      {showRules && game.name === '麻将糊了' && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-gradient-to-br from-purple-900 to-red-900 rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto border-4 border-yellow-500">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold text-yellow-400">麻将糊了 - 游戏规则</h3>
              <button
                onClick={() => setShowRules(false)}
                className="text-yellow-400 hover:text-yellow-500"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            
            <div className="text-white space-y-4">
              <div>
                <h4 className="text-yellow-300 font-bold mb-2">🎰 游戏说明</h4>
                <p>麻将糊了是一款5x3老虎机游戏，采用独特的交替滚动动画效果，让您体验传统麻将与现代老虎机的完美结合。</p>
              </div>

              <div>
                <h4 className="text-yellow-300 font-bold mb-2">🎯 特殊符号</h4>
                <div className="space-y-2">
                  <div className="flex items-center space-x-3">
                    <img src="/attached_assets/9b9f028e578c3d6df3cfbb2008cee4604812222f6feab-oEg6ti_fw1200_1751820335413.png" alt="Wild" className="w-12 h-12" />
                    <div>
                      <span className="font-bold text-yellow-200">Wild</span>
                      <p className="text-sm">可替代除 Scatter 之外的所有符号，帮助您完成获胜组合</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <img src="/attached_assets/7005607b76517e7590037e9a903928639b6eb3149e4a-NnRxMt_fw658webp_1751820311191.webp" alt="Scatter" className="w-12 h-12" />
                    <div>
                      <span className="font-bold text-yellow-200">Scatter</span>
                      <p className="text-sm">出现3个或以上即可触发免费旋转</p>
                      <p className="text-sm">• 3个符号：10次免费旋转</p>
                      <p className="text-sm">• 4个符号：15次免费旋转</p>
                      <p className="text-sm">• 5个符号：20次免费旋转</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-yellow-300 font-bold mb-2">💰 赔付表</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="font-bold text-yellow-200">高价值符号：</p>
                    <p>• 胡字 - 最高500倍</p>
                    <p>• 雀牌 - 最高150倍</p>
                    <p>• 中/發 - 最高100倍</p>
                  </div>
                  <div>
                    <p className="font-bold text-yellow-200">中低价值符号：</p>
                    <p>• 风牌（東南西北） - 最高50倍</p>
                    <p>• 数字牌（筒/万/饼） - 最高20倍</p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-yellow-300 font-bold mb-2">🎲 游戏特色</h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>独特的交替滚动动画（奇数列向上，偶数列向下）</li>
                  <li>9条赔付线，包括水平、对角线、V形和Z形</li>
                  <li>支持自动旋转功能</li>
                  <li>RTP（玩家回报率）：75%-85%</li>
                </ul>
              </div>

              <div className="mt-4 p-3 bg-yellow-900/30 rounded">
                <p className="text-yellow-300 text-sm text-center">祝您麻将糊了，财运亨通！</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3D Demo Modal */}
      {showDemo3D && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="bg-black rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto border-4 border-yellow-500">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold text-yellow-400">3D 老虎机演示</h3>
              <button
                onClick={() => setShowDemo3D(false)}
                className="text-yellow-400 hover:text-yellow-500"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            
            <div className="text-white text-center mb-4">
              <p className="text-lg mb-2">使用 CSS 3D Transform 实现的圆柱形卷轴效果</p>
              <p className="text-sm text-gray-400">点击下方的旋转按钮查看 3D 效果</p>
            </div>
            
            <Slot3DDemo />
          </div>
        </div>
      )}
    </div>
  );
}
