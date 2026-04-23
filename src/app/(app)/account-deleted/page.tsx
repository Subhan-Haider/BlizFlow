'use client';

import { Button } from '@/components/ui/button';

// Force dynamic rendering - this page requires authentication
export const dynamic = 'force-dynamic';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { auth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { LogOut, UserX } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AccountDeletedPage() {
    const router = useRouter();

    const handleSignOut = async () => {
        try {
            await signOut(auth);
            router.push('/sign-in');
        } catch (error) {
            console.error('Error signing out:', error);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)] p-4">
            <Card className="max-w-md w-full text-center">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="bg-destructive/10 p-4 rounded-full">
                            <UserX className="h-10 w-10 text-destructive" />
                        </div>
                    </div>
                    <CardTitle className="text-2xl">Account Disconnected</CardTitle>
                    <CardDescription className="text-lg pt-2">
                        Your account is no longer connected to a business organization.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">
                        This usually happens when the business owner has removed your staff or customer access.
                    </p>
                    <p className="text-muted-foreground mt-2">
                        If you believe this is a mistake, please contact the business owner directly.
                    </p>
                </CardContent>
                <CardFooter className="flex justify-center">
                    <Button onClick={handleSignOut} variant="outline" className="gap-2">
                        <LogOut className="h-4 w-4" />
                        Sign Out
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
