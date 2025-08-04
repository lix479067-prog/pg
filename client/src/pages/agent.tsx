import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Users, TrendingUp, Calendar, Copy, Link, KeyIcon, Search } from "lucide-react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { DateRangeFilter } from "@/components/DateRangeFilter";

interface AgentInfo {
  id: number;
  username: string;
  inviteCode: string;
}

interface TeamMember {
  id: number;
  username: string;
  balance: string;
  createdAt: string;
  totalRecharge: string;
  totalWithdrawal: string;
  gameBalance?: string;
  totalBalance?: string;
}

interface TeamStats {
  totalMembers: number;
  totalRecharge: string;
  totalWithdrawal: string;
  memberStats: {
    user: TeamMember;
    recharge: string;
    withdrawal: string;
  }[];
}

export default function AgentDashboard() {
  const [agent, setAgent] = useState<AgentInfo | null>(null);
  const [teamStats, setTeamStats] = useState<TeamStats | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [dateRange, setDateRange] = useState<{ startDate?: Date; endDate?: Date }>({});
  const [loading, setLoading] = useState(true);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [memberSearch, setMemberSearch] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // 获取代理信息
  const fetchAgentInfo = async () => {
    try {
      const response = await fetch("/api/agent/me", {
        credentials: "include",
      });

      if (!response.ok) {
        setLocation("/agent-login");
        return;
      }

      const data = await response.json();
      setAgent(data);
    } catch (error) {
      console.error("获取代理信息失败:", error);
      setLocation("/agent-login");
    }
  };

  // 获取团队统计
  const fetchTeamStats = async () => {
    try {
      const params = new URLSearchParams();
      if (dateRange.startDate) {
        params.append('startDate', dateRange.startDate.toISOString());
      }
      if (dateRange.endDate) {
        params.append('endDate', dateRange.endDate.toISOString());
      }
      
      const url = params.toString() ? `/api/agent/team-stats?${params}` : '/api/agent/team-stats';
      const response = await fetch(url, {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setTeamStats(data);
      }
    } catch (error) {
      console.error("获取团队统计失败:", error);
    }
  };

  // 获取团队成员
  const fetchTeamMembers = async () => {
    try {
      const response = await fetch("/api/agent/team-members", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setTeamMembers(data);
      }
    } catch (error) {
      console.error("获取团队成员失败:", error);
    }
  };

  useEffect(() => {
    fetchAgentInfo();
    fetchTeamMembers();
  }, []);

  useEffect(() => {
    if (agent) {
      fetchTeamStats();
    }
  }, [agent, dateRange]);

  useEffect(() => {
    if (agent) {
      setLoading(false);
    }
  }, [agent]);

  // 登出
  const handleLogout = async () => {
    try {
      await fetch("/api/agent/logout", {
        method: "POST",
        credentials: "include",
      });
      setLocation("/agent-login");
    } catch (error) {
      console.error("登出失败:", error);
    }
  };
  
  // 修改密码
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!passwordForm.newPassword || !passwordForm.oldPassword) {
      toast({
        title: "错误",
        description: "请填写所有密码字段",
        variant: "destructive"
      });
      return;
    }
    
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        title: "错误",
        description: "新密码与确认密码不一致",
        variant: "destructive"
      });
      return;
    }
    
    if (passwordForm.newPassword.length < 6) {
      toast({
        title: "错误",
        description: "新密码至少需要6个字符",
        variant: "destructive"
      });
      return;
    }
    
    try {
      const response = await fetch("/api/agent/change-password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast({
          title: "成功",
          description: "密码已修改成功"
        });
        setShowPasswordDialog(false);
        setPasswordForm({
          oldPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        toast({
          title: "错误",
          description: data.message || "修改密码失败",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "错误",
        description: "网络错误，请稍后重试",
        variant: "destructive"
      });
    }
  };

  // 复制邀请链接
  const copyInviteLink = () => {
    if (!agent) return;
    
    const baseUrl = window.location.origin;
    const inviteLink = `${baseUrl}/?code=${agent.inviteCode}`;
    
    navigator.clipboard.writeText(inviteLink).then(() => {
      toast({
        title: "复制成功",
        description: "邀请链接已复制到剪贴板",
      });
    }).catch(() => {
      toast({
        title: "复制失败",
        description: "请手动复制邀请链接",
        variant: "destructive",
      });
    });
  };

  // 复制邀请码
  const copyInviteCode = () => {
    if (!agent) return;
    
    navigator.clipboard.writeText(agent.inviteCode).then(() => {
      toast({
        title: "复制成功",
        description: "邀请码已复制到剪贴板",
      });
    }).catch(() => {
      toast({
        title: "复制失败",
        description: "请手动复制邀请码",
        variant: "destructive",
      });
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 顶部导航 */}
      <div className="bg-black/40 backdrop-blur-xl border-b border-amber-500/20">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
            代理后台
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-300">欢迎，{agent?.username}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPasswordDialog(true)}
              className="border-amber-500/30 hover:border-amber-500 text-amber-500"
            >
              <KeyIcon className="h-4 w-4 mr-2" />
              修改密码
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="border-amber-500/30 hover:border-amber-500 text-amber-500"
            >
              <LogOut className="h-4 w-4 mr-2" />
              退出
            </Button>
          </div>
        </div>
      </div>

      {/* 主体内容 */}
      <div className="container mx-auto px-4 py-8">
        {/* 邀请信息卡片 */}
        <Card className="mb-8 bg-black/40 backdrop-blur-xl border-amber-500/20">
          <CardHeader>
            <CardTitle className="text-amber-400">邀请信息</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label className="text-gray-400">邀请码</Label>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 bg-black/30 border border-amber-500/30 rounded px-4 py-2 text-white font-mono text-lg">
                    {agent?.inviteCode}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copyInviteCode}
                    className="border-amber-500/30 hover:border-amber-500 text-amber-500"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label className="text-gray-400">邀请链接</Label>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 bg-black/30 border border-amber-500/30 rounded px-4 py-2 text-gray-300 text-sm truncate">
                    {window.location.origin}/register?code={agent?.inviteCode}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copyInviteLink}
                    className="border-amber-500/30 hover:border-amber-500 text-amber-500"
                  >
                    <Link className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 统计和成员列表 */}
        <Tabs defaultValue="stats" className="space-y-4">
          <TabsList className="bg-black/40 backdrop-blur-xl border border-amber-500/20">
            <TabsTrigger value="stats" className="data-[state=active]:bg-amber-500/20">
              <TrendingUp className="h-4 w-4 mr-2" />
              团队统计
            </TabsTrigger>
            <TabsTrigger value="members" className="data-[state=active]:bg-amber-500/20">
              <Users className="h-4 w-4 mr-2" />
              团队成员
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stats">
            <Card className="bg-black/40 backdrop-blur-xl border-amber-500/20">
              <CardHeader>
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                  <CardTitle className="text-amber-400">团队统计</CardTitle>
                  <DateRangeFilter 
                    onDateRangeChange={(startDate, endDate) => {
                      setDateRange({
                        startDate: startDate || undefined,
                        endDate: endDate || undefined
                      });
                    }}
                    className="w-full md:w-auto"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {teamStats && (
                  <div className="space-y-6">
                    {/* 总览 */}
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="bg-black/30 border border-amber-500/20 rounded-lg p-4">
                        <div className="text-gray-400 text-sm mb-1">团队人数</div>
                        <div className="text-2xl font-bold text-white">{teamStats.totalMembers}</div>
                      </div>
                      <div className="bg-black/30 border border-amber-500/20 rounded-lg p-4">
                        <div className="text-gray-400 text-sm mb-1">总充值</div>
                        <div className="text-2xl font-bold text-green-400">¥{teamStats.totalRecharge}</div>
                      </div>
                      <div className="bg-black/30 border border-amber-500/20 rounded-lg p-4">
                        <div className="text-gray-400 text-sm mb-1">总提现</div>
                        <div className="text-2xl font-bold text-red-400">¥{teamStats.totalWithdrawal}</div>
                      </div>
                    </div>

                    {/* 成员统计 */}
                    {teamStats.memberStats.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-amber-400 mb-4">成员详情</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-amber-500/20">
                                <th className="text-left py-3 px-4 text-gray-400">用户名</th>
                                <th className="text-right py-3 px-4 text-gray-400">余额</th>
                                <th className="text-right py-3 px-4 text-gray-400">充值</th>
                                <th className="text-right py-3 px-4 text-gray-400">提现</th>
                              </tr>
                            </thead>
                            <tbody>
                              {teamStats.memberStats.map((stat) => (
                                <tr key={stat.user.id} className="border-b border-amber-500/10">
                                  <td className="py-3 px-4 text-white">{stat.user.username}</td>
                                  <td className="py-3 px-4 text-right text-amber-400">¥{stat.user.balance}</td>
                                  <td className="py-3 px-4 text-right text-green-400">¥{stat.recharge}</td>
                                  <td className="py-3 px-4 text-right text-red-400">¥{stat.withdrawal}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="members">
            <Card className="bg-black/40 backdrop-blur-xl border-amber-500/20">
              <CardHeader>
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                  <CardTitle className="text-amber-400">团队成员</CardTitle>
                  <div className="relative w-full md:w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="搜索用户名..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="pl-10 bg-black/30 border-amber-500/30 text-white placeholder:text-gray-500 focus:border-amber-500"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-amber-500/20">
                        <th className="text-left py-3 px-4 text-gray-400">用户名</th>
                        <th className="text-right py-3 px-4 text-gray-400">平台余额</th>
                        <th className="text-right py-3 px-4 text-gray-400">游戏余额</th>
                        <th className="text-right py-3 px-4 text-gray-400">总余额</th>
                        <th className="text-right py-3 px-4 text-gray-400">总充值</th>
                        <th className="text-right py-3 px-4 text-gray-400">总提现</th>
                        <th className="text-right py-3 px-4 text-gray-400">注册时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teamMembers
                        .filter((member) => 
                          member.username.toLowerCase().includes(memberSearch.toLowerCase())
                        )
                        .map((member) => (
                        <tr key={member.id} className="border-b border-amber-500/10">
                          <td className="py-3 px-4 text-white">{member.username}</td>
                          <td className="py-3 px-4 text-right text-amber-400">¥{member.balance}</td>
                          <td className="py-3 px-4 text-right text-blue-400">¥{member.gameBalance || "0.00"}</td>
                          <td className="py-3 px-4 text-right text-purple-400 font-bold">¥{member.totalBalance || member.balance}</td>
                          <td className="py-3 px-4 text-right text-green-400">¥{member.totalRecharge}</td>
                          <td className="py-3 px-4 text-right text-red-400">¥{member.totalWithdrawal}</td>
                          <td className="py-3 px-4 text-right text-gray-400">
                            {format(new Date(member.createdAt), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                          </td>
                        </tr>
                      ))}
                      {teamMembers.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-400">
                            暂无团队成员
                          </td>
                        </tr>
                      )}
                      {teamMembers.length > 0 && teamMembers.filter((member) => 
                        member.username.toLowerCase().includes(memberSearch.toLowerCase())
                      ).length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-400">
                            没有找到匹配的成员
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* 修改密码对话框 */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="bg-black/90 border-amber-500/30">
          <DialogHeader>
            <DialogTitle className="text-amber-400">修改密码</DialogTitle>
            <DialogDescription className="text-gray-400">
              请输入您的旧密码和新密码
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <Label htmlFor="old-password" className="text-gray-300">旧密码</Label>
              <Input
                id="old-password"
                type="password"
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm(prev => ({ ...prev, oldPassword: e.target.value }))}
                className="bg-black/30 border-amber-500/30 text-white"
                required
              />
            </div>
            <div>
              <Label htmlFor="new-password" className="text-gray-300">新密码</Label>
              <Input
                id="new-password"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                className="bg-black/30 border-amber-500/30 text-white"
                placeholder="至少6个字符"
                required
              />
            </div>
            <div>
              <Label htmlFor="confirm-password" className="text-gray-300">确认新密码</Label>
              <Input
                id="confirm-password"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                className="bg-black/30 border-amber-500/30 text-white"
                required
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPasswordDialog(false)}
                className="border-amber-500/30 text-amber-500"
              >
                取消
              </Button>
              <Button
                type="submit"
                className="bg-amber-600 text-white hover:bg-amber-700"
              >
                确认修改
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}