import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

import { AgentManagement } from '@/components/AgentManagement';

// 管理后台页面
export default function AdminPanel() {
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [searchUsername, setSearchUsername] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showRechargeDetails, setShowRechargeDetails] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [refreshingGameBalance, setRefreshingGameBalance] = useState<number | null>(null);
  const [financeSearchUsername, setFinanceSearchUsername] = useState("");
  const [financeTimePeriod, setFinanceTimePeriod] = useState("today");
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderTimePeriod, setOrderTimePeriod] = useState("all");
  const [withdrawSearchQuery, setWithdrawSearchQuery] = useState("");
  const [withdrawTimePeriod, setWithdrawTimePeriod] = useState("all");
  const [selectedWithdrawOrder, setSelectedWithdrawOrder] = useState<any>(null);
  const [showWithdrawDetail, setShowWithdrawDetail] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, navigate] = useLocation();
  
  // 提现确认处理函数
  const handleConfirmWithdraw = async (orderId: number) => {
    if (!confirm('确认处理此提现申请？')) return;
    
    try {
      const response = await fetch(`/api/admin/withdraw-orders/${orderId}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        },
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('确认提现失败');
      
      toast({
        title: '操作成功',
        description: '提现已确认处理'
      });
      
      // 刷新提现订单列表
      queryClient.invalidateQueries({ queryKey: ['/api/admin/withdraw-orders'] });
    } catch (error) {
      toast({
        title: '操作失败',
        description: '确认提现失败',
        variant: 'destructive'
      });
    }
  };
  
  // WithdrawOrdersTable component
  const WithdrawOrdersTable = ({ search, period }: { search: string; period: string }) => {
    const { data: ordersData, isLoading } = useQuery({
      queryKey: ['/api/admin/withdraw-orders', search, period],
      queryFn: async () => {
        const params = new URLSearchParams({
          ...(search && { search }),
          period
        });
        const response = await fetch(`/api/admin/withdraw-orders?${params}`, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('adminToken')}`
          }
        });
        if (!response.ok) throw new Error('Failed to fetch orders');
        return response.json();
      }
    });
    
    const handleViewDetails = (order: any) => {
      setSelectedWithdrawOrder(order);
      setShowWithdrawDetail(true);
    };

    if (isLoading) {
      return <div className="text-center py-4">加载中...</div>;
    }

    const orders = ordersData?.orders || [];

    return (
      <div className="rounded-md border">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left p-2">订单ID</th>
              <th className="text-left p-2">用户名</th>
              <th className="text-left p-2">游戏ID</th>
              <th className="text-left p-2">提现金额</th>
              <th className="text-left p-2">提现方式</th>
              <th className="text-left p-2">账户信息</th>
              <th className="text-left p-2">状态</th>
              <th className="text-left p-2">创建时间</th>
              <th className="text-left p-2">操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-4 text-gray-500">
                  暂无提现订单
                </td>
              </tr>
            ) : (
              orders.map((order: any) => (
                <tr key={order.id} className="border-b hover:bg-gray-50">
                  <td className="p-2">{order.id}</td>
                  <td className="p-2">{order.username}</td>
                  <td className="p-2 font-mono text-sm">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                      {order.gameUserCode || '-'}
                    </span>
                  </td>
                  <td className="p-2 font-semibold">¥{order.amount}</td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      order.withdrawalMethod === '银行卡' 
                        ? 'bg-blue-100 text-blue-800' 
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {order.withdrawalMethod || 'TRC20'}
                    </span>
                  </td>
                  <td className="p-2">
                    <span className="text-xs font-mono" title={order.bankAccount}>
                      {order.withdrawalMethod === '银行卡' 
                        ? order.bankAccount?.split(' ')[0]?.slice(0, 6) + '****' + order.bankAccount?.split(' ')[0]?.slice(-4)
                        : order.bankAccount?.slice(0, 10) + '...' + order.bankAccount?.slice(-8)
                      }
                    </span>
                  </td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      order.status === 'pending' 
                        ? 'bg-yellow-100 text-yellow-800' 
                        : order.status === 'success'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {order.status === 'pending' ? '待处理' : 
                       order.status === 'success' ? '已完成' : '已拒绝'}
                    </span>
                  </td>
                  <td className="p-2 text-sm">
                    {new Date(order.createdAt).toLocaleString('zh-CN')}
                  </td>
                  <td className="p-2">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewDetails(order)}
                      >
                        查看详情
                      </Button>
                      {order.status === 'pending' && (
                        <Button
                          size="sm"
                          onClick={() => handleConfirmWithdraw(order.id)}
                        >
                          确认提现
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  };
  
  // 客服设置状态
  const [onlineServiceUrl, setOnlineServiceUrl] = useState("");
  const [telegramUrl, setTelegramUrl] = useState("");
  const [serviceContent, setServiceContent] = useState("");
  
  // 充值设置状态
  const [rechargeContent, setRechargeContent] = useState("");
  const [trc20Address, setTrc20Address] = useState("");
  const [isRechargeEnabled, setIsRechargeEnabled] = useState(true);
  
  // 活动设置状态
  const [activityImage1Url, setActivityImage1Url] = useState("");
  const [activityImage2Url, setActivityImage2Url] = useState("");
  const [activityImage3Url, setActivityImage3Url] = useState("");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [activityButtonText, setActivityButtonText] = useState("");
  const [activityIsActive, setActivityIsActive] = useState(true);

  // 检查管理员登录状态
  useEffect(() => {
    checkAdminStatus();
  }, []);
  
  // 加载客服设置和充值设置
  useEffect(() => {
    if (isAdminLoggedIn) {
      loadCustomerServiceSettings();
      loadRechargeSettings();
      loadActivitySettings();
    }
  }, [isAdminLoggedIn]);

  const checkAdminStatus = async () => {
    try {
      const res = await apiRequest("GET", "/api/admin/check");
      if (res.ok) {
        setIsAdminLoggedIn(true);
      }
    } catch (error) {
      // 未登录
    }
  };

  // 管理员登录
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/admin/login", { username, password });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('adminToken', data.token);
        setIsAdminLoggedIn(true);
        toast({
          title: "登录成功",
          description: "欢迎进入管理面板"
        });
      } else {
        toast({
          title: "登录失败",
          description: data.message || "用户名或密码错误",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "登录失败",
        description: "网络错误，请稍后再试",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 管理员登出
  const handleLogout = async () => {
    await apiRequest("POST", "/api/admin/logout");
    localStorage.removeItem('adminToken');
    setIsAdminLoggedIn(false);
    navigate('/');
  };
  
  // 加载客服设置
  const loadCustomerServiceSettings = async () => {
    try {
      const res = await apiRequest("GET", "/api/settings/customer-service");
      const data = await res.json();
      if (data.success && data.settings) {
        setOnlineServiceUrl(data.settings.onlineServiceUrl || "");
        setTelegramUrl(data.settings.telegramUrl || "");
        setServiceContent(data.settings.serviceContent || "");
      }
    } catch (error) {
      console.error("加载客服设置失败:", error);
    }
  };
  
  // 保存客服设置
  const saveCustomerServiceSettings = async () => {
    try {
      const res = await apiRequest("POST", "/api/admin/settings/customer-service", {
        onlineServiceUrl,
        telegramUrl,
        serviceContent
      });
      const data = await res.json();
      if (data.success) {
        toast({
          title: "保存成功",
          description: "客服设置已更新"
        });
      } else {
        toast({
          title: "保存失败",
          description: data.message || "请稍后再试",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "保存失败",
        description: "网络错误，请稍后再试",
        variant: "destructive"
      });
    }
  };
  
  // 加载充值设置
  const loadRechargeSettings = async () => {
    try {
      const res = await apiRequest("GET", "/api/settings/recharge");
      const data = await res.json();
      if (data.success && data.settings) {
        setRechargeContent(data.settings.rechargeContent || "");
        setTrc20Address(data.settings.trc20Address || "");
        setIsRechargeEnabled(data.settings.isRechargeEnabled !== false);
      }
    } catch (error) {
      console.error("加载充值设置失败:", error);
    }
  };
  
  // 保存充值设置
  const saveRechargeSettings = async () => {
    try {
      const res = await apiRequest("POST", "/api/admin/settings/recharge", {
        rechargeContent,
        trc20Address,
        isRechargeEnabled
      });
      const data = await res.json();
      if (data.success) {
        toast({
          title: "保存成功",
          description: "充值设置已更新"
        });
      } else {
        toast({
          title: "保存失败",
          description: data.message || "请稍后再试",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "保存失败",
        description: "网络错误，请稍后再试",
        variant: "destructive"
      });
    }
  };
  
  // 加载活动设置
  const loadActivitySettings = async () => {
    try {
      const res = await apiRequest("GET", "/api/settings/activity");
      const data = await res.json();
      if (data.success && data.settings) {
        setActivityImage1Url(data.settings.image1Url || "");
        setActivityImage2Url(data.settings.image2Url || "");
        setActivityImage3Url(data.settings.image3Url || "");
        setActivityIsActive(data.settings.isActive !== false);
      }
    } catch (error) {
      console.error("加载活动设置失败:", error);
    }
  };
  
  // 保存活动设置
  const saveActivitySettings = async () => {
    try {
      const res = await apiRequest("POST", "/api/admin/settings/activity", {
        image1Url: activityImage1Url,
        image2Url: activityImage2Url,
        image3Url: activityImage3Url,
        title: null,
        description: null,
        buttonText: null,
        isActive: activityIsActive
      });
      const data = await res.json();
      if (data.success) {
        toast({
          title: "保存成功",
          description: "活动设置已更新"
        });
      } else {
        toast({
          title: "保存失败",
          description: data.message || "请稍后再试",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "保存失败",
        description: "网络错误，请稍后再试",
        variant: "destructive"
      });
    }
  };

  // 查询用户管理数据
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['/api/admin/users', searchUsername],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchUsername) {
        params.append('username', searchUsername);
      }
      const res = await apiRequest("GET", `/api/admin/users?${params.toString()}`);
      return await res.json();
    },
    enabled: isAdminLoggedIn,
  });

  // 查询财务统计数据
  const { data: financeStats, isLoading: financeLoading } = useQuery({
    queryKey: ['/api/admin/finance/stats', financeTimePeriod, financeSearchUsername],
    queryFn: async () => {
      const params = new URLSearchParams({ period: financeTimePeriod });
      if (financeSearchUsername) {
        params.append('username', financeSearchUsername);
      }
      const res = await apiRequest("GET", `/api/admin/finance/stats?${params.toString()}`);
      return await res.json();
    },
    enabled: isAdminLoggedIn,
  });

  // 刷新游戏余额功能
  const handleRefreshGameBalance = async (userId: number) => {
    setRefreshingGameBalance(userId);
    try {
      const res = await apiRequest("POST", `/api/admin/users/${userId}/refresh-game-balance`);
      if (res.ok) {
        // 刷新用户列表
        queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
        toast({
          title: "刷新成功",
          description: "游戏余额已更新"
        });
      }
    } catch (error) {
      toast({
        title: "刷新失败",
        description: "无法获取游戏余额",
        variant: "destructive"
      });
    } finally {
      setRefreshingGameBalance(null);
    }
  };

  // 充值功能
  const rechargeMutation = useMutation({
    mutationFn: async ({ userId, amount }: { userId: number; amount: string }) => {
      const res = await apiRequest("POST", `/api/admin/users/${userId}/recharge`, { amount });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      setRechargeAmount("");
      setSelectedUser(null);
      toast({
        title: "充值成功",
        description: `已成功充值 ¥${rechargeAmount}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "充值失败",
        description: error.message || "请稍后再试",
        variant: "destructive",
      });
    },
  });

  // 处理充值
  const handleRecharge = () => {
    if (!selectedUser || !rechargeAmount || parseFloat(rechargeAmount) <= 0) {
      toast({
        title: "请输入有效金额",
        variant: "destructive",
      });
      return;
    }
    rechargeMutation.mutate({ userId: selectedUser.id, amount: rechargeAmount });
  };

  // 如果未登录，显示登录表单
  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-yellow-100">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">管理员登录</CardTitle>
            <CardDescription className="text-center">
              请输入管理员账号密码
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">用户名</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    登录中...
                  </>
                ) : (
                  "登录"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 管理员主界面
  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-yellow-100">
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-amber-900">管理后台</h1>
          <Button variant="outline" onClick={handleLogout}>
            退出登录
          </Button>
        </div>

        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="users">用户管理</TabsTrigger>
            <TabsTrigger value="recharge-orders">充值记录</TabsTrigger>
            <TabsTrigger value="withdraw-orders">提现管理</TabsTrigger>
            <TabsTrigger value="finance">财务管理</TabsTrigger>
            <TabsTrigger value="agents">代理管理</TabsTrigger>
            <TabsTrigger value="settings">系统设置</TabsTrigger>
          </TabsList>



          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>用户管理</CardTitle>
                <CardDescription>管理系统用户和账户</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <Label>搜索用户</Label>
                      <Input
                        placeholder="输入用户名搜索..."
                        value={searchUsername}
                        onChange={(e) => setSearchUsername(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  {usersData && usersData.length > 0 ? (
                    <div className="rounded-md border">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-gray-50">
                            <th className="text-left p-2">用户ID</th>
                            <th className="text-left p-2">用户名</th>
                            <th className="text-left p-2">游戏ID</th>
                            <th className="text-right p-2">平台余额</th>
                            <th className="text-right p-2">游戏余额</th>
                            <th className="text-right p-2">总充值</th>
                            <th className="text-left p-2">注册时间</th>
                            <th className="text-left p-2">所属代理</th>
                            <th className="text-center p-2">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {usersData.map((user: any) => (
                            <tr key={user.id} className="border-b hover:bg-amber-50">
                              <td className="p-2">{user.id}</td>
                              <td className="p-2">{user.username}</td>
                              <td className="p-2 font-mono text-sm">
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                                  {user.gameUserId || '-'}
                                </span>
                              </td>
                              <td className="text-right p-2">¥{user.balance}</td>
                              <td className="text-right p-2">¥{user.gameBalance || '0.00'}</td>
                              <td className="text-right p-2">¥{user.totalRecharge || '0.00'}</td>
                              <td className="p-2">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}</td>
                              <td className="p-2">
                                {(() => {
                                  // 检查用户是否本身就是代理
                                  if (user.agent) {
                                    return user.agent.username;
                                  } else if (user.agentId === null) {
                                    return '-';
                                  } else {
                                    return '直属会员';
                                  }
                                })()}
                              </td>
                              <td className="text-center p-2">
                                <div className="flex gap-2 justify-center">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedUser(user);
                                      setShowRechargeDetails(true);
                                    }}
                                  >
                                    充值
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleRefreshGameBalance(user.id)}
                                    disabled={refreshingGameBalance === user.id}
                                  >
                                    {refreshingGameBalance === user.id ? "刷新中..." : "刷新游戏余额"}
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      {usersLoading ? "加载中..." : "暂无用户数据"}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="recharge-orders">
            <Card>
              <CardHeader>
                <CardTitle>充值记录</CardTitle>
                <CardDescription>查看所有历史充值记录</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <Label>搜索用户</Label>
                      <Input
                        placeholder="输入用户名搜索..."
                        value={orderSearchQuery}
                        onChange={(e) => setOrderSearchQuery(e.target.value)}
                      />
                    </div>
                    <div className="flex-1">
                      <Label>时间范围</Label>
                      <select
                        value={orderTimePeriod}
                        onChange={(e) => setOrderTimePeriod(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-md"
                      >
                        <option value="all">全部</option>
                        <option value="today">今日</option>
                        <option value="week">本周</option>
                        <option value="month">本月</option>
                      </select>
                    </div>
                  </div>

                  {/* 充值记录表格 */}
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left">用户名</th>
                          <th className="px-4 py-2 text-right">充值金额</th>
                          <th className="px-4 py-2 text-center">支付方式</th>
                          <th className="px-4 py-2 text-center">充值时间</th>
                          <th className="px-4 py-2 text-center">操作员</th>
                        </tr>
                      </thead>
                      <tbody>
                        {financeStats?.recharge?.records?.filter((record: any) => {
                          const matchesSearch = !orderSearchQuery || 
                            record.username.toLowerCase().includes(orderSearchQuery.toLowerCase());
                          
                          if (!matchesSearch) return false;
                          
                          const recordDate = new Date(record.createdAt);
                          const now = new Date();
                          
                          switch(orderTimePeriod) {
                            case 'today':
                              return recordDate.toDateString() === now.toDateString();
                            case 'week':
                              const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                              return recordDate >= weekAgo;
                            case 'month':
                              const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                              return recordDate >= monthAgo;
                            default:
                              return true;
                          }
                        })?.map((record: any) => (
                          <tr key={record.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-2 font-medium">{record.username}</td>
                            <td className="px-4 py-2 text-right text-green-600 font-medium">
                              ¥{record.amount}
                            </td>
                            <td className="px-4 py-2 text-center">
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                                {record.paymentMethod || '管理员手动'}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-center text-sm text-gray-600">
                              {new Date(record.createdAt).toLocaleDateString('zh-CN')} {new Date(record.createdAt).toLocaleTimeString('zh-CN')}
                            </td>
                            <td className="px-4 py-2 text-center text-sm text-gray-600">
                              管理员
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    
                    {(!financeStats?.recharge?.records || financeStats.recharge.records.length === 0) && (
                      <div className="text-center py-8 text-gray-500">
                        暂无充值记录
                      </div>
                    )}
                    
                    {financeStats?.recharge?.records?.length > 0 && 
                     financeStats.recharge.records.filter((record: any) => {
                       const matchesSearch = !orderSearchQuery || 
                         record.username.toLowerCase().includes(orderSearchQuery.toLowerCase());
                       
                       if (!matchesSearch) return false;
                       
                       const recordDate = new Date(record.createdAt);
                       const now = new Date();
                       
                       switch(orderTimePeriod) {
                         case 'today':
                           return recordDate.toDateString() === now.toDateString();
                         case 'week':
                           const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                           return recordDate >= weekAgo;
                         case 'month':
                           const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                           return recordDate >= monthAgo;
                         default:
                           return true;
                       }
                     }).length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        没有找到符合条件的记录
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="withdraw-orders">
            <Card>
              <CardHeader>
                <CardTitle>提现订单管理</CardTitle>
                <CardDescription>查看和处理所有提现申请</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <Label>搜索订单</Label>
                      <Input
                        placeholder="用户名/地址/金额..."
                        value={withdrawSearchQuery}
                        onChange={(e) => setWithdrawSearchQuery(e.target.value)}
                      />
                    </div>
                    <div className="flex-1">
                      <Label>时间范围</Label>
                      <select
                        value={withdrawTimePeriod}
                        onChange={(e) => setWithdrawTimePeriod(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-md"
                      >
                        <option value="all">全部</option>
                        <option value="today">今日</option>
                        <option value="week">本周</option>
                        <option value="month">本月</option>
                      </select>
                    </div>
                  </div>

                  {/* 提现订单表格 */}
                  <WithdrawOrdersTable 
                    search={withdrawSearchQuery} 
                    period={withdrawTimePeriod} 
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="finance">
            <Card>
              <CardHeader>
                <CardTitle>财务管理</CardTitle>
                <CardDescription>管理平台财务数据</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* 搜索和过滤 */}
                  <div className="flex gap-4 mb-4">
                    <div className="flex-1">
                      <Label>搜索用户</Label>
                      <Input
                        placeholder="输入用户名搜索"
                        value={financeSearchUsername}
                        onChange={(e) => setFinanceSearchUsername(e.target.value)}
                      />
                    </div>
                    <div className="flex-1">
                      <Label>时间范围</Label>
                      <select
                        value={financeTimePeriod}
                        onChange={(e) => setFinanceTimePeriod(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-md"
                      >
                        <option value="today">今日</option>
                        <option value="week">本周</option>
                        <option value="month">本月</option>
                      </select>
                    </div>
                  </div>

                  {/* 财务统计卡片 */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">总充值</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                          ¥{financeStats?.recharge?.total || '0.00'}
                        </div>
                        <p className="text-sm text-gray-600">
                          共 {financeStats?.recharge?.records?.length || 0} 笔
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">总提现</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                          ¥{financeStats?.withdrawal?.total || '0.00'}
                        </div>
                        <p className="text-sm text-gray-600">
                          共 {financeStats?.withdrawal?.records?.length || 0} 笔
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">净收入</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className={`text-2xl font-bold ${
                          parseFloat(financeStats?.netAmount || '0') >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          ¥{financeStats?.netAmount || '0.00'}
                        </div>
                        <p className="text-sm text-gray-600">
                          充值 - 提现
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* 充值记录 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">充值记录</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-2">用户名</th>
                            <th className="text-right p-2">金额</th>
                            <th className="text-center p-2">支付方式</th>
                            <th className="text-center p-2">时间</th>
                          </tr>
                        </thead>
                        <tbody>
                          {financeStats?.recharge?.records?.map((record: any) => (
                            <tr key={record.id} className="border-b hover:bg-amber-50">
                              <td className="p-2">{record.username}</td>
                              <td className="text-right p-2 text-green-600">+¥{record.amount}</td>
                              <td className="text-center p-2">{record.paymentMethod || '管理员'}</td>
                              <td className="text-center p-2">
                                {new Date(record.createdAt).toLocaleDateString('zh-CN')} {new Date(record.createdAt).toLocaleTimeString('zh-CN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {(!financeStats?.recharge?.records || financeStats.recharge.records.length === 0) && (
                        <div className="text-center py-4 text-gray-500">
                          暂无充值记录
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 提现记录 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">提现记录</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-2">用户名</th>
                            <th className="text-right p-2">金额</th>
                            <th className="text-center p-2">提现方式</th>
                            <th className="text-center p-2">账户信息</th>
                            <th className="text-center p-2">时间</th>
                          </tr>
                        </thead>
                        <tbody>
                          {financeStats?.withdrawal?.records?.map((record: any) => (
                            <tr key={record.id} className="border-b hover:bg-amber-50">
                              <td className="p-2">{record.username}</td>
                              <td className="text-right p-2 text-red-600">-¥{record.amount}</td>
                              <td className="text-center p-2">{record.withdrawalMethod || '管理员'}</td>
                              <td className="text-center p-2">
                                {record.bankAccount ? `${record.bankName || ''} ${record.bankAccount}` : '-'}
                              </td>
                              <td className="text-center p-2">
                                {new Date(record.createdAt).toLocaleDateString('zh-CN')} {new Date(record.createdAt).toLocaleTimeString('zh-CN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {(!financeStats?.withdrawal?.records || financeStats.withdrawal.records.length === 0) && (
                        <div className="text-center py-4 text-gray-500">
                          暂无提现记录
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="agents">
            <Card>
              <CardHeader>
                <CardTitle>代理管理</CardTitle>
                <CardDescription>管理代理账户和团队</CardDescription>
              </CardHeader>
              <CardContent>
                <AgentManagement />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>系统设置</CardTitle>
                <CardDescription>平台配置和参数设置</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* 客服设置 */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">客服设置</CardTitle>
                      <CardDescription>配置客服联系方式和内容</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <Label>在线客服链接</Label>
                          <Input 
                            placeholder="请输入在线客服链接URL" 
                            value={onlineServiceUrl}
                            onChange={(e) => setOnlineServiceUrl(e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>电报客服链接</Label>
                          <Input 
                            placeholder="请输入Telegram客服链接" 
                            value={telegramUrl}
                            onChange={(e) => setTelegramUrl(e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>客服内容</Label>
                          <textarea 
                            className="w-full p-2 border rounded-md min-h-[100px]" 
                            placeholder="请输入客服显示内容，支持多行文本"
                            value={serviceContent}
                            onChange={(e) => setServiceContent(e.target.value)}
                          />
                        </div>
                        <Button 
                          className="w-full" 
                          onClick={saveCustomerServiceSettings}
                        >
                          保存客服设置
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 充值方式设置 */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">充值方式设置</CardTitle>
                      <CardDescription>配置充值方式和TRC20 USDT地址</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label className="text-base">充值功能开关</Label>
                            <p className="text-sm text-gray-600">
                              {isRechargeEnabled ? "充值功能已开启" : "充值功能已关闭，用户将看到暂不可用提示"}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={isRechargeEnabled}
                                onChange={(e) => setIsRechargeEnabled(e.target.checked)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </div>
                        </div>
                        <div>
                          <Label>充值内容</Label>
                          <textarea 
                            className="w-full p-2 border rounded-md min-h-[100px]" 
                            placeholder="请输入充值说明内容，将显示在充值页面，支持多行文本"
                            value={rechargeContent}
                            onChange={(e) => setRechargeContent(e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>TRC20 USDT地址</Label>
                          <Input 
                            placeholder="请输入TRC20 USDT收款地址" 
                            value={trc20Address}
                            onChange={(e) => setTrc20Address(e.target.value)}
                          />
                        </div>
                        <Button 
                          className="w-full" 
                          onClick={saveRechargeSettings}
                        >
                          保存充值设置
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 活动设置 */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">活动设置</CardTitle>
                      <CardDescription>配置活动中心显示内容（最多3张图片）</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <Label>活动图片1</Label>
                          {activityImage1Url && (
                            <div className="mb-2 relative">
                              <img 
                                src={activityImage1Url} 
                                alt="活动图片1预览" 
                                className="w-full h-32 object-cover rounded border"
                              />
                              <Button
                                size="sm"
                                variant="destructive"
                                className="absolute top-2 right-2"
                                onClick={() => setActivityImage1Url('')}
                              >
                                删除
                              </Button>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = async (event) => {
                                  try {
                                    const res = await apiRequest('POST', '/api/admin/upload/activity-image', {
                                      image: event.target?.result,
                                      position: 1
                                    });
                                    const data = await res.json();
                                    if (data.success) {
                                      setActivityImage1Url(data.imageUrl);
                                      toast({
                                        title: "上传成功",
                                        description: "活动图片1已上传"
                                      });
                                    }
                                  } catch (error) {
                                    toast({
                                      title: "上传失败",
                                      description: "图片上传失败，请重试",
                                      variant: "destructive"
                                    });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="w-full p-2 border border-gray-300 rounded-md"
                          />
                          <p className="text-xs text-gray-500 mt-1">建议尺寸：宽度750px以上，将自适应移动设备</p>
                        </div>
                        
                        <div>
                          <Label>活动图片2（可选）</Label>
                          {activityImage2Url && (
                            <div className="mb-2 relative">
                              <img 
                                src={activityImage2Url} 
                                alt="活动图片2预览" 
                                className="w-full h-32 object-cover rounded border"
                              />
                              <Button
                                size="sm"
                                variant="destructive"
                                className="absolute top-2 right-2"
                                onClick={() => setActivityImage2Url('')}
                              >
                                删除
                              </Button>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = async (event) => {
                                  try {
                                    const res = await apiRequest('POST', '/api/admin/upload/activity-image', {
                                      image: event.target?.result,
                                      position: 2
                                    });
                                    const data = await res.json();
                                    if (data.success) {
                                      setActivityImage2Url(data.imageUrl);
                                      toast({
                                        title: "上传成功",
                                        description: "活动图片2已上传"
                                      });
                                    }
                                  } catch (error) {
                                    toast({
                                      title: "上传失败",
                                      description: "图片上传失败，请重试",
                                      variant: "destructive"
                                    });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="w-full p-2 border border-gray-300 rounded-md"
                          />
                        </div>
                        
                        <div>
                          <Label>活动图片3（可选）</Label>
                          {activityImage3Url && (
                            <div className="mb-2 relative">
                              <img 
                                src={activityImage3Url} 
                                alt="活动图片3预览" 
                                className="w-full h-32 object-cover rounded border"
                              />
                              <Button
                                size="sm"
                                variant="destructive"
                                className="absolute top-2 right-2"
                                onClick={() => setActivityImage3Url('')}
                              >
                                删除
                              </Button>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = async (event) => {
                                  try {
                                    const res = await apiRequest('POST', '/api/admin/upload/activity-image', {
                                      image: event.target?.result,
                                      position: 3
                                    });
                                    const data = await res.json();
                                    if (data.success) {
                                      setActivityImage3Url(data.imageUrl);
                                      toast({
                                        title: "上传成功",
                                        description: "活动图片3已上传"
                                      });
                                    }
                                  } catch (error) {
                                    toast({
                                      title: "上传失败",
                                      description: "图片上传失败，请重试",
                                      variant: "destructive"
                                    });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="w-full p-2 border border-gray-300 rounded-md"
                          />
                        </div>
                        

                        
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="activity-active"
                            checked={activityIsActive}
                            onChange={(e) => setActivityIsActive(e.target.checked)}
                            className="h-4 w-4 text-blue-600 rounded border-gray-300"
                          />
                          <Label htmlFor="activity-active" className="cursor-pointer">
                            启用活动
                          </Label>
                        </div>
                        
                        <Button 
                          className="w-full" 
                          onClick={saveActivitySettings}
                        >
                          保存活动设置
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>

        {/* 充值对话框 */}
        <Dialog open={showRechargeDetails} onOpenChange={setShowRechargeDetails}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>用户充值</DialogTitle>
            </DialogHeader>
            {selectedUser && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">用户名</p>
                  <p className="font-semibold">{selectedUser.username}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">当前余额</p>
                  <p className="font-semibold">¥{selectedUser.balance}</p>
                </div>
                <div>
                  <Label>充值金额</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={rechargeAmount}
                    onChange={(e) => setRechargeAmount(e.target.value)}
                    placeholder="请输入充值金额"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleRecharge}
                  disabled={rechargeMutation.isPending}
                >
                  {rechargeMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      充值中...
                    </>
                  ) : (
                    "确认充值"
                  )}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
        
        {/* 提现详情对话框 */}
        <Dialog open={showWithdrawDetail} onOpenChange={setShowWithdrawDetail}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>提现订单详情</DialogTitle>
              <DialogDescription>
                查看提现订单的详细信息
              </DialogDescription>
            </DialogHeader>
            
            {selectedWithdrawOrder && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-600">订单ID</Label>
                    <p className="font-medium">{selectedWithdrawOrder.id}</p>
                  </div>
                  <div>
                    <Label className="text-gray-600">用户名</Label>
                    <p className="font-medium">{selectedWithdrawOrder.username}</p>
                  </div>
                  <div>
                    <Label className="text-gray-600">提现金额</Label>
                    <p className="font-medium text-lg">¥{selectedWithdrawOrder.amount}</p>
                  </div>
                  <div>
                    <Label className="text-gray-600">状态</Label>
                    <p className="font-medium">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        selectedWithdrawOrder.status === 'pending' 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : selectedWithdrawOrder.status === 'success'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedWithdrawOrder.status === 'pending' ? '待处理' : 
                         selectedWithdrawOrder.status === 'success' ? '已完成' : '已拒绝'}
                      </span>
                    </p>
                  </div>
                </div>
                
                <div>
                  <Label className="text-gray-600">提现方式</Label>
                  <p className="font-medium">{selectedWithdrawOrder.withdrawalMethod || 'TRC20'}</p>
                </div>
                
                {selectedWithdrawOrder.withdrawalMethod === 'TRC20' || !selectedWithdrawOrder.withdrawalMethod ? (
                  <div>
                    <Label className="text-gray-600">TRC20钱包地址</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input 
                        value={selectedWithdrawOrder.bankAccount} 
                        readOnly 
                        className="font-mono text-sm"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedWithdrawOrder.bankAccount);
                          toast({
                            title: "复制成功",
                            description: "钱包地址已复制到剪贴板"
                          });
                        }}
                      >
                        复制
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <Label className="text-gray-600">银行卡信息</Label>
                      <p className="font-medium">{selectedWithdrawOrder.bankAccount}</p>
                    </div>
                    <div>
                      <Label className="text-gray-600">开户银行</Label>
                      <p className="font-medium">{selectedWithdrawOrder.bankName}</p>
                    </div>
                  </>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-600">创建时间</Label>
                    <p className="text-sm">{new Date(selectedWithdrawOrder.createdAt).toLocaleString('zh-CN')}</p>
                  </div>
                  {selectedWithdrawOrder.completedAt && (
                    <div>
                      <Label className="text-gray-600">完成时间</Label>
                      <p className="text-sm">{new Date(selectedWithdrawOrder.completedAt).toLocaleString('zh-CN')}</p>
                    </div>
                  )}
                </div>
                
                {selectedWithdrawOrder.status === 'pending' && (
                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setShowWithdrawDetail(false)}
                    >
                      关闭
                    </Button>
                    <Button
                      onClick={async () => {
                        await handleConfirmWithdraw(selectedWithdrawOrder.id);
                        setShowWithdrawDetail(false);
                      }}
                    >
                      确认提现
                    </Button>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}