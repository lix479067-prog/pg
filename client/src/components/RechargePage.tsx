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
  const { toast } = useToast();

  // Load recharge settings
  const { data: rechargeSettings } = useQuery({
    queryKey: ['/api/settings/recharge'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/settings/recharge');
      if (!res.ok) throw new Error('Failed to load recharge settings');
      return res.json();
    }
  });

  // Generate random amount when user enters amount
  const handleAmountChange = (value: string) => {
    setRechargeAmount(value);
    if (value && !isNaN(Number(value)) && Number(value) > 0) {
      // Generate random amount between 0.011 and 0.021
      const randomOffset = Math.random() * 0.01 + 0.011;
      const final = (Number(value) + randomOffset).toFixed(3);
      setFinalAmount(final);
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

          <Button
            variant="outline"
            onClick={() => {
              setShowRechargeInfo(false);
              setRechargeAmount("");
              setFinalAmount("");
            }}
            className="w-full"
          >
            返回重新输入
          </Button>
        </div>
      )}
    </div>
  );
}