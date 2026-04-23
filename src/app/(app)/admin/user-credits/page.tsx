'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import subscriptionService from '@/services/subscriptionService';
import superAdminService from '@/services/superAdminService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Wallet, Search, DollarSign, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

interface UserCredit {
    userId: string;
    email: string;
    credits: number;
    currentPlan: string;
}

export default function UserCreditsManagementPage() {
    const { user } = useUser();
    const router = useRouter();
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState<UserCredit[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedUser, setSelectedUser] = useState<UserCredit | null>(null);
    const [newCreditAmount, setNewCreditAmount] = useState('');
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        const checkAdmin = async () => {
            if (!user) {
                router.push('/');
                return;
            }

            const adminStatus = await superAdminService.isSuperAdmin(user.uid);
            if (!adminStatus) {
                router.push('/');
                toast.error('Access denied: Super Admin only');
                return;
            }

            setIsAdmin(true);
            await loadUsers();
            setLoading(false);
        };

        checkAdmin();
    }, [user, router]);

    const loadUsers = async () => {
        try {
            const usersRef = collection(db, 'users');
            const snapshot = await getDocs(usersRef);

            const usersList: UserCredit[] = [];

            for (const userDoc of snapshot.docs) {
                const userData = userDoc.data();
                usersList.push({
                    userId: userDoc.id,
                    email: userData.email || 'No email',
                    credits: userData.credits || 0,
                    currentPlan: userData.currentPlan || 'free'
                });
            }

            // Sort by credits descending
            usersList.sort((a, b) => b.credits - a.credits);
            setUsers(usersList);
        } catch (error) {
            console.error('Error loading users:', error);
            toast.error('Failed to load users');
        }
    };

    const handleSetCredit = async () => {
        if (!selectedUser) return;

        const amount = parseFloat(newCreditAmount);
        if (isNaN(amount) || amount < 0) {
            toast.error('Please enter a valid amount');
            return;
        }

        setUpdating(true);
        try {
            const result = await subscriptionService.setUserCredit(selectedUser.userId, amount);

            if (result.success) {
                toast.success(`Credit updated to $${amount.toFixed(2)}`);
                setNewCreditAmount('');
                setSelectedUser(null);
                await loadUsers();
            } else {
                toast.error(result.error || 'Failed to update credit');
            }
        } catch (error) {
            toast.error('Failed to update credit');
        } finally {
            setUpdating(false);
        }
    };

    const handleResetCredit = async (userId: string, email: string) => {
        if (!confirm(`Reset credits to $0 for ${email}?`)) return;

        setUpdating(true);
        try {
            const result = await subscriptionService.resetUserCredit(userId);

            if (result.success) {
                toast.success('Credit reset to $0');
                await loadUsers();
            } else {
                toast.error(result.error || 'Failed to reset credit');
            }
        } catch (error) {
            toast.error('Failed to reset credit');
        } finally {
            setUpdating(false);
        }
    };

    const filteredUsers = users.filter(u =>
        u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.userId.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalCredits = users.reduce((sum, u) => sum + u.credits, 0);
    const usersWithCredits = users.filter(u => u.credits > 0).length;

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!isAdmin) return null;

    return (
        <div className="container mx-auto py-8 px-4 max-w-7xl">
            <div className="mb-8">
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Wallet className="h-8 w-8 text-primary" />
                    User Credits Management
                </h1>
                <p className="text-muted-foreground mt-2">
                    View and manage user account credits across the platform
                </p>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Credits</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-green-600">${totalCredits.toFixed(2)}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Users with Credits</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{usersWithCredits}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{users.length}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Search */}
            <Card className="mb-6">
                <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                        <Search className="h-5 w-5 text-muted-foreground" />
                        <Input
                            placeholder="Search by email or user ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="flex-1"
                        />
                        <Button variant="outline" onClick={loadUsers}>
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Refresh
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Selected User Edit */}
            {selectedUser && (
                <Card className="mb-6 border-primary">
                    <CardHeader>
                        <CardTitle>Edit Credits: {selectedUser.email}</CardTitle>
                        <CardDescription>Current balance: ${selectedUser.credits.toFixed(2)}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-end gap-4">
                            <div className="flex-1">
                                <Label htmlFor="newAmount">New Credit Amount</Label>
                                <Input
                                    id="newAmount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={newCreditAmount}
                                    onChange={(e) => setNewCreditAmount(e.target.value)}
                                />
                            </div>
                            <Button onClick={handleSetCredit} disabled={updating}>
                                {updating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <DollarSign className="h-4 w-4 mr-2" />}
                                Set Credit
                            </Button>
                            <Button variant="outline" onClick={() => setSelectedUser(null)}>
                                Cancel
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Users List */}
            <Card>
                <CardHeader>
                    <CardTitle>All Users ({filteredUsers.length})</CardTitle>
                    <CardDescription>Click on a user to edit their credits</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        {filteredUsers.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p>No users found</p>
                            </div>
                        ) : (
                            filteredUsers.map((userCredit) => (
                                <div
                                    key={userCredit.userId}
                                    className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                                    onClick={() => setSelectedUser(userCredit)}
                                >
                                    <div className="flex-1">
                                        <p className="font-medium">{userCredit.email}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Plan: <span className="capitalize">{userCredit.currentPlan}</span> • ID: {userCredit.userId.slice(0, 8)}...
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <p className={`text-lg font-bold ${userCredit.credits > 0 ? 'text-green-600' : 'text-muted-foreground'}`}>
                                                ${userCredit.credits.toFixed(2)}
                                            </p>
                                            <p className="text-xs text-muted-foreground">Credits</p>
                                        </div>
                                        {userCredit.credits > 0 && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleResetCredit(userCredit.userId, userCredit.email);
                                                }}
                                                disabled={updating}
                                            >
                                                Reset to $0
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
