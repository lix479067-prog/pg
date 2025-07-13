import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useI18n, languageOptions, Language } from "@/lib/i18n";

interface User {
  id: number;
  username: string;
  balance: string;
}

interface AuthResponse {
  user: User;
  token: string;
}

export default function Header() {
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [registerForm, setRegisterForm] = useState({ username: "", password: "", confirmPassword: "", inviteCode: "" });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t, language, setLanguage } = useI18n();
  
  // 检查URL参数中的邀请码
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const inviteCode = urlParams.get('code');
    if (inviteCode) {
      setRegisterForm(prev => ({ ...prev, inviteCode }));
      setRegisterOpen(true);
      // 清除URL参数，避免刷新时重复打开
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Get current user
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
    enabled: !!localStorage.getItem('token'),
  });

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", credentials);
      return response.json() as Promise<AuthResponse>;
    },
    onSuccess: (data) => {
      localStorage.setItem('token', data.token);
      queryClient.setQueryData(["/api/auth/me"], data.user);
      setLoginOpen(false);
      setLoginForm({ username: "", password: "" });
      toast({
        title: t.auth.loginSuccess,
        description: `${t.auth.loginSubtitle}，${data.user.username}！`,
      });
    },
    onError: () => {
      toast({
        title: t.auth.loginFailed,
        description: t.auth.loginFailed,
        variant: "destructive",
      });
    },
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: async (userData: { username: string; password: string; inviteCode?: string }) => {
      const response = await apiRequest("POST", "/api/auth/register", userData);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "注册失败");
      }
      return response.json() as Promise<AuthResponse>;
    },
    onSuccess: (data) => {
      localStorage.setItem('token', data.token);
      queryClient.setQueryData(["/api/auth/me"], data.user);
      setRegisterOpen(false);
      setRegisterForm({ username: "", password: "", confirmPassword: "", inviteCode: "" });
      toast({
        title: t.auth.registerSuccess,
        description: `${t.auth.registerSubtitle}，${data.user.username}！`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: t.auth.registerFailed,
        description: error.message || t.auth.userExists,
        variant: "destructive",
      });
    },
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      localStorage.removeItem('token');
      queryClient.setQueryData(["/api/auth/me"], null);
      queryClient.clear();
      toast({
        title: t.messages.operationSuccess,
        description: t.common.logout + "!",
      });
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.username || !loginForm.password) {
      toast({
        title: t.errors.unknownError,
        description: t.auth.usernameRequired + ", " + t.auth.passwordRequired,
        variant: "destructive",
      });
      return;
    }
    loginMutation.mutate(loginForm);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerForm.username || !registerForm.password || !registerForm.confirmPassword) {
      toast({
        title: t.errors.unknownError,
        description: t.auth.usernameRequired + ", " + t.auth.passwordRequired,
        variant: "destructive",
      });
      return;
    }
    if (registerForm.password !== registerForm.confirmPassword) {
      toast({
        title: t.auth.passwordMismatch,
        description: t.auth.passwordMismatch,
        variant: "destructive",
      });
      return;
    }
    registerMutation.mutate({
      username: registerForm.username,
      password: registerForm.password,
      inviteCode: registerForm.inviteCode || undefined,
    });
  };

  // Set authorization header for all requests
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      // This will be used by the default query function
      (globalThis as any).authToken = token;
    }
  }

  return (
    <header className="bg-transparent backdrop-blur-none border-b-2 border-amber-500/30 h-20 flex items-center px-4 lg:px-6 shadow-lg">
      <div className="flex items-center justify-between w-full max-w-7xl mx-auto">
        {/* Logo Section */}
        <div className="flex items-center -ml-2 lg:-ml-4">
          <img 
            src="/attached_assets/5a7b52531cdf5b23c2a2f9f2af61c7967875680b5483c-E4E4yV_fw658webp_1752207744071.webp"
            alt="大富豪"
            className="w-16 h-16 lg:w-20 lg:h-20 object-contain drop-shadow-lg"
          />
          <div className="ml-3 lg:ml-4">
            <h1 
              className="text-lg lg:text-2xl font-bold"
              style={{
                color: '#F59E0B',
                textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 12px rgba(251,191,36,0.8), 0 0 24px rgba(251,191,36,0.4)',
                fontWeight: '900',
                letterSpacing: '0.8px'
              }}
            >
              {t.app.title}
            </h1>
          </div>
        </div>
        
        {/* Auth Section */}
        <div className="flex items-center space-x-2 lg:space-x-3">
          {isLoading ? (
            <div className="text-sm text-amber-200">{t.common.loading}</div>
          ) : user ? (
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <div 
                  className="font-bold"
                  style={{
                    color: '#F59E0B',
                    textShadow: '0 1px 3px rgba(0,0,0,0.8), 0 0 8px rgba(251,191,36,0.7)',
                    fontWeight: '800',
                    letterSpacing: '0.3px'
                  }}
                >
                  {user.username}
                </div>
                <div 
                  className="text-sm font-medium"
                  style={{
                    color: '#FBBF24',
                    textShadow: '0 1px 2px rgba(0,0,0,0.7), 0 0 6px rgba(251,191,36,0.6)',
                    fontWeight: '700'
                  }}
                >
                  {t.common.balance}: {t.common.currency}{user.balance}
                </div>
              </div>
              <Button
                onClick={() => logoutMutation.mutate()}
                variant="outline"
                className="border-amber-500 text-amber-700 hover:bg-amber-500 hover:text-white transition-all duration-300"
                disabled={logoutMutation.isPending}
              >
                {t.common.logout}
              </Button>
            </div>
          ) : (
            <>
              <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
                <DialogTrigger asChild>
                  <Button 
                    className="golden-button-active text-white px-4 py-3 lg:px-5 lg:py-4 text-sm lg:text-base font-bold border-0 transition-all duration-300 sidebar-text-shadow rounded-lg"
                    style={{
                      backgroundImage: 'url(/attached_assets/golden_button_compressed.png)',
                      backgroundSize: '100% 100%',
                      backgroundPosition: 'center',
                      backgroundRepeat: 'no-repeat',
                      minHeight: '45px',
                      border: 'none',
                      outline: 'none'
                    }}
                  >
                    {t.common.login}
                  </Button>
                </DialogTrigger>
                <DialogContent 
                  className="bg-cover bg-center bg-no-repeat sm:max-w-[425px] w-[90vw] max-w-[425px]"
                  style={{
                    backgroundImage: 'url(/attached_assets/bg_compressed.jpg)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                >
                  <div className="bg-black/20 backdrop-blur-none p-6 rounded-lg">
                    <DialogHeader>
                      <DialogTitle className="text-white text-center text-lg font-bold">{t.auth.loginTitle}</DialogTitle>
                    </DialogHeader>
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <Label htmlFor="login-language" className="text-white font-bold bg-black/40 px-2 py-1 rounded inline-block">{t.auth.selectLanguage}</Label>
                      <Select value={language} onValueChange={(value: Language) => setLanguage(value)}>
                        <SelectTrigger id="login-language" className="w-full">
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
                    <div>
                      <Label htmlFor="login-username" className="text-white font-bold bg-black/40 px-2 py-1 rounded inline-block">{t.common.username}</Label>
                      <Input
                        id="login-username"
                        value={loginForm.username}
                        onChange={(e) => setLoginForm(prev => ({ ...prev, username: e.target.value }))}
                        placeholder={t.auth.usernameRequired}
                      />
                    </div>
                    <div>
                      <Label htmlFor="login-password" className="text-white font-bold bg-black/40 px-2 py-1 rounded inline-block">{t.common.password}</Label>
                      <Input
                        id="login-password"
                        type="password"
                        value={loginForm.password}
                        onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                        placeholder={t.auth.passwordRequired}
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full golden-button-active text-white font-bold border-0 transition-all duration-300 min-h-[50px] sidebar-text-shadow rounded-lg"
                      style={{
                        backgroundImage: 'url(/attached_assets/golden_button_compressed.png)',
                        backgroundSize: '100% 100%',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        border: 'none',
                        outline: 'none'
                      }}
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? t.common.loading + "..." : t.common.login}
                    </Button>
                  </form>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
                <DialogTrigger asChild>
                  <Button 
                    className="golden-button text-amber-100 hover:text-white px-4 py-3 lg:px-5 lg:py-4 text-sm lg:text-base font-bold border-0 transition-all duration-300 sidebar-text-shadow rounded-lg"
                    style={{
                      backgroundImage: 'url(/attached_assets/golden_button_compressed.png)',
                      backgroundSize: '100% 100%',
                      backgroundPosition: 'center',
                      backgroundRepeat: 'no-repeat',
                      opacity: 0.8,
                      minHeight: '45px',
                      border: 'none',
                      outline: 'none'
                    }}
                  >
                    {t.common.register}
                  </Button>
                </DialogTrigger>
                <DialogContent 
                  className="bg-cover bg-center bg-no-repeat sm:max-w-[425px] w-[90vw] max-w-[425px]"
                  style={{
                    backgroundImage: 'url(/attached_assets/bg_compressed.jpg)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                >
                  <div className="bg-black/20 backdrop-blur-none p-6 rounded-lg">
                    <DialogHeader>
                      <DialogTitle className="text-white text-center text-lg font-bold">{t.auth.registerTitle}</DialogTitle>
                    </DialogHeader>
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <Label htmlFor="register-username" className="text-white font-bold bg-black/40 px-2 py-1 rounded inline-block">{t.common.username}</Label>
                      <Input
                        id="register-username"
                        value={registerForm.username}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, username: e.target.value }))}
                        placeholder={t.auth.usernameRequired}
                      />
                    </div>
                    <div>
                      <Label htmlFor="register-password" className="text-white font-bold bg-black/40 px-2 py-1 rounded inline-block">{t.common.password}</Label>
                      <Input
                        id="register-password"
                        type="password"
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, password: e.target.value }))}
                        placeholder={t.auth.passwordRequired}
                      />
                    </div>
                    <div>
                      <Label htmlFor="register-confirm" className="text-white font-bold bg-black/40 px-2 py-1 rounded inline-block">{t.auth.confirmPassword}</Label>
                      <Input
                        id="register-confirm"
                        type="password"
                        value={registerForm.confirmPassword}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        placeholder={t.auth.confirmPassword}
                      />
                    </div>
                    <div>
                      <Label htmlFor="register-inviteCode" className="text-white font-bold bg-black/40 px-2 py-1 rounded inline-block">{t.profile.inviteCode}</Label>
                      <Input
                        id="register-inviteCode"
                        value={registerForm.inviteCode}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, inviteCode: e.target.value }))}
                        placeholder={t.profile.inviteCode}
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full golden-button-active text-white font-bold border-0 transition-all duration-300 min-h-[50px] sidebar-text-shadow rounded-lg"
                      style={{
                        backgroundImage: 'url(/attached_assets/golden_button_compressed.png)',
                        backgroundSize: '100% 100%',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        border: 'none',
                        outline: 'none'
                      }}
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? t.common.loading + "..." : t.common.register}
                    </Button>
                  </form>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
