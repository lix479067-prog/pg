import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Copy, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function RechargePage() {
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [finalAmount, setFinalAmount] = useState("");
  const [showRechargeInfo, setShowRechargeInfo] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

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
        title: t.errors.unknownError,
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
          title: t.messages.operationSuccess,
          description: t.finance.processing,
        });
        // Reset form
        setShowRechargeInfo(false);
        setRechargeAmount("");
        setFinalAmount("");
        // No need to refresh balance immediately as it's pending
      } else {
        toast({
          title: t.errors.notFound,
          description: t.errors.tryAgain,
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: t.errors.unknownError,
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
        title: t.messages.copySuccess,
        description: t.messages.copySuccess,
      });
    }
  };

  const handleRecharge = () => {
    if (!rechargeAmount || !finalAmount) {
      toast({
        title: t.errors.invalidInput,
        variant: "destructive",
      });
      return;
    }
    setShowRechargeInfo(true);
  };

  return (
    <div 
      className="relative border-2 border-amber-400 rounded-lg p-8 shadow-lg shadow-amber-400/30 overflow-hidden"
      style={{
        backgroundImage: 'url(/attached_assets/recharge_bg_correct.png)',
        backgroundPosition: 'center',
        backgroundSize: 'contain',
        backgroundRepeat: 'no-repeat',
        backgroundColor: '#1a1a2e'
      }}
    >
      <div className="absolute inset-0 bg-white/85 backdrop-blur-sm" />
      <div className="relative z-10">
        <h3 
          className="text-2xl font-bold mb-4 text-center"
          style={{
            color: '#F59E0B',
            textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4)',
            fontWeight: '900',
            letterSpacing: '1.5px'
          }}
        >
          {t.nav.recharge}
        </h3>

        {!showRechargeInfo ? (
          <div className="space-y-6">
          <div className="text-amber-700 text-lg text-center font-medium whitespace-pre-line">
            {rechargeSettings?.settings?.rechargeContent || t.finance.rechargeNote}
          </div>

          {rechargeSettings?.settings?.isRechargeEnabled === false ? (
            <div className="max-w-md mx-auto">
              <div className="bg-red-50 border-2 border-red-300 rounded-lg p-6 text-center">
                <div className="text-4xl mb-4">⚠️</div>
                <p className="text-lg text-red-700 font-medium mb-2">{t.finance.rechargeChannelUnavailable}</p>
                <p className="text-sm text-red-600">{t.finance.contactService}</p>
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto space-y-4">
              <div>
                <Label className="text-lg">{t.finance.rechargeAmount} (USDT)</Label>
                <Input
                  type="number"
                  placeholder={t.finance.rechargeAmount}
                  value={rechargeAmount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="text-lg"
                />
              </div>

              {finalAmount && (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-4">
                  <p className="text-sm text-amber-700 mb-1">{t.finance.actualAmount}：</p>
                  <p className="text-2xl font-bold text-amber-800">{finalAmount} USDT</p>
                  <p className="text-xs text-amber-600 mt-2">* {t.finance.transferNote}</p>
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
                {t.finance.generateRechargeInfo}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="text-center">
            <p className="text-amber-700 text-lg mb-2">{t.finance.transferToAddress}</p>
            <p className="text-3xl font-bold text-amber-800 mb-1">{finalAmount} USDT</p>
            <p className="text-sm text-amber-600">{t.finance.exchangeRate}：1 USDT = 1 {t.common.currency}</p>
          </div>

          <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-6 space-y-4">
            <div>
              <p className="text-sm text-amber-700 mb-2">TRC20-USDT {t.finance.receivingAddress}：</p>
              <div className="flex items-center gap-2">
                <p className="text-sm font-mono bg-white p-3 rounded border border-amber-200 flex-1 break-all">
                  {rechargeSettings?.settings?.trc20Address || t.finance.contactAdmin}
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
              <p>⚠️ {t.finance.confirmAmount} <strong>{finalAmount} USDT</strong></p>
              <p>⚠️ {t.finance.confirmNetwork} <strong>TRC20</strong></p>
              <p>⚠️ {t.finance.transferTime}</p>
            </div>
          </div>

          <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 text-center">
            <p className="text-blue-800 font-medium mb-2">
              {t.finance.completeTransferNote}
            </p>
            <p className="text-sm text-blue-600">
              {t.finance.autoQueryNote}
            </p>
            <p className="text-xs text-blue-500 mt-2">
              {t.finance.waitNote}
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
              {t.common.back}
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
                  {t.finance.creatingOrder}...
                </>
              ) : (
                t.finance.confirmTransfer
              )}
            </Button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}