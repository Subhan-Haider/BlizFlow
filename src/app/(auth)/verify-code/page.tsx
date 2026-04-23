'use client';

import { useState, useEffect, useRef, Suspense } from 'react';

// Force dynamic rendering - this page requires authentication and real-time verification
export const dynamic = 'force-dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Mail, ArrowLeft, RefreshCw, Shield, CheckCircle } from 'lucide-react';

function VerifyCodeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Get parameters from URL
  const email = searchParams.get('email') || '';
  const type = searchParams.get('type') || 'email'; // email, phone, etc.
  const action = searchParams.get('action') || 'verify'; // verify, reset, etc.
  const redirectTo = searchParams.get('redirect') || '/dashboard';

  useEffect(() => {
    if (!email) {
      toast.error('Required information missing. Please try again.');
      router.push('/sign-in');
      return;
    }

    // Start timer for resend
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [email, router]);

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single character
    if (!/^[0-9a-zA-Z]*$/.test(value)) return; // Only allow alphanumeric

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError('');

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 characters are entered
    if (newCode.every(char => char !== '') && newCode.join('').length === 6) {
      handleVerifyCode(newCode.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    if (pastedData.length === 6) {
      const newCode = pastedData.split('');
      setCode(newCode);
      inputRefs.current[5]?.focus();
      handleVerifyCode(pastedData);
    }
  };

  const handleVerifyCode = async (verificationCode?: string) => {
    const codeToVerify = verificationCode || code.join('');

    if (codeToVerify.length !== 6) {
      setError('Please enter the complete 6-character code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Call appropriate verification API based on type and action
      let endpoint = '';
      let body: any = { code: codeToVerify };

      switch (action) {
        case 'verify':
          endpoint = '/api/auth/verify-code';
          body = { email, code: codeToVerify, type };
          break;
        case 'reset':
          endpoint = '/api/auth/reset-password-verify';
          body = { email, code: codeToVerify };
          break;
        case '2fa':
          endpoint = '/api/auth/verify-2fa';
          body = { email, code: codeToVerify };
          break;
        default:
          endpoint = '/api/auth/verify-code';
          body = { email, code: codeToVerify, type };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        toast.success(data.message || 'Verification successful!');

        // Redirect after success
        setTimeout(() => {
          if (action === 'reset') {
            router.push(`/reset-password?token=${data.resetToken || ''}&email=${encodeURIComponent(email)}`);
          } else {
            router.push(redirectTo);
          }
        }, 2000);
      } else {
        setError(data.message || 'Invalid verification code');
        // Clear code on error
        setCode(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (err: any) {
      console.error('Verification error:', err);
      setError(err.message || 'Verification failed. Please try again.');
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email || !canResend) {
      return;
    }

    setResendLoading(true);
    setError('');
    setCanResend(false);
    setTimer(60);
    setCode(['', '', '', '', '', '']);

    try {
      let endpoint = '';
      let body: any = { email };

      switch (action) {
        case 'verify':
          endpoint = '/api/auth/resend-verification';
          body = { email, type };
          break;
        case 'reset':
          endpoint = '/api/auth/forgot-password';
          body = { email };
          break;
        case '2fa':
          endpoint = '/api/auth/resend-2fa';
          body = { email };
          break;
        default:
          endpoint = '/api/auth/resend-code';
          body = { email, type };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`A new ${type === 'email' ? 'email' : 'SMS'} code has been sent to ${email}`);
      } else {
        toast.error(data.message || `Failed to resend ${type} code`);
        setCanResend(true);
      }

      inputRefs.current[0]?.focus();
    } catch (err: any) {
      console.error('Resend error:', err);
      setError(err.message || `Failed to resend ${type} code`);
      setCanResend(true);
    } finally {
      setResendLoading(false);
    }
  };

  const getTitle = () => {
    switch (action) {
      case 'verify':
        return `Verify Your ${type === 'email' ? 'Email' : type === 'phone' ? 'Phone' : 'Account'}`;
      case 'reset':
        return 'Reset Password';
      case '2fa':
        return 'Two-Factor Authentication';
      default:
        return 'Enter Verification Code';
    }
  };

  const getDescription = () => {
    switch (action) {
      case 'verify':
        return `We've sent a 6-character code to ${email}`;
      case 'reset':
        return `Enter the code sent to ${email} to reset your password`;
      case '2fa':
        return `Enter the 6-digit code from your authenticator app`;
      default:
        return `Enter the verification code sent to ${email}`;
    }
  };

  const getIcon = () => {
    switch (action) {
      case 'verify':
        return <Mail className="h-6 w-6" />;
      case 'reset':
        return <Shield className="h-6 w-6" />;
      case '2fa':
        return <Shield className="h-6 w-6" />;
      default:
        return <CheckCircle className="h-6 w-6" />;
    }
  };

  if (success) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Verification Successful!</h3>
              <p className="text-sm text-gray-500">Redirecting you now...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
            {getIcon()}
            {getTitle()}
          </CardTitle>
          <CardDescription className="text-center">
            {getDescription()}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <Label>Enter Verification Code</Label>
            <div className="flex gap-2 justify-center" onPaste={handlePaste}>
              {code.map((char, index) => (
                <Input
                  key={index}
                  ref={(el: HTMLInputElement | null) => {
                    inputRefs.current[index] = el;
                    return;
                  }}
                  type="text"
                  maxLength={1}
                  value={char}
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-12 h-14 text-center text-2xl font-bold"
                  disabled={loading}
                />
              ))}
            </div>
            {error && (
              <p className="text-sm text-red-600 text-center">{error}</p>
            )}
          </div>

          <Button
            onClick={() => handleVerifyCode()}
            className="w-full"
            disabled={loading || code.some(c => !c)}
          >
            {loading ? 'Verifying...' : 'Verify Code'}
          </Button>

          <div className="text-center space-y-2">
            <p className="text-sm text-gray-600">
              Didn't receive the code?
            </p>
            <Button
              variant="link"
              onClick={handleResendCode}
              disabled={!canResend || resendLoading}
              className="text-sm"
            >
              {resendLoading ? (
                'Sending...'
              ) : canResend ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Resend Code
                </>
              ) : (
                `Resend in ${timer}s`
              )}
            </Button>
          </div>

          <div className="pt-4 border-t">
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => router.push('/sign-in')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Sign In
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyCodePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-4 text-sm text-gray-600">Loading...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyCodeContent />
    </Suspense>
  );
}
