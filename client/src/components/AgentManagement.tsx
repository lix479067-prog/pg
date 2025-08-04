import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Copy, UserPlus, Users, DollarSign, TrendingUp, Search } from "lucide-react";
import { DateRangeFilter } from "@/components/DateRangeFilter";

interface Agent {
  id: number;
  username: string;
  inviteCode: string;
  status: string;
  createdAt: string;
}

interface TeamMember {
  id: number;
  username: string;
  balance: string;
  gameBalance: string;
  totalBalance: string;
  createdAt: string;
}

interface AgentStats {
  totalMembers: number;
  totalRecharge: string;
  totalWithdrawal: string;
  members?: TeamMember[];
}

export function AgentManagement() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newAgentForm, setNewAgentForm] = useState({
    username: "",
    password: "",
  });
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [showStatsDialog, setShowStatsDialog] = useState(false);
  const [agentStats, setAgentStats] = useState<AgentStats | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [statsDateRange, setStatsDateRange] = useState<{ start: Date | null; end: Date | null }>({ start: null, end: null });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 获取所有代理
  const { data: agents = [], isLoading } = useQuery({
    queryKey: ["/api/admin/agents"],
    queryFn: async () => {
      const response = await fetch("/api/admin/agents", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        },
        credentials: 'include'
      });
      if (!response.ok) throw new Error('获取代理列表失败');
      const data = await response.json();
      return data.agents || [];
    }
  });

  // 创建代理
  const createAgentMutation = useMutation({
    mutationFn: async (data: { username: string; password: string }) => {
      const response = await fetch("/api/admin/agents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('创建代理失败');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "创建成功",
        description: "代理账号已创建"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/agents"] });
      setShowCreateDialog(false);
      setNewAgentForm({ username: "", password: "" });
    },
    onError: (error) => {
      toast({
        title: "创建失败",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // 更新代理状态
  const updateAgentStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await fetch(`/api/admin/agents/${id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        },
        credentials: 'include',
        body: JSON.stringify({ status })
      });
      if (!response.ok) throw new Error('更新状态失败');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "更新成功",
        description: "代理状态已更新"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/agents"] });
    },
    onError: (error) => {
      toast({
        title: "更新失败",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // 获取代理统计数据
  const fetchAgentStats = async (agentId: number, dateRange?: { start: Date | null; end: Date | null }) => {
    try {
      const params = new URLSearchParams();
      if (dateRange?.start) {
        params.append('startDate', dateRange.start.toISOString());
      }
      if (dateRange?.end) {
        params.append('endDate', dateRange.end.toISOString());
      }
      
      const response = await fetch(`/api/admin/agents/${agentId}/stats?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        },
        credentials: 'include'
      });
      if (!response.ok) throw new Error('获取统计数据失败');
      const data = await response.json();
      setAgentStats(data);
      setShowStatsDialog(true);
    } catch (error) {
      toast({
        title: "获取失败",
        description: "无法获取代理统计数据",
        variant: "destructive"
      });
    }
  };

  const handleCreateAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentForm.username || !newAgentForm.password) {
      toast({
        title: "请填写完整信息",
        variant: "destructive"
      });
      return;
    }
    createAgentMutation.mutate(newAgentForm);
  };

  const copyInviteLink = (agent: Agent) => {
    const inviteLink = `${window.location.origin}?invite=${agent.inviteCode}`;
    navigator.clipboard.writeText(inviteLink);
    toast({
      title: "复制成功",
      description: "邀请链接已复制到剪贴板"
    });
  };

  if (isLoading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      {/* 操作按钮 */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">代理列表</h3>
        <Button onClick={() => setShowCreateDialog(true)}>
          <UserPlus className="mr-2 h-4 w-4" />
          创建代理
        </Button>
      </div>

      {/* 代理列表 */}
      <div className="rounded-md border">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left p-3">代理ID</th>
              <th className="text-left p-3">用户名</th>
              <th className="text-left p-3">邀请码</th>
              <th className="text-left p-3">状态</th>
              <th className="text-left p-3">创建时间</th>
              <th className="text-center p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {agents.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-gray-500">
                  暂无代理
                </td>
              </tr>
            ) : (
              agents.map((agent: Agent) => (
                <tr key={agent.id} className="border-b hover:bg-gray-50">
                  <td className="p-3">{agent.id}</td>
                  <td className="p-3 font-medium">{agent.username}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                        {agent.inviteCode}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyInviteLink(agent)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      agent.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {agent.status === 'active' ? '启用' : '禁用'}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-600">
                    {new Date(agent.createdAt).toLocaleDateString('zh-CN')}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2 justify-center">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedAgent(agent);
                          setStatsDateRange({ start: null, end: null });
                          fetchAgentStats(agent.id);
                        }}
                      >
                        <Users className="mr-1 h-3 w-3" />
                        查看团队
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateAgentStatusMutation.mutate({
                          id: agent.id,
                          status: agent.status === 'active' ? 'inactive' : 'active'
                        })}
                      >
                        {agent.status === 'active' ? '禁用' : '启用'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 创建代理对话框 */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>创建新代理</DialogTitle>
            <DialogDescription>
              创建一个新的代理账号，系统将自动生成唯一的邀请码
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateAgent} className="space-y-4">
            <div>
              <Label htmlFor="agent-username">用户名</Label>
              <Input
                id="agent-username"
                value={newAgentForm.username}
                onChange={(e) => setNewAgentForm(prev => ({ ...prev, username: e.target.value }))}
                placeholder="请输入代理用户名"
                required
              />
            </div>
            <div>
              <Label htmlFor="agent-password">密码</Label>
              <Input
                id="agent-password"
                type="password"
                value={newAgentForm.password}
                onChange={(e) => setNewAgentForm(prev => ({ ...prev, password: e.target.value }))}
                placeholder="请输入代理密码"
                required
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                取消
              </Button>
              <Button type="submit" disabled={createAgentMutation.isPending}>
                {createAgentMutation.isPending ? "创建中..." : "创建"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 代理统计对话框 */}
      <Dialog open={showStatsDialog} onOpenChange={setShowStatsDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedAgent?.username} - 团队统计
            </DialogTitle>
          </DialogHeader>
          {agentStats && (
            <div className="space-y-4">
              {/* 日期筛选器 */}
              <div className="mb-4">
                <DateRangeFilter 
                  onDateRangeChange={(start, end) => {
                    setStatsDateRange({ start, end });
                    if (selectedAgent) {
                      fetchAgentStats(selectedAgent.id, { start, end });
                    }
                  }}
                />
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">团队人数</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-blue-600" />
                      <span className="text-2xl font-bold">{agentStats.totalMembers}</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">团队充值</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="text-2xl font-bold">¥{agentStats.totalRecharge}</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">团队提现</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-red-600" />
                      <span className="text-2xl font-bold">¥{agentStats.totalWithdrawal}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="text-sm text-gray-600">
                邀请链接：
                <code className="bg-gray-100 px-2 py-1 rounded ml-2">
                  {window.location.origin}?code={selectedAgent?.inviteCode}
                </code>
              </div>

              {/* 团队成员列表 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">团队成员</h3>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="搜索用户名..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </div>
                
                {agentStats.members && agentStats.members.length > 0 ? (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="p-3 text-left text-sm font-medium text-gray-700">用户名</th>
                          <th className="p-3 text-right text-sm font-medium text-gray-700">平台余额</th>
                          <th className="p-3 text-right text-sm font-medium text-gray-700">游戏余额</th>
                          <th className="p-3 text-right text-sm font-medium text-gray-700">总余额</th>
                          <th className="p-3 text-left text-sm font-medium text-gray-700">注册时间</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {agentStats.members
                          .filter(member => !memberSearch || member.username.toLowerCase().includes(memberSearch.toLowerCase()))
                          .map((member) => (
                          <tr key={member.id} className="hover:bg-gray-50">
                            <td className="p-3 text-sm">{member.username}</td>
                            <td className="p-3 text-sm text-right">¥{member.balance}</td>
                            <td className="p-3 text-sm text-right">¥{member.gameBalance}</td>
                            <td className="p-3 text-sm text-right font-semibold">¥{member.totalBalance}</td>
                            <td className="p-3 text-sm text-gray-600">
                              {new Date(member.createdAt).toLocaleDateString('zh-CN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    暂无团队成员
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}