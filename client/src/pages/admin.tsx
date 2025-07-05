import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

interface GameSetting {
  id: number;
  gameId: number;
  setting: string;
  value: string;
}

interface Game {
  id: number;
  name: string;
  rtp: string;
}

// 团队报表组件
function TeamReport() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchUsername, setSearchUsername] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showRechargeDetails, setShowRechargeDetails] = useState(false);
  const [rechargePeriod, setRechargePeriod] = useState("1month");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 查询团队报表数据
  const { data: reportData, isLoading, error } = useQuery({
    queryKey: ['/api/admin/report', selectedDate, searchUsername],
    queryFn: async () => {
      const params = new URLSearchParams({ date: selectedDate });
      if (searchUsername) {
        params.append('username', searchUsername);
      }
      const res = await apiRequest("GET", `/api/admin/report?${params.toString()}`);
      return await res.json();
    },
    enabled: !!selectedDate,
  });

  // 查询充值记录详情
  const { data: rechargeDetails, isLoading: loadingRechargeDetails } = useQuery({
    queryKey: ['/api/admin/users/recharges-filtered', selectedUser?.user.id, rechargePeriod],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/admin/users/${selectedUser.user.id}/recharges-filtered?period=${rechargePeriod}`);
      return await res.json();
    },
    enabled: !!selectedUser && showRechargeDetails,
  });

  // 模拟充值
  const rechargeMutation = useMutation({
    mutationFn: async ({ userId, amount }: { userId: number; amount: string }) => {
      await apiRequest("POST", `/api/admin/users/${userId}/recharge`, { amount });
    },
    onSuccess: (_, variables) => {
      toast({
        title: "充值成功",
        description: `用户ID ${variables.userId} 充值 ${variables.amount} 元成功`,
      });
      // 刷新报表数据
      queryClient.invalidateQueries({ queryKey: ['/api/admin/report'] });
    },
    onError: (error: Error) => {
      toast({
        title: "充值失败",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-yellow-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-400 text-center py-8">
        加载报表失败
      </div>
    );
  }

  // 将UTC时间转换为北京时间
  const formatBeijingTime = (date: Date | string | null) => {
    if (!date) return '无';
    const d = new Date(date);
    // 获取UTC时间戳，然后加8小时
    const beijingTime = new Date(d.getTime() + (8 * 60 * 60 * 1000));
    return beijingTime.toISOString().replace('T', ' ').substring(0, 19);
  };

  return (
    <div className="space-y-6">
      {/* 日期选择器和搜索框 */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="date" className="text-yellow-300">选择日期：</Label>
          <Input
            id="date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-black/50 border-yellow-600/50 text-yellow-300 w-48"
          />
        </div>
        <div className="flex-1 flex items-center gap-2">
          <Label htmlFor="search" className="text-yellow-300">搜索用户：</Label>
          <Input
            id="search"
            type="text"
            placeholder="输入用户名搜索..."
            value={searchUsername}
            onChange={(e) => setSearchUsername(e.target.value)}
            className="bg-black/50 border-yellow-600/50 text-yellow-300 placeholder:text-gray-500"
          />
        </div>
      </div>

      {/* 报表表格 */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-yellow-600/30">
              <th className="text-left p-3 text-yellow-400">用户ID</th>
              <th className="text-left p-3 text-yellow-400">用户名</th>
              <th className="text-right p-3 text-yellow-400">当前余额</th>
              <th className="text-center p-3 text-yellow-400">今日游戏数</th>
              <th className="text-center p-3 text-yellow-400">今日获胜数</th>
              <th className="text-center p-3 text-yellow-400">胜率</th>
              <th className="text-right p-3 text-yellow-400">今日盈亏</th>
              <th className="text-right p-3 text-yellow-400">今日充值</th>
              <th className="text-right p-3 text-yellow-400">总充值</th>
              <th className="text-center p-3 text-yellow-400">操作</th>
            </tr>
          </thead>
          <tbody>
            {reportData?.map((report: any) => (
              <tr key={report.user.id} className="border-b border-yellow-600/20 hover:bg-yellow-600/10">
                <td className="p-3 text-gray-300">{report.user.id}</td>
                <td className="p-3 text-gray-300">{report.user.username}</td>
                <td className="p-3 text-right text-gray-300">¥{report.user.balance}</td>
                <td className="p-3 text-center text-gray-300">{report.dailyStats.totalBets}</td>
                <td className="p-3 text-center text-gray-300">{report.dailyStats.totalWins}</td>
                <td className="p-3 text-center">
                  <span className={`font-bold ${
                    report.dailyStats.winRate > 50 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {report.dailyStats.winRate.toFixed(2)}%
                  </span>
                </td>
                <td className={`p-3 text-right font-bold ${
                  parseFloat(report.dailyStats.netProfit) >= 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  ¥{report.dailyStats.netProfit}
                </td>
                <td className="p-3 text-right text-gray-300">¥{report.todayRecharge || '0.00'}</td>
                <td className="p-3 text-right text-gray-300">¥{report.totalRecharge}</td>
                <td className="p-3 text-center space-x-2">
                  <Button
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={() => {
                      setSelectedUser(report);
                      setShowRechargeDetails(true);
                    }}
                  >
                    充值详情
                  </Button>
                  <Button
                    size="sm"
                    className="bg-yellow-600 hover:bg-yellow-700"
                    onClick={() => {
                      const amount = prompt(`为用户 ${report.user.username} 充值金额：`);
                      if (amount && parseFloat(amount) > 0) {
                        rechargeMutation.mutate({ 
                          userId: report.user.id, 
                          amount 
                        });
                      }
                    }}
                  >
                    充值
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          {reportData?.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-yellow-600/50 font-bold">
                <td colSpan={3} className="p-3 text-yellow-400">总计</td>
                <td className="p-3 text-center text-yellow-400">
                  {reportData.reduce((sum: number, r: any) => sum + r.dailyStats.totalBets, 0)}
                </td>
                <td className="p-3 text-center text-yellow-400">
                  {reportData.reduce((sum: number, r: any) => sum + r.dailyStats.totalWins, 0)}
                </td>
                <td className="p-3 text-center text-yellow-400">
                  {(
                    reportData.reduce((sum: number, r: any) => sum + r.dailyStats.totalWins, 0) /
                    Math.max(reportData.reduce((sum: number, r: any) => sum + r.dailyStats.totalBets, 0), 1) * 100
                  ).toFixed(2)}%
                </td>
                <td className={`p-3 text-right ${
                  reportData.reduce((sum: number, r: any) => sum + parseFloat(r.dailyStats.netProfit), 0) >= 0
                    ? 'text-green-400' 
                    : 'text-red-400'
                }`}>
                  ¥{reportData.reduce((sum: number, r: any) => sum + parseFloat(r.dailyStats.netProfit), 0).toFixed(2)}
                </td>
                <td className="p-3 text-right text-yellow-400">
                  ¥{reportData.reduce((sum: number, r: any) => sum + parseFloat(r.todayRecharge || '0'), 0).toFixed(2)}
                </td>
                <td className="p-3 text-right text-yellow-400">
                  ¥{reportData.reduce((sum: number, r: any) => sum + parseFloat(r.totalRecharge), 0).toFixed(2)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
        {reportData?.length === 0 && (
          <div className="text-center py-8 text-gray-400">
            暂无数据
          </div>
        )}
      </div>

      {/* 充值详情弹窗 */}
      <Dialog open={showRechargeDetails} onOpenChange={setShowRechargeDetails}>
        <DialogContent className="max-w-4xl bg-gray-900 text-gray-100 border-yellow-600/20">
          <DialogHeader>
            <DialogTitle className="text-yellow-500">
              {selectedUser?.user.username} 的充值记录
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-4 items-center">
              <div>
                <Label className="text-gray-400">时间范围</Label>
                <Select value={rechargePeriod} onValueChange={setRechargePeriod}>
                  <SelectTrigger className="w-32 bg-gray-800 border-yellow-600/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-yellow-600/20">
                    <SelectItem value="1week">最近一周</SelectItem>
                    <SelectItem value="1month">最近一月</SelectItem>
                    <SelectItem value="6months">最近六月</SelectItem>
                    <SelectItem value="all">全部记录</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 text-right space-x-4">
                <span className="text-gray-400">今日充值：</span>
                <span className="text-yellow-400 font-bold">¥{rechargeDetails?.todayRecharge || '0.00'}</span>
                <span className="text-gray-400">总充值：</span>
                <span className="text-yellow-400 font-bold">¥{rechargeDetails?.total || '0.00'}</span>
              </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-gray-900">
                  <tr className="border-b border-yellow-600/30">
                    <th className="text-left p-3 text-yellow-400">充值时间</th>
                    <th className="text-right p-3 text-yellow-400">充值金额</th>
                    <th className="text-center p-3 text-yellow-400">支付方式</th>
                    <th className="text-center p-3 text-yellow-400">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRechargeDetails ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-yellow-400 mx-auto" />
                      </td>
                    </tr>
                  ) : rechargeDetails?.records?.length > 0 ? (
                    rechargeDetails.records.map((record: any) => (
                      <tr key={record.id} className="border-b border-yellow-600/10">
                        <td className="p-3 text-gray-300">{formatBeijingTime(record.createdAt)}</td>
                        <td className="p-3 text-right text-gray-300">¥{record.amount}</td>
                        <td className="p-3 text-center text-gray-300">{record.paymentMethod || '系统'}</td>
                        <td className="p-3 text-center">
                          <span className="text-green-400">成功</span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-gray-500">
                        暂无充值记录
                      </td>
                    </tr>
                  )}
                </tbody>
                {rechargeDetails?.records?.length > 0 && (
                  <tfoot className="border-t-2 border-yellow-600/50">
                    <tr className="font-bold">
                      <td className="p-3 text-yellow-400">期间总计</td>
                      <td className="p-3 text-right text-yellow-400">¥{rechargeDetails?.periodTotal || '0.00'}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminPage() {
  const [selectedGame, setSelectedGame] = useState<number>(1);
  const [wildProbability, setWildProbability] = useState(0);
  const [scatterProbability, setScatterProbability] = useState(0);
  const [rtp, setRtp] = useState(0);
  const [symbolWeights, setSymbolWeights] = useState<Record<string, number | string>>({});
  const [payoutTable, setPayoutTable] = useState<Record<string, Record<number, number>>>({});
  
  // 登录状态
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [isLogging, setIsLogging] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  // 计算权重总和的辅助函数
  const calculateTotalWeight = (weights: Record<string, number | string>) => {
    return Object.values(weights).reduce((sum: number, value) => {
      const numValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
      return sum + numValue;
    }, 0);
  };

  // 检查管理员登录状态
  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        const response = await fetch('/api/admin/check', {
          credentials: 'include'
        });
        if (response.ok) {
          setIsAdminLoggedIn(true);
        }
      } catch (error) {
        console.error('Admin check failed:', error);
      }
    };
    checkAdminStatus();
  }, []);

  // 管理员登录处理
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLogging(true);
    
    try {
      const response = await apiRequest('POST', '/api/admin/login', loginForm);
      const data = await response.json();
      
      if (response.ok) {
        // 保存管理员令牌
        if (data.token) {
          localStorage.setItem('token', data.token);
        }
        toast({ title: "登录成功", description: "欢迎进入管理后台" });
        setIsAdminLoggedIn(true);
        queryClient.invalidateQueries(); // 刷新所有查询
      } else {
        toast({ 
          title: "登录失败", 
          description: data.message || "用户名或密码错误",
          variant: "destructive" 
        });
      }
    } catch (error) {
      toast({ 
        title: "登录错误", 
        description: "网络连接失败",
        variant: "destructive" 
      });
    } finally {
      setIsLogging(false);
    }
  };

  // 获取游戏列表
  const { data: games } = useQuery<Game[]>({
    queryKey: ["/api/games"],
    enabled: isAdminLoggedIn,
  });

  // 获取选中游戏的设置
  const { data: gameSettings } = useQuery<{
    game: Game;
    settings: GameSetting[];
    currentRtp: string;
  }>({
    queryKey: [`/api/admin/games/${selectedGame}/settings`],
    enabled: selectedGame > 0 && isAdminLoggedIn,
  });

  // 初始化设置值
  useEffect(() => {
    if (gameSettings) {
      // 从设置中加载RTP (优先使用设置中的值)
      const rtpSetting = gameSettings.settings.find((s: GameSetting) => s.setting === 'rtp');
      if (rtpSetting) {
        setRtp(parseFloat(rtpSetting.value));
      } else {
        setRtp(parseFloat(gameSettings.game.rtp));
      }
      
      // 解析权重设置 - 如果没有则使用默认值
      const weightSetting = gameSettings.settings.find((s: GameSetting) => s.setting === 'symbolWeights');
      if (weightSetting) {
        try {
          setSymbolWeights(JSON.parse(weightSetting.value));
        } catch (e) {
          console.error("Failed to parse weights", e);
          // 设置默认权重（适合75%-85% RTP）
          setSymbolWeights({
            '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': 3,  // 财神爷 - 最高价值，降低到3%
            '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp': 5,  // 财神像 - 高价值，5%
            '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp': 8,  // 财神跳舞 - 高价值，8%
            '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp': 10, // 财神云朵 - 中高价值，10%
            '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp': 15,
            '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': 15,
            '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': 20,
            '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': 15
          });
        }
      } else {
        // 没有设置时使用默认权重（适合75%-85% RTP）
        setSymbolWeights({
          '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': 3,
          '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp': 8,
          '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp': 10,
          '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp': 12,
          '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp': 15,
          '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': 15,
          '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': 20,
          '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': 15
        });
      }
      
      // 解析特殊符号概率
      const wildSetting = gameSettings.settings.find((s: GameSetting) => s.setting === 'wildProbability');
      setWildProbability(wildSetting ? parseFloat(wildSetting.value) : 3);
      
      const scatterSetting = gameSettings.settings.find((s: GameSetting) => s.setting === 'scatterProbability');
      setScatterProbability(scatterSetting ? parseFloat(scatterSetting.value) : 2);
      
      // 解析赔付表
      const payoutSetting = gameSettings.settings.find((s: GameSetting) => s.setting === 'payoutTable');
      if (payoutSetting) {
        try {
          setPayoutTable(JSON.parse(payoutSetting.value));
        } catch (e) {
          console.error("Failed to parse payout table", e);
        }
      }
    }
  }, [gameSettings]);

  // 更新RTP
  const updateRtpMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/admin/games/${selectedGame}/rtp`, { rtp });
    },
    onSuccess: () => {
      toast({
        title: "RTP更新成功",
        description: `RTP已设置为 ${rtp}%`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/games/${selectedGame}/settings`] });
    },
    onError: () => {
      toast({
        title: "更新失败",
        description: "请稍后重试",
        variant: "destructive",
      });
    },
  });

  // 更新特殊符号概率
  const updateSpecialSymbolsMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/admin/games/${selectedGame}/special-symbols`, { 
        wildProbability,
        scatterProbability 
      });
    },
    onSuccess: () => {
      toast({
        title: "特殊符号概率更新成功",
        description: `Wild: ${wildProbability}%, Scatter: ${scatterProbability}%`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/games/${selectedGame}/settings`] });
    },
    onError: () => {
      toast({
        title: "更新失败",
        description: "请稍后重试",
        variant: "destructive",
      });
    },
  });

  // 更新符号权重
  const updateWeightsMutation = useMutation({
    mutationFn: async () => {
      // 转换所有值为数字
      const numericWeights = Object.fromEntries(
        Object.entries(symbolWeights).map(([key, value]) => [key, typeof value === 'string' ? parseFloat(value) || 0 : value])
      );
      await apiRequest("POST", `/api/admin/games/${selectedGame}/weights`, { weights: numericWeights });
    },
    onSuccess: () => {
      toast({
        title: "符号权重更新成功",
        description: "新的权重已应用到游戏",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/games/${selectedGame}/settings`] });
    },
    onError: () => {
      toast({
        title: "更新失败",
        description: "请确保权重总和为100",
        variant: "destructive",
      });
    },
  });

  // 更新赔付表
  const updatePayoutsMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/admin/games/${selectedGame}/payouts`, { payouts: payoutTable });
    },
    onSuccess: () => {
      toast({
        title: "赔付表更新成功",
        description: "新的符号倍数已应用到游戏",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/games/${selectedGame}/settings`] });
    },
    onError: () => {
      toast({
        title: "更新失败",
        description: "请稍后重试",
        variant: "destructive",
      });
    },
  });

  // 财神老虎的符号名称映射
  const symbolNames: Record<string, string> = {
    '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': '财神爷',
    '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp': '财神像',
    '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp': '财神跳舞',
    '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp': '财神云朵',
    '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp': '老虎',
    '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': '福袋',
    '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': '红包书',
    '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': '红包'
  };

  // 登录界面
  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f23 100%)',
      }}>
        <Card className="w-full max-w-md border-yellow-600/20 bg-gray-900/90 backdrop-blur">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-yellow-500">管理员登录</CardTitle>
            <CardDescription className="text-gray-400">
              请输入管理员账号密码以访问后台
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-gray-200">用户名</Label>
                <Input
                  id="username"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                  placeholder="请输入管理员用户名"
                  className="bg-gray-800 border-gray-700 text-white placeholder-gray-500"
                  disabled={isLogging}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-200">密码</Label>
                <Input
                  id="password"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                  placeholder="请输入管理员密码"
                  className="bg-gray-800 border-gray-700 text-white placeholder-gray-500"
                  disabled={isLogging}
                />
              </div>

              <Button
                type="submit"
                disabled={isLogging}
                className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-bold"
              >
                {isLogging ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    登录中...
                  </>
                ) : (
                  "登录"
                )}
              </Button>
              
              <div className="text-center text-sm text-gray-400">
                默认账号：admin / 密码：casino888
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 管理后台主界面
  return (
    <div className="min-h-screen p-4"
      style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f23 100%)',
      }}
    >
      <div className="max-w-6xl mx-auto">
        {/* 头部 */}
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-yellow-400">游戏管理后台</h1>
          <div className="flex gap-2">
            <Button
              onClick={async () => {
                await apiRequest('POST', '/api/admin/logout');
                localStorage.removeItem('token'); // 清除管理员令牌
                setIsAdminLoggedIn(false);
                toast({ title: "已退出", description: "管理员已登出" });
              }}
              variant="outline"
              className="border-red-600 text-red-400 hover:bg-red-600/20"
            >
              退出登录
            </Button>
            <Button 
              onClick={() => setLocation("/")}
              className="bg-yellow-600 hover:bg-yellow-700"
            >
              返回游戏大厅
            </Button>
          </div>
        </div>

        {/* 游戏选择 */}
        <Card className="mb-6 bg-black/50 border-yellow-600/30">
          <CardHeader>
            <CardTitle className="text-yellow-400">选择游戏</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {games?.map((game) => (
                <Button
                  key={game.id}
                  onClick={() => setSelectedGame(game.id)}
                  variant={selectedGame === game.id ? "default" : "outline"}
                  className={selectedGame === game.id 
                    ? "bg-yellow-600 hover:bg-yellow-700" 
                    : "border-yellow-600/50 text-yellow-400"}
                >
                  {game.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 设置标签页 */}
        <Tabs defaultValue="rtp" className="space-y-4">
          <TabsList className="bg-black/50 border border-yellow-600/30">
            <TabsTrigger value="rtp" className="data-[state=active]:bg-yellow-600">RTP设置</TabsTrigger>
            <TabsTrigger value="special" className="data-[state=active]:bg-yellow-600">特殊符号</TabsTrigger>
            <TabsTrigger value="weights" className="data-[state=active]:bg-yellow-600">符号权重</TabsTrigger>
            <TabsTrigger value="payouts" className="data-[state=active]:bg-yellow-600">符号倍数</TabsTrigger>
            <TabsTrigger value="report" className="data-[state=active]:bg-yellow-600">团队报表</TabsTrigger>
          </TabsList>

          {/* RTP设置 */}
          <TabsContent value="rtp">
            <Card className="bg-black/50 border-yellow-600/30">
              <CardHeader>
                <CardTitle className="text-yellow-400">RTP (玩家回报率)</CardTitle>
                <CardDescription className="text-gray-400">
                  设置游戏的理论回报率，控制范围：75% - 85%
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-yellow-300">当前RTP: {rtp}%</Label>
                  <Slider 
                    value={[rtp]} 
                    onValueChange={([value]) => setRtp(value)}
                    min={75}
                    max={85}
                    step={0.1}
                    className="mt-2"
                  />
                  <div className="flex justify-between text-sm text-gray-400 mt-1">
                    <span>75%</span>
                    <span>85%</span>
                  </div>
                </div>
                <Button 
                  onClick={() => updateRtpMutation.mutate()}
                  disabled={updateRtpMutation.isPending}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  {updateRtpMutation.isPending ? "更新中..." : "保存RTP设置"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 特殊符号设置 */}
          <TabsContent value="special">
            <Card className="bg-black/50 border-yellow-600/30">
              <CardHeader>
                <CardTitle className="text-yellow-400">特殊符号概率</CardTitle>
                <CardDescription className="text-gray-400">
                  调整Wild和Scatter符号的出现概率
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label className="text-yellow-300">Wild符号概率: {wildProbability}%</Label>
                  <Slider 
                    value={[wildProbability]} 
                    onValueChange={([value]) => setWildProbability(value)}
                    min={0}
                    max={10}
                    step={0.5}
                    className="mt-2"
                  />
                  <p className="text-sm text-gray-400 mt-1">Wild可以替代任何符号</p>
                </div>
                
                <div>
                  <Label className="text-yellow-300">Scatter符号概率: {scatterProbability}%</Label>
                  <Slider 
                    value={[scatterProbability]} 
                    onValueChange={([value]) => setScatterProbability(value)}
                    min={0}
                    max={10}
                    step={0.5}
                    className="mt-2"
                  />
                  <p className="text-sm text-gray-400 mt-1">3个Scatter触发免费旋转</p>
                </div>

                <Button 
                  onClick={() => updateSpecialSymbolsMutation.mutate()}
                  disabled={updateSpecialSymbolsMutation.isPending}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  {updateSpecialSymbolsMutation.isPending ? "更新中..." : "保存特殊符号设置"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 符号权重设置 */}
          <TabsContent value="weights">
            <Card className="bg-black/50 border-yellow-600/30">
              <CardHeader>
                <CardTitle className="text-yellow-400">符号权重分配</CardTitle>
                <CardDescription className="text-gray-400">
                  调整各符号的出现权重（总和必须为100）
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(symbolWeights).map(([symbol, weight]) => (
                  <div key={symbol} className="flex items-center gap-4">
                    <img 
                      src={symbol} 
                      alt={symbolNames[symbol] || '符号'} 
                      className="w-12 h-12 object-contain"
                    />
                    <div className="flex-1">
                      <Label className="text-yellow-300">{symbolNames[symbol] || symbol}</Label>
                      <Input
                        type="text"
                        value={weight}
                        onChange={(e) => {
                          const value = e.target.value;
                          // 允许输入空值或数字
                          if (value === '' || /^\d*\.?\d*$/.test(value)) {
                            const newWeight = value === '' ? '' : value;
                            setSymbolWeights(prev => ({
                              ...prev,
                              [symbol]: newWeight
                            }));
                          }
                        }}
                        onBlur={(e) => {
                          // 失焦时转换为数字
                          const value = e.target.value;
                          const newWeight = parseFloat(value) || 0;
                          setSymbolWeights(prev => ({
                            ...prev,
                            [symbol]: newWeight
                          }));
                        }}
                        min={0}
                        max={100}
                        step={1}
                        className="mt-1 bg-black/50 border-yellow-600/50 text-yellow-300"
                      />
                    </div>
                    <span className="text-yellow-400 w-12">{weight}%</span>
                  </div>
                ))}
                
                <div className="pt-4 border-t border-yellow-600/30">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-yellow-300">总计权重：</span>
                    <span className={`font-bold ${
                      calculateTotalWeight(symbolWeights) === 100 
                        ? 'text-green-400' 
                        : 'text-red-400'
                    }`}>
                      {calculateTotalWeight(symbolWeights)}%
                    </span>
                  </div>
                  
                  <Button 
                    onClick={() => updateWeightsMutation.mutate()}
                    disabled={
                      updateWeightsMutation.isPending || 
                      calculateTotalWeight(symbolWeights) !== 100
                    }
                    className="bg-yellow-600 hover:bg-yellow-700 w-full"
                  >
                    {updateWeightsMutation.isPending ? "更新中..." : "保存权重设置"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 符号倍数设置 */}
          <TabsContent value="payouts">
            <Card className="bg-black/50 border-yellow-600/30">
              <CardHeader>
                <CardTitle className="text-yellow-400">符号倍数（赔付表）</CardTitle>
                <CardDescription className="text-gray-400">
                  设置每个符号的3连、4连、5连赔付倍数
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {Object.entries(payoutTable).map(([symbol, payouts]) => (
                  <div key={symbol} className="border border-yellow-600/30 rounded-lg p-4">
                    <div className="flex items-center gap-4 mb-4">
                      <img 
                        src={symbol} 
                        alt={symbolNames[symbol] || '符号'} 
                        className="w-16 h-16 object-contain"
                      />
                      <h4 className="text-yellow-300 font-bold text-lg">{symbolNames[symbol] || symbol}</h4>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label className="text-yellow-300">3连倍数</Label>
                        <Input
                          type="text"
                          value={payouts[3] || ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === '' || /^\d*$/.test(value)) {
                              setPayoutTable(prev => ({
                                ...prev,
                                [symbol]: {
                                  ...prev[symbol],
                                  3: value === '' ? 0 : parseInt(value) || 0
                                }
                              }));
                            }
                          }}
                          min={0}
                          max={1000}
                          className="mt-1 bg-black/50 border-yellow-600/50 text-yellow-300"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-yellow-300">4连倍数</Label>
                        <Input
                          type="text"
                          value={payouts[4] || ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === '' || /^\d*$/.test(value)) {
                              setPayoutTable(prev => ({
                                ...prev,
                                [symbol]: {
                                  ...prev[symbol],
                                  4: value === '' ? 0 : parseInt(value) || 0
                                }
                              }));
                            }
                          }}
                          min={0}
                          max={1000}
                          className="mt-1 bg-black/50 border-yellow-600/50 text-yellow-300"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-yellow-300">5连倍数</Label>
                        <Input
                          type="text"
                          value={payouts[5] || ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === '' || /^\d*$/.test(value)) {
                              setPayoutTable(prev => ({
                                ...prev,
                                [symbol]: {
                                  ...prev[symbol],
                                  5: value === '' ? 0 : parseInt(value) || 0
                                }
                              }));
                            }
                          }}
                          min={0}
                          max={1000}
                          className="mt-1 bg-black/50 border-yellow-600/50 text-yellow-300"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                
                <Button 
                  onClick={() => updatePayoutsMutation.mutate()}
                  disabled={updatePayoutsMutation.isPending}
                  className="bg-yellow-600 hover:bg-yellow-700 w-full"
                >
                  {updatePayoutsMutation.isPending ? "更新中..." : "保存赔付表设置"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 团队报表 */}
          <TabsContent value="report">
            <Card className="bg-black/50 border-yellow-600/30">
              <CardHeader>
                <CardTitle className="text-yellow-400">团队报表</CardTitle>
                <CardDescription className="text-gray-400">
                  查看所有用户的当日统计数据和充值信息
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TeamReport />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}