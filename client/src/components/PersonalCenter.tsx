import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { ArrowRightLeft, Loader2, Wallet, GamepadIcon, History } from 'lucide-react';

export default function PersonalCenter() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferMode, setTransferMode] = useState<'deposit' | 'withdraw'>('deposit');

  // 查询游戏余额
  const { data: gameBalanceData, isLoading: gameBalanceLoading, refetch: refetchGameBalance } = useQuery({
    queryKey: ['/api/transfer/game-balance'],
    enabled: !!user,
    staleTime: 5000, // 5秒后重新获取
    refetchInterval: 10000 // 每10秒自动刷新
  });

  // 转入余额
  const depositMutation = useMutation({
    mutationFn: async (amount: number) => {
      const res = await apiRequest('POST', '/api/transfer/deposit', { amount });
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: '转入成功',
        description: `成功转入 ¥${transferAmount} 到游戏账户`,
      });
      setShowTransferDialog(false);
      setTransferAmount('');
      // 刷新余额
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      refetchGameBalance();
    },
    onError: (error: Error) => {
      toast({
        title: '转入失败',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // 提取余额
  const withdrawMutation = useMutation({
    mutationFn: async (amount?: number) => {
      const res = await apiRequest('POST', '/api/transfer/withdraw', amount ? { amount } : {});
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: '提取成功',
        description: `成功提取 ¥${data.withdrawAmount} 到平台账户`,
      });
      setShowTransferDialog(false);
      setTransferAmount('');
      // 刷新余额
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      refetchGameBalance();
    },
    onError: (error: Error) => {
      toast({
        title: '提取失败',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // 查询游戏记录
  const { data: gameHistoryData, isLoading: historyLoading } = useQuery({
    queryKey: ['/api/user/game-history'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/user/game-history?limit=10&offset=0');
      return await res.json();
    },
    enabled: !!user
  });

  const handleTransfer = () => {
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: '无效金额',
        description: '请输入有效的转账金额',
        variant: 'destructive',
      });
      return;
    }

    if (transferMode === 'deposit') {
      // 检查平台余额是否足够
      if (user && amount > parseFloat(user.balance)) {
        toast({
          title: '余额不足',
          description: '平台余额不足，无法转入',
          variant: 'destructive',
        });
        return;
      }
      depositMutation.mutate(amount);
    } else {
      withdrawMutation.mutate(amount);
    }
  };

  const handleWithdrawAll = () => {
    withdrawMutation.mutate();
  };

  if (!user) {
    return <div>请先登录</div>;
  }

  const gameBalance = gameBalanceData?.balance || 0;
  const platformBalance = parseFloat(user.balance);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 账户信息卡片 */}
      <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-300">
        <CardHeader>
          <CardTitle className="text-amber-900">账户信息</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="text-amber-700">用户名</Label>
              <p className="text-lg font-semibold text-amber-900">{user.username}</p>
            </div>
            <div>
              <Label className="text-amber-700">注册时间</Label>
              <p className="text-lg text-amber-800">
                {new Date(user.createdAt).toLocaleDateString('zh-CN')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 余额信息卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-300">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-green-900 flex items-center gap-2">
              <Wallet className="w-5 h-5" />
              平台余额
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-900">
              ¥{platformBalance.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-300">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <GamepadIcon className="w-5 h-5" />
              PG游戏余额
            </CardTitle>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => refetchGameBalance()}
              disabled={gameBalanceLoading}
            >
              {gameBalanceLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                '刷新'
              )}
            </Button>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-900">
              ¥{gameBalance.toFixed(2)}
            </p>
            <Button
              className="mt-4 w-full"
              onClick={() => setShowTransferDialog(true)}
            >
              <ArrowRightLeft className="w-4 h-4 mr-2" />
              余额转账
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 游戏记录 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            最近游戏记录
          </CardTitle>
        </CardHeader>
        <CardContent>
          {historyLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
            </div>
          ) : gameHistoryData?.history?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">游戏</th>
                    <th className="text-center p-2">投注</th>
                    <th className="text-center p-2">赢取</th>
                    <th className="text-center p-2">净盈亏</th>
                    <th className="text-center p-2">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {gameHistoryData.history.map((record: any) => (
                    <tr key={record.id} className="border-b">
                      <td className="p-2">{record.gameName || record.gameCode}</td>
                      <td className="text-center p-2">¥{record.amount}</td>
                      <td className="text-center p-2">¥{record.detail || '0'}</td>
                      <td className="text-center p-2">
                        <span className={parseFloat(record.detail || '0') - parseFloat(record.amount) >= 0 ? 'text-green-600' : 'text-red-600'}>
                          ¥{(parseFloat(record.detail || '0') - parseFloat(record.amount)).toFixed(2)}
                        </span>
                      </td>
                      <td className="text-center p-2 text-gray-600">
                        {new Date(record.createdAt).toLocaleString('zh-CN', {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              暂无游戏记录
            </div>
          )}
        </CardContent>
      </Card>

      {/* 转账对话框 */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>余额转账</DialogTitle>
            <DialogDescription>
              在平台账户和PG游戏账户之间转移余额
            </DialogDescription>
          </DialogHeader>
          
          <Tabs value={transferMode} onValueChange={(v) => setTransferMode(v as 'deposit' | 'withdraw')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="deposit">转入游戏</TabsTrigger>
              <TabsTrigger value="withdraw">提取到平台</TabsTrigger>
            </TabsList>
            
            <TabsContent value="deposit" className="space-y-4">
              <div className="space-y-2">
                <Label>转入金额</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="请输入转入金额"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                />
                <p className="text-sm text-gray-600">
                  平台余额: ¥{platformBalance.toFixed(2)}
                </p>
              </div>
              <Button
                className="w-full"
                onClick={handleTransfer}
                disabled={depositMutation.isPending}
              >
                {depositMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                确认转入
              </Button>
            </TabsContent>
            
            <TabsContent value="withdraw" className="space-y-4">
              <div className="space-y-2">
                <Label>提取金额</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="请输入提取金额"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                />
                <p className="text-sm text-gray-600">
                  游戏余额: ¥{gameBalance.toFixed(2)}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={handleTransfer}
                  disabled={withdrawMutation.isPending}
                >
                  {withdrawMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  确认提取
                </Button>
                <Button
                  variant="outline"
                  onClick={handleWithdrawAll}
                  disabled={withdrawMutation.isPending || gameBalance <= 0}
                >
                  全部提取
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}