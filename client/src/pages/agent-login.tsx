import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { UserIcon, KeyIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AgentLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username || !password) {
      toast({
        title: "错误",
        description: "请输入用户名和密码",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      const response = await fetch("/api/agent/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "登录成功",
          description: "正在跳转到代理后台...",
        });
        
        // 跳转到代理后台
        setTimeout(() => {
          navigate("/agent");
        }, 500);
      } else {
        toast({
          title: "登录失败",
          description: data.message || "请检查用户名和密码",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "登录失败",
        description: "网络错误，请稍后重试",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-md">
        <Card className="bg-black/40 backdrop-blur-xl border-amber-500/20 shadow-2xl">
          <div className="p-8">
            <h1 className="text-3xl font-bold text-center mb-8 bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
              代理商登录
            </h1>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm text-gray-300">用户名</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-10 bg-black/30 border-amber-500/30 text-white placeholder:text-gray-500 focus:border-amber-500 focus:ring-amber-500/20"
                    placeholder="请输入用户名"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm text-gray-300">密码</label>
                <div className="relative">
                  <KeyIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 bg-black/30 border-amber-500/30 text-white placeholder:text-gray-500 focus:border-amber-500 focus:ring-amber-500/20"
                    placeholder="请输入密码"
                  />
                </div>
              </div>
              
              <Button 
                type="submit" 
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold py-6 text-lg"
              >
                {loading ? "登录中..." : "登录"}
              </Button>
            </form>
            
            <div className="mt-6 text-center">
              <a 
                href="/" 
                className="text-amber-500 hover:text-amber-400 text-sm transition-colors"
              >
                返回首页
              </a>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}