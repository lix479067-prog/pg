import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Copy, Loader2 } from "lucide-react";

export default function RechargePage() {
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [finalAmount, setFinalAmount] = useState("");
  const [showRechargeInfo, setShowRechargeInfo] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Load recharge settings
  const { data: rechargeSettings } = useQuery({
    queryKey: ['/api/settings/recharge'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/settings/recharge');
      if (!res.ok) throw new Error('Failed to load recharge settings');
      return res.json();
    }
  });

  // Generate unique random amount
  const generateAmountMutation = useMutation({
    mutationFn: async (amount: number) => {
      const res = await apiRequest('POST', '/api/recharge/generate-amount', { amount });
      if (!res.ok) throw new Error('Failed to generate amount');
      return res.json();
    },
    onSuccess: (data) => {
      setFinalAmount(data.finalAmount);
    },
    onError: (error: Error) => {
      toast({
        title: "生成金额失败",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Check transaction on blockchain
  const checkTransactionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/recharge/check-transaction', {
        expectedAmount: finalAmount,
        originalAmount: rechargeAmount
      });
      if (!res.ok) throw new Error('Transaction check failed');
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "生成订单成功",
          description: "请等待到账",
        });
        // Reset form
        setShowRechargeInfo(false);
        setRechargeAmount("");
        setFinalAmount("");
        // No need to refresh balance immediately as it's pending
      } else {
        toast({
          title: "未查询到转账记录",
          description: "请确认转账已完成，稍后再试",
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "查询失败",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Generate random amount when user enters amount
  const handleAmountChange = (value: string) => {
    setRechargeAmount(value);
    if (value && !isNaN(Number(value)) && Number(value) > 0) {
      generateAmountMutation.mutate(Number(value));
    } else {
      setFinalAmount("");
    }
  };

  const handleCopyAddress = () => {
    if (rechargeSettings?.settings?.trc20Address) {
      navigator.clipboard.writeText(rechargeSettings.settings.trc20Address);
      toast({
        title: "复制成功",
        description: "TRC20地址已复制到剪贴板",
      });
    }
  };

  const handleRecharge = () => {
    if (!rechargeAmount || !finalAmount) {
      toast({
        title: "请输入充值金额",
        variant: "destructive",
      });
      return;
    }
    setShowRechargeInfo(true);
  };

  return (
    <div className="bg-white/90 border-2 border-amber-400 rounded-lg p-8 shadow-lg shadow-amber-400/30">
      <div className="text-6xl mb-6 text-center">💰</div>
      <h3 
        className="text-2xl font-bold mb-4 text-center"
        style={{
          color: '#F59E0B',
          textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
          fontWeight: '900',
          letterSpacing: '1.5px'
        }}
      >
        充值方式
      </h3>

      {!showRechargeInfo ? (
        <div className="space-y-6">
          <div className="text-amber-700 text-lg text-center font-medium whitespace-pre-line">
            {rechargeSettings?.settings?.rechargeContent || '请输入充值金额，系统将为您生成专属充值地址'}
          </div>

          {rechargeSettings?.settings?.isRechargeEnabled === false ? (
            <div className="max-w-md mx-auto">
              <div className="bg-red-50 border-2 border-red-300 rounded-lg p-6 text-center">
                <div className="text-4xl mb-4">⚠️</div>
                <p className="text-lg text-red-700 font-medium mb-2">充值通道暂不可用</p>
                <p className="text-sm text-red-600">请联系在线客服或者您的游戏经理充值</p>
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto space-y-4">
              <div>
                <Label className="text-lg">充值金额 (USDT)</Label>
                <Input
                  type="number"
                  placeholder="请输入充值金额"
                  value={rechargeAmount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="text-lg"
                />
              </div>

              {finalAmount && (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-4">
                  <p className="text-sm text-amber-700 mb-1">实际充值金额：</p>
                  <p className="text-2xl font-bold text-amber-800">{finalAmount} USDT</p>
                  <p className="text-xs text-amber-600 mt-2">* 请按照此金额转账，以便系统自动识别</p>
                </div>
              )}

              <Button
                onClick={handleRecharge}
                disabled={!rechargeAmount || !finalAmount}
                className="w-full text-lg py-6"
                style={{
                  background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)',
                  boxShadow: '0 2px 8px rgba(245,158,11,0.4)'
                }}
              >
                生成充值信息
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="text-center">
            <p className="text-amber-700 text-lg mb-2">请向以下地址转账</p>
            <p className="text-3xl font-bold text-amber-800 mb-1">{finalAmount} USDT</p>
            <p className="text-sm text-amber-600">充值比例：1 USDT = 1 金币</p>
          </div>

          <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-6 space-y-4">
            <div>
              <p className="text-sm text-amber-700 mb-2">TRC20-USDT 收款地址：</p>
              <div className="flex items-center gap-2">
                <p className="text-sm font-mono bg-white p-3 rounded border border-amber-200 flex-1 break-all">
                  {rechargeSettings?.settings?.trc20Address || '请联系管理员配置收款地址'}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyAddress}
                  disabled={!rechargeSettings?.settings?.trc20Address}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="text-xs text-amber-600 space-y-1">
              <p>⚠️ 请确认转账金额为 <strong>{finalAmount} USDT</strong></p>
              <p>⚠️ 请确认转账网络为 <strong>TRC20</strong></p>
              <p>⚠️ 转账成功后，余额将在1-3分钟内到账</p>
            </div>
          </div>

          <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 text-center">
            <p className="text-blue-800 font-medium mb-2">
              转账完成后，请务必回到此页面点击确认
            </p>
            <p className="text-sm text-blue-600">
              系统将自动查询区块链确认您的转账，订单将在后台处理
            </p>
            <p className="text-xs text-blue-500 mt-2">
              高峰期查询可能需要等待几秒钟
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowRechargeInfo(false);
                setRechargeAmount("");
                setFinalAmount("");
              }}
              className="flex-1"
              disabled={checkTransactionMutation.isPending}
            >
              返回重新输入
            </Button>
            <Button
              onClick={() => checkTransactionMutation.mutate()}
              disabled={checkTransactionMutation.isPending}
              className="flex-1"
              style={{
                background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 50%, #1D4ED8 100%)',
                boxShadow: '0 2px 8px rgba(59,130,246,0.4)'
              }}
            >
              {checkTransactionMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  正在创建订单...
                </>
              ) : (
                "确认转账"
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}