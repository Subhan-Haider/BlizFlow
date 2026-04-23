'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Eye, EyeOff, User, Lock } from 'lucide-react';

export default function InitAdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleActivateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error('Please enter both email and password');
      return;
    }

    setLoading(true);
    try {
      // Only activate existing admin accounts, don't create new ones
      const result = await superAdminService.activateAdminAccount(email, password);
      
      if (result.success) {
        toast.success(result.message || 'Admin account activated successfully!');
        // Redirect to sign in
        setTimeout(() => {
          router.push('/sign-in');
        }, 2000);
      } else {
        toast.error(result.message || 'Failed to activate admin account');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to activate admin account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
            👑 Activate Admin Account
          </CardTitle>
          <CardDescription className="text-center">
            Activate your admin account that was created by a super admin
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleActivateAdmin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10 md:hidden" />
                <Input
                  id="email"
                  type="email"
                  placeholder="your-email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-11 md:pl-4"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10 md:hidden" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-11 md:pl-4 pr-10"
                  required
                  disabled={loading}
                  minLength={6}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 px-3 hover:bg-transparent"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                Password must be at least 6 characters
              </p>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading || !email || !password}
            >
              {loading ? 'Activating Account...' : 'Activate Admin Account'}
            </Button>
          </form>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800 text-center">
              <strong>Note:</strong> This page only activates existing admin accounts. To create a new admin account, please contact a super admin or use the admin panel.
            </p>
          </div>

          <div className="text-center text-sm text-gray-600">
            <p className="mb-2">Already have an account?</p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => router.push('/sign-in')}
            >
              Go to Sign In
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

