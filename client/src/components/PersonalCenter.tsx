import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { ArrowRightLeft, Loader2, Wallet, GamepadIcon, History, ChevronDown } from 'lucide-react';
import { useI18n, languageOptions, Language } from '@/lib/i18n';

export default function PersonalCenter() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language, setLanguage } = useI18n();
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferMode, setTransferMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [showTransactions, setShowTransactions] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [trc20Address, setTrc20Address] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'trc20' | 'bankCard'>('trc20');
  const [bankCardNumber, setBankCardNumber] = useState('');
  const [bankCardName, setBankCardName] = useState('');
  const [bankName, setBankName] = useState('');
  
  // 客服设置状态
  const [customerServiceSettings, setCustomerServiceSettings] = useState({
    onlineServiceUrl: '',
    telegramUrl: '',
    serviceContent: ''
  });
  
  // 加载客服设置
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await apiRequest('GET', '/api/settings/customer-service');
        const data = await res.json();
        if (data.success && data.settings) {
          setCustomerServiceSettings(data.settings);
        }
      } catch (error) {
        console.error('加载客服设置失败:', error);
      }
    };
    loadSettings();
  }, []);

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
        title: t.messages.operationSuccess,
        description: `${t.profile.transferSuccess} ${t.common.currency}${transferAmount}`,
      });
      setShowTransferDialog(false);
      setTransferAmount('');
      // 刷新余额
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      refetchGameBalance();
    },
    onError: (error: Error) => {
      toast({
        title: t.profile.transferFailed,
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
        title: t.messages.operationSuccess,
        description: `${t.profile.transferSuccess} ${t.common.currency}${data.withdrawAmount}`,
      });
      setShowTransferDialog(false);
      setTransferAmount('');
      // 刷新余额
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      refetchGameBalance();
    },
    onError: (error: Error) => {
      toast({
        title: t.profile.transferFailed,
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // 查询交易记录
  const { data: transactionData, isLoading: historyLoading } = useQuery({
    queryKey: ['/api/user/transactions'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/user/transactions?limit=20');
      return await res.json();
    },
    enabled: !!user
  });

  const handleTransfer = () => {
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: t.errors.unknownError,
        description: t.finance.invalidBankInfo,
        variant: 'destructive',
      });
      return;
    }

    if (transferMode === 'deposit') {
      // "转入平台" - 从游戏转入平台
      withdrawMutation.mutate(amount);
    } else {
      // "转出到游戏" - 从平台转出到游戏
      // 检查平台余额是否足够
      if (user && amount > parseFloat(user.balance)) {
        toast({
          title: t.game.balanceInsufficient,
          description: t.game.balanceInsufficient,
          variant: 'destructive',
        });
        return;
      }
      depositMutation.mutate(amount);
    }
  };

  const handleWithdrawAll = () => {
    withdrawMutation.mutate();
  };
  
  // 平台余额提现mutation
  const platformWithdrawMutation = useMutation({
    mutationFn: async (data: { 
      amount: number; 
      withdrawalMethod: 'trc20' | 'bankCard';
      trc20Address?: string;
      bankAccount?: string;
      bankName?: string;
      accountName?: string;
    }) => {
      const res = await apiRequest('POST', '/api/user/withdraw', data);
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: '提现申请已提交',
        description: `提现金额 ¥${data.amount} 已提交审核，请等待管理员处理`,
      });
      setShowWithdrawDialog(false);
      setWithdrawAmount('');
      setTrc20Address('');
      setBankCardNumber('');
      setBankCardName('');
      setBankName('');
      // 刷新余额
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
    },
    onError: (error: Error) => {
      toast({
        title: '提现失败',
        description: error.message,
        variant: 'destructive',
      });
    }
  });
  
  const handlePlatformWithdraw = () => {
    const amount = parseFloat(withdrawAmount);
    
    // 验证金额
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: '无效金额',
        description: '请输入有效的提现金额',
        variant: 'destructive',
      });
      return;
    }
    
    // 根据提现方式验证
    if (withdrawMethod === 'trc20') {
      // 验证TRC20地址
      if (!trc20Address || !trc20Address.startsWith('T') || trc20Address.length !== 34) {
        toast({
          title: '无效地址',
          description: '请输入有效的TRC20钱包地址',
          variant: 'destructive',
        });
        return;
      }
    } else {
      // 验证银行卡信息
      if (!bankCardNumber || !bankCardName || !bankName) {
        toast({
          title: '信息不完整',
          description: '请填写完整的银行卡信息',
          variant: 'destructive',
        });
        return;
      }
    }
    
    // 检查余额
    if (user && amount > parseFloat(user.balance)) {
      toast({
        title: '余额不足',
        description: '平台余额不足',
        variant: 'destructive',
      });
      return;
    }
    
    const withdrawData = withdrawMethod === 'trc20' 
      ? {
          amount,
          withdrawalMethod: 'trc20' as const,
          trc20Address
        }
      : {
          amount,
          withdrawalMethod: 'bankCard' as const,
          bankAccount: bankCardNumber,
          bankName: bankName,
          accountName: bankCardName
        };
    
    platformWithdrawMutation.mutate(withdrawData);
  };

  if (!user) {
    return <div>{t.auth.loginTitle}</div>;
  }

  const gameBalance = gameBalanceData?.balance || 0;
  const platformBalance = parseFloat(user.balance);

  return (
    <div className="max-w-4xl mx-auto space-y-0">
      {/* 账户信息卡片 */}
      <Card className="bg-transparent/20 backdrop-blur-sm border-amber-400/30 shadow-lg">
        <CardHeader>
          <CardTitle className="text-amber-400 font-bold" style={{
            textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(251,191,36,0.5)'
          }}>{t.profile.accountInfo}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-6">
            <div className="text-center">
              <Label className="text-amber-300 font-medium">{t.common.username}</Label>
              <p className="text-lg font-semibold text-white" style={{
                textShadow: '0 1px 2px rgba(0,0,0,0.8)'
              }}>{user.username}</p>
            </div>
            <div className="text-center">
              <Label className="text-amber-300 font-medium">{t.profile.languageSettings}</Label>
              <Select value={language} onValueChange={(value: Language) => setLanguage(value)}>
                <SelectTrigger className="w-full mt-1 bg-black/30 border-amber-500/30">
                  <SelectValue placeholder={t.auth.selectLanguage} />
                </SelectTrigger>
                <SelectContent>
                  {languageOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.flag} {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 余额信息卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <Card className="bg-transparent/20 backdrop-blur-sm border-amber-400/30 shadow-lg rounded-r-none md:rounded-r-none">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-amber-400 font-bold flex items-center gap-2" style={{
              textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(251,191,36,0.5)'
            }}>
              <Wallet className="w-5 h-5" />
              {t.game.platformBalance}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white" style={{
              textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(255,255,255,0.3)'
            }}>
              {t.common.currency}{platformBalance.toFixed(2)}
            </p>
            <Button
              className="mt-4 bg-amber-600 hover:bg-amber-700 text-white font-bold border-0 text-sm px-4 py-2"
              onClick={() => setShowWithdrawDialog(true)}
              style={{
                background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
              }}
            >
              {t.finance.withdraw}
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-transparent/20 backdrop-blur-sm border-amber-400/30 shadow-lg rounded-l-none md:rounded-l-none border-l-0">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-amber-400 font-bold flex items-center gap-2" style={{
              textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(251,191,36,0.5)'
            }}>
              <GamepadIcon className="w-5 h-5" />
              {t.game.gameBalance}
            </CardTitle>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => refetchGameBalance()}
              disabled={gameBalanceLoading}
              className="text-amber-300 hover:text-amber-100 hover:bg-amber-400/20"
            >
              {gameBalanceLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                t.common.refresh
              )}
            </Button>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white" style={{
              textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(255,255,255,0.3)'
            }}>
              {t.common.currency}{gameBalance.toFixed(2)}
            </p>
            <Button
              className="mt-4 w-full bg-amber-600 hover:bg-amber-700 text-white font-bold border-0"
              onClick={() => setShowTransferDialog(true)}
              style={{
                background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
              }}
            >
              <ArrowRightLeft className="w-4 h-4 mr-2" />
              {t.profile.balanceTransfer}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 游戏记录 */}
      <Card className="bg-transparent/20 backdrop-blur-sm border-amber-400/30 shadow-lg">
        <CardHeader
          className="cursor-pointer"
          onClick={() => setShowTransactions(!showTransactions)}
        >
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-amber-400" />
              <span className="text-amber-400 font-bold" style={{
                textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(251,191,36,0.5)'
              }}>{t.profile.transactionHistory}</span>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-amber-400 transition-transform ${
                showTransactions ? 'rotate-180' : ''
              }`}
            />
          </CardTitle>
        </CardHeader>
        {showTransactions && (
          <CardContent>
          {historyLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
            </div>
          ) : transactionData?.transactions?.length > 0 ? (
            <div className="space-y-3">
              {transactionData.transactions.map((record: any) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 bg-black/30 rounded-lg border border-amber-400/20"
                >
                  <div className="flex-1">
                    <p className="font-medium text-white" style={{
                      textShadow: '0 1px 2px rgba(0,0,0,0.8)'
                    }}>
                      {(() => {
                        // 根据type字段显示对应的翻译
                        if (record.type === 'recharge') return t.finance.recharge;
                        if (record.type === 'withdraw') return t.finance.withdraw;
                        if (record.type === 'transfer_in') return t.profile.transferIn;
                        if (record.type === 'transfer_out') return t.profile.transferOut;
                        return record.description || record.type;
                      })()}
                    </p>
                    <p className="text-sm text-amber-200" style={{
                      textShadow: '0 1px 2px rgba(0,0,0,0.8)'
                    }}>
                      {new Date(record.createdAt).toLocaleString(language === 'th' ? 'th-TH' : 'zh-CN')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`font-medium ${
                      parseFloat(record.amount) > 0 ? 'text-green-400' : 'text-red-400'
                    }`} style={{
                      textShadow: '0 1px 2px rgba(0,0,0,0.8)'
                    }}>
                      {parseFloat(record.amount) > 0 ? '+' : ''}
                      {t.common.currency}{Math.abs(parseFloat(record.amount)).toFixed(2)}
                    </p>
                    <p className="text-sm text-amber-200" style={{
                      textShadow: '0 1px 2px rgba(0,0,0,0.8)'
                    }}>
                      {t.common.balance}: {t.common.currency}{parseFloat(record.balanceAfter).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-amber-300" style={{
              textShadow: '0 1px 2px rgba(0,0,0,0.8)'
            }}>
              {t.errors.notFound}
            </div>
          )}
          </CardContent>
        )}
      </Card>

      {/* 提现对话框 */}
      <Dialog open={showWithdrawDialog} onOpenChange={setShowWithdrawDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.finance.withdraw}</DialogTitle>
            <DialogDescription>
              {t.finance.withdrawInstruction}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t.finance.withdrawMethod}</Label>
              <Tabs value={withdrawMethod} onValueChange={(v) => setWithdrawMethod(v as 'trc20' | 'bankCard')}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="trc20">{t.finance.trc20Address}</TabsTrigger>
                  <TabsTrigger value="bankCard">{t.finance.bankCard}</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="space-y-2">
              <Label>{t.finance.withdrawAmount}</Label>
              <Input
                type="number"
                step="0.01"
                placeholder={t.finance.withdrawAmount}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
              />
              <p className="text-sm text-gray-600">
                {t.common.balance}: {t.common.currency}{platformBalance.toFixed(2)}
              </p>
            </div>
            
            {withdrawMethod === 'trc20' ? (
              <div className="space-y-2">
                <Label>{t.finance.trc20Address}</Label>
                <Input
                  type="text"
                  placeholder={t.finance.trc20Address}
                  value={trc20Address}
                  onChange={(e) => setTrc20Address(e.target.value)}
                />
                <p className="text-sm text-gray-600">
                  {t.finance.invalidAddress}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>{t.finance.bankCardNumber}</Label>
                  <Input
                    type="text"
                    placeholder={t.finance.bankCardNumber}
                    value={bankCardNumber}
                    onChange={(e) => setBankCardNumber(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>{t.finance.accountName}</Label>
                  <Input
                    type="text"
                    placeholder={t.finance.accountName}
                    value={bankCardName}
                    onChange={(e) => setBankCardName(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>{t.finance.bankName}</Label>
                  <Input
                    type="text"
                    placeholder={t.finance.bankName}
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                </div>
              </>
            )}
            
            <Button
              className="w-full"
              onClick={handlePlatformWithdraw}
              disabled={platformWithdrawMutation.isPending}
            >
              {platformWithdrawMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              {t.common.confirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 转账对话框 */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.profile.balanceTransfer}</DialogTitle>
            <DialogDescription>
              {t.profile.balanceTransfer}
            </DialogDescription>
          </DialogHeader>
          
          <Tabs value={transferMode} onValueChange={(v) => setTransferMode(v as 'deposit' | 'withdraw')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="deposit">{t.profile.transferIn}</TabsTrigger>
              <TabsTrigger value="withdraw">{t.profile.transferOut}</TabsTrigger>
            </TabsList>
            
            <TabsContent value="deposit" className="space-y-4">
              <div className="space-y-2">
                <Label>{t.profile.transferAmount}</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder={t.profile.transferAmount}
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                />
                <p className="text-sm text-gray-600">
                  {t.game.platformBalance}: {t.common.currency}{platformBalance.toFixed(2)}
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
                {t.common.confirm}
              </Button>
            </TabsContent>
            
            <TabsContent value="withdraw" className="space-y-4">
              <div className="space-y-2">
                <Label>{t.profile.transferAmount}</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder={t.profile.transferAmount}
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                />
                <p className="text-sm text-gray-600">
                  {t.game.gameBalance}: {t.common.currency}{gameBalance.toFixed(2)}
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
                  {t.common.confirm}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleWithdrawAll}
                  disabled={withdrawMutation.isPending || gameBalance <= 0}
                >
                  {t.common.all}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}