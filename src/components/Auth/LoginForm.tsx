import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, UserCog, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import societyBuilding from "@/assets/society-building.jpg";

interface LoginFormProps {
  onLogin: (role: 'admin' | 'member') => void;
}

export const LoginForm = ({ onLogin }: LoginFormProps) => {
  const [loginType, setLoginType] = useState<'admin' | 'member'>('admin');
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Real authentication API call
    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: credentials.username,
          password: credentials.password
        })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        // Store token and user info
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('user', JSON.stringify(data.data.user));
        
        toast({
          title: "Login Successful",
          description: `Welcome to the ${data.data.user.role} portal!`,
        });
        onLogin(data.data.user.role);
      } else {
        toast({
          title: "Login Failed", 
          description: data.message || "Invalid credentials",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: "Login Failed", 
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 relative"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.6)), url(${societyBuilding})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Overlay for better text readability */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-success/20" />
      
      <div className="w-full max-w-md space-y-6 relative z-10">
        {/* Logo and Header */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/90 backdrop-blur shadow-2xl">
              <Building2 className="h-10 w-10 text-primary" />
            </div>
          </div>
          <div className="text-white">
            <h1 className="text-3xl font-bold drop-shadow-lg">Jay Jalarambapa Society</h1>
            <p className="text-white/90 drop-shadow">Savings and Credit Cooperative Society Ltd.</p>
          </div>
        </div>

        {/* Login Type Selection */}
        <div className="flex gap-2 p-1 bg-white/10 backdrop-blur rounded-lg border border-white/20">
          <button
            type="button"
            onClick={() => setLoginType('admin')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              loginType === 'admin'
                ? 'bg-white text-primary shadow-lg'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <UserCog className="h-4 w-4" />
            Admin Portal
          </button>
          <button
            type="button"
            onClick={() => setLoginType('member')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              loginType === 'member'
                ? 'bg-white text-primary shadow-lg'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <User className="h-4 w-4" />
            Member Portal
          </button>
        </div>

        {/* Login Form */}
        <Card className="shadow-2xl border-0 bg-white/95 backdrop-blur">
          <CardHeader className="text-center pb-4">
            <CardTitle className="flex items-center justify-center gap-2">
              {loginType === 'admin' ? (
                <UserCog className="h-5 w-5 text-primary" />
              ) : (
                <User className="h-5 w-5 text-primary" />
              )}
              {loginType === 'admin' ? 'Admin Login' : 'Member Login'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">
                  {loginType === 'admin' ? 'Email / Username' : 'Account Number / Email'}
                </Label>
                <Input
                  id="username"
                  type="text"
                  placeholder={loginType === 'admin' ? 'admin@society.com' : 'RD/2023/1158'}
                  value={credentials.username}
                  onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
                  className="transition-all focus:scale-[1.02]"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={credentials.password}
                  onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                  className="transition-all focus:scale-[1.02]"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full h-11 text-base transition-all hover:scale-[1.02] shadow-lg"
                disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            {/* Admin Credentials Info */}
            <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/10">
              <p className="text-xs text-muted-foreground text-center">
                <strong>Admin Access:</strong> Use admin credentials to access the system
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-white/70 drop-shadow">
          Secure access to your cooperative society portal
        </p>
      </div>
    </div>
  );
};