import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

// 团队报表页面
export default function AdminPanel() {
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchUsername, setSearchUsername] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showRechargeDetails, setShowRechargeDetails] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [refreshingGameBalance, setRefreshingGameBalance] = useState<number | null>(null);
  const [financeSearchUsername, setFinanceSearchUsername] = useState("");
  const [financeTimePeriod, setFinanceTimePeriod] = useState("today");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, navigate] = useLocation();

  // 检查管理员登录状态
  useEffect(() => {
    checkAdminStatus();
  }, []);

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

  // 查询团队报表数据
  const { data: reportData, isLoading: reportLoading } = useQuery({
    queryKey: ['/api/admin/report', selectedDate, searchUsername],
    queryFn: async () => {
      const params = new URLSearchParams({ date: selectedDate });
      if (searchUsername) {
        params.append('username', searchUsername);
      }
      const res = await apiRequest("GET", `/api/admin/report?${params.toString()}`);
      return await res.json();
    },
    enabled: isAdminLoggedIn && !!selectedDate,
  });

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
      queryClient.invalidateQueries({ queryKey: ['/api/admin/report'] });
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

        <Tabs defaultValue="report" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="report">团队报表</TabsTrigger>
            <TabsTrigger value="users">用户管理</TabsTrigger>
            <TabsTrigger value="finance">财务管理</TabsTrigger>
            <TabsTrigger value="agents">代理管理</TabsTrigger>
            <TabsTrigger value="settings">系统设置</TabsTrigger>
          </TabsList>

          <TabsContent value="report">
            <Card>
              <CardHeader>
                <CardTitle>团队报表</CardTitle>
                <CardDescription>查看用户充值和余额信息</CardDescription>
              </CardHeader>
              <CardContent>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Label>选择日期</Label>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </div>
                <div className="flex-1">
                  <Label>搜索用户名</Label>
                  <Input
                    placeholder="输入用户名搜索"
                    value={searchUsername}
                    onChange={(e) => setSearchUsername(e.target.value)}
                  />
                </div>
              </div>

              {reportLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
                </div>
              ) : reportData?.users?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">用户名</th>
                        <th className="text-right p-2">当前余额</th>
                        <th className="text-right p-2">总充值</th>
                        <th className="text-right p-2">今日充值</th>
                        <th className="text-center p-2">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.users.map((user: any) => (
                        <tr key={user.user.id} className="border-b hover:bg-amber-50">
                          <td className="p-2">{user.user.username}</td>
                          <td className="text-right p-2">¥{user.user.balance}</td>
                          <td className="text-right p-2">¥{user.totalRecharge || '0.00'}</td>
                          <td className="text-right p-2">¥{user.todayRecharge || '0.00'}</td>
                          <td className="text-center p-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedUser(user.user);
                                setShowRechargeDetails(true);
                              }}
                            >
                              充值
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  暂无数据
                </div>
              )}
            </div>
              </CardContent>
            </Card>
          </TabsContent>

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
                              <td className="text-right p-2">¥{user.balance}</td>
                              <td className="text-right p-2">¥{user.gameBalance || '0.00'}</td>
                              <td className="text-right p-2">¥{user.totalRecharge || '0.00'}</td>
                              <td className="p-2">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}</td>
                              <td className="p-2">暂无</td>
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
                <CardDescription>管理代理账户和佣金</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  代理管理功能开发中...
                </div>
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
                      <CardDescription>配置在线客服联系方式</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <Label>客服微信号</Label>
                          <Input placeholder="请输入客服微信号" />
                        </div>
                        <div>
                          <Label>客服QQ号</Label>
                          <Input placeholder="请输入客服QQ号" />
                        </div>
                        <div>
                          <Label>客服电话</Label>
                          <Input placeholder="请输入客服电话" />
                        </div>
                        <div>
                          <Label>在线时间</Label>
                          <Input placeholder="例如：9:00-22:00" />
                        </div>
                        <Button className="w-full">保存客服设置</Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 充值方式设置 */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">充值方式设置</CardTitle>
                      <CardDescription>配置用户充值支付方式</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 border rounded">
                            <div className="flex items-center gap-3">
                              <input type="checkbox" defaultChecked className="w-4 h-4" />
                              <span>微信支付</span>
                            </div>
                            <Button size="sm" variant="outline">配置</Button>
                          </div>
                          <div className="flex items-center justify-between p-3 border rounded">
                            <div className="flex items-center gap-3">
                              <input type="checkbox" defaultChecked className="w-4 h-4" />
                              <span>支付宝</span>
                            </div>
                            <Button size="sm" variant="outline">配置</Button>
                          </div>
                          <div className="flex items-center justify-between p-3 border rounded">
                            <div className="flex items-center gap-3">
                              <input type="checkbox" className="w-4 h-4" />
                              <span>银行卡转账</span>
                            </div>
                            <Button size="sm" variant="outline">配置</Button>
                          </div>
                          <div className="flex items-center justify-between p-3 border rounded">
                            <div className="flex items-center gap-3">
                              <input type="checkbox" className="w-4 h-4" />
                              <span>USDT充值</span>
                            </div>
                            <Button size="sm" variant="outline">配置</Button>
                          </div>
                        </div>
                        <Button className="w-full">保存充值方式设置</Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 活动设置 */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">活动设置</CardTitle>
                      <CardDescription>配置平台促销活动</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="space-y-3">
                          <div className="p-3 border rounded space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">新用户注册奖励</span>
                              <input type="checkbox" className="w-4 h-4" />
                            </div>
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">奖励金额：</Label>
                              <Input type="number" placeholder="0" className="w-20 h-8 text-sm" />
                              <span className="text-sm">元</span>
                            </div>
                          </div>
                          <div className="p-3 border rounded space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">首充优惠</span>
                              <input type="checkbox" defaultChecked className="w-4 h-4" />
                            </div>
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">赠送比例：</Label>
                              <Input type="number" placeholder="100" defaultValue="100" className="w-20 h-8 text-sm" />
                              <span className="text-sm">%</span>
                            </div>
                          </div>
                          <div className="p-3 border rounded space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">每日签到</span>
                              <input type="checkbox" defaultChecked className="w-4 h-4" />
                            </div>
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">签到奖励：</Label>
                              <Input type="number" placeholder="10" defaultValue="10" className="w-20 h-8 text-sm" />
                              <span className="text-sm">元</span>
                            </div>
                          </div>
                        </div>
                        <Button className="w-full">保存活动设置</Button>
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
      </div>
    </div>
  );
}