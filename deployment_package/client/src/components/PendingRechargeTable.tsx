import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Loader2, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function PendingRechargeTable() {
  const { toast } = useToast();

  // 查询待确认充值订单
  const { data: pendingOrders, isLoading } = useQuery({
    queryKey: ['/api/admin/recharge/pending'],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/recharge/pending");
      return await res.json();
    },
  });

  // 确认充值订单
  const confirmMutation = useMutation({
    mutationFn: async (orderId: number) => {
      const res = await apiRequest("POST", "/api/admin/recharge/confirm", { orderId });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/recharge/pending'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({
        title: "确认成功",
        description: "充值订单已确认",
      });
    },
    onError: (error: any) => {
      toast({
        title: "确认失败",
        description: error.message || "请稍后再试",
        variant: "destructive",
      });
    },
  });

  const handleConfirm = (orderId: number) => {
    confirmMutation.mutate(orderId);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
      </div>
    );
  }

  if (!pendingOrders?.success || !pendingOrders?.orders?.length) {
    return (
      <div className="text-center py-8 text-gray-500">
        暂无待确认充值订单
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left p-3">订单ID</th>
              <th className="text-left p-3">用户名</th>
              <th className="text-right p-3">金额</th>
              <th className="text-left p-3">状态</th>
              <th className="text-left p-3">交易哈希</th>
              <th className="text-left p-3">创建时间</th>
              <th className="text-center p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {pendingOrders.orders.map((order: any) => (
              <tr key={order.id} className="border-b hover:bg-amber-50">
                <td className="p-3">{order.id}</td>
                <td className="p-3">{order.username}</td>
                <td className="text-right p-3">¥{order.amount}</td>
                <td className="p-3">
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                    待确认
                  </span>
                </td>
                <td className="p-3">
                  {order.transactionId ? (
                    <span className="font-mono text-xs">
                      {order.transactionId.substring(0, 10)}...
                    </span>
                  ) : (
                    <span className="text-gray-500">未设置</span>
                  )}
                </td>
                <td className="p-3">
                  {new Date(order.createdAt).toLocaleString('zh-CN')}
                </td>
                <td className="text-center p-3">
                  <Button
                    size="sm"
                    onClick={() => handleConfirm(order.id)}
                    disabled={confirmMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {confirmMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        确认中
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-1" />
                        确认
                      </>
                    )}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}