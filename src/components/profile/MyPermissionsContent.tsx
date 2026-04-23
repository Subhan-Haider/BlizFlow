'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Shield, CheckCircle, XCircle, AlertTriangle, User } from 'lucide-react';
import permissionService, { Permission } from '@/services/permissionService';
import roleService from '@/services/roleService';

export default function MyPermissionsContent() {
    const { user } = useUser();
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [deniedPermissions, setDeniedPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<string>('customer');
    const [ownerName, setOwnerName] = useState<string>('');

    useEffect(() => {
        if (!user) return;

        const loadPermissions = async () => {
            try {
                setLoading(true);

                // Get user role
                const userRole = await roleService.getUserRole(user.uid);
                setRole(userRole || 'customer');

                // Get owner info if user has an owner
                const ownerId = await roleService.getOwnerId(user.uid);
                if (ownerId && ownerId !== user.uid) {
                    setOwnerName('Your Employer');
                }

                // Get user permissions
                const userPermissions = await permissionService.getUserPermissions(user.uid);
                if (userPermissions) {
                    setPermissions(userPermissions.permissions);
                    setDeniedPermissions(userPermissions.deniedPermissions);
                } else {
                    // No custom permissions set - show default based on role
                    setPermissions([]);
                    setDeniedPermissions([]);
                }
            } catch (error) {
                console.error('Error loading permissions:', error);
            } finally {
                setLoading(false);
            }
        };

        loadPermissions();
    }, [user]);

    const getPermissionStatus = (permission: Permission) => {
        if (deniedPermissions.includes(permission)) return 'denied';
        if (permissions.includes(permission)) return 'allowed';
        return 'default';
    };

    const getPermissionIcon = (status: string) => {
        switch (status) {
            case 'allowed':
                return <CheckCircle className="h-4 w-4 text-green-500" />;
            case 'denied':
                return <XCircle className="h-4 w-4 text-red-500" />;
            default:
                return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
        }
    };

    const getPermissionBadge = (status: string) => {
        switch (status) {
            case 'allowed':
                return <Badge variant="default" className="bg-green-100 text-green-800">Enabled</Badge>;
            case 'denied':
                return <Badge variant="destructive">Disabled</Badge>;
            default:
                return <Badge variant="secondary">Default</Badge>;
        }
    };

    const getAvailablePermissions = () => {
        const categories = permissionService.getAllAvailablePermissions();
        return categories.flatMap(category => category.permissions);
    };

    if (loading) {
        return (
            <div className="container mx-auto py-6 px-4">
                <div className="max-w-4xl mx-auto">
                    <div className="animate-pulse">
                        <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="h-64 bg-gray-200 rounded"></div>
                            <div className="h-64 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-3 mb-6">
                    <Shield className="h-8 w-8 text-primary" />
                    <div>
                        <h1 className="text-3xl font-bold">My Permissions</h1>
                        <p className="text-muted-foreground mt-1">
                            View your account permissions and features access
                        </p>
                    </div>
                </div>

                {/* Role Information */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5" />
                            Account Information
                        </CardTitle>
                        <CardDescription>
                            Your role and account details
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label className="text-sm font-medium">Your Role</Label>
                                <p className="text-sm text-muted-foreground capitalize">{role}</p>
                            </div>
                            {ownerName && (
                                <div>
                                    <Label className="text-sm font-medium">Employer</Label>
                                    <p className="text-sm text-muted-foreground">{ownerName}</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Permissions Overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Feature Access</CardTitle>
                            <CardDescription>
                                Permissions granted to your account
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {getAvailablePermissions().map((permission) => {
                                    const status = getPermissionStatus(permission.value);
                                    return (
                                        <div key={permission.value} className="flex items-center justify-between p-3 border rounded-lg">
                                            <div className="flex items-center gap-3">
                                                {getPermissionIcon(status)}
                                                <div>
                                                    <p className="font-medium text-sm">{permission.label}</p>
                                                    <p className="text-xs text-muted-foreground">{permission.description}</p>
                                                </div>
                                            </div>
                                            {getPermissionBadge(status)}
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Permission Summary</CardTitle>
                            <CardDescription>
                                Overview of your access levels
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-medium">Enabled Features</span>
                                    <Badge variant="default">{permissions.length}</Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-medium">Disabled Features</span>
                                    <Badge variant="destructive">{deniedPermissions.length}</Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-medium">Default Access</span>
                                    <Badge variant="secondary">
                                        {getAvailablePermissions().length - permissions.length - deniedPermissions.length}
                                    </Badge>
                                </div>

                                <Separator />

                                <div className="text-xs text-muted-foreground">
                                    <p>• <strong>Enabled:</strong> Features you have explicit access to</p>
                                    <p>• <strong>Disabled:</strong> Features explicitly denied to you</p>
                                    <p>• <strong>Default:</strong> Features following your role's default permissions</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Help Section */}
                <Card>
                    <CardHeader>
                        <CardTitle>Need More Access?</CardTitle>
                        <CardDescription>
                            Contact your employer to request additional permissions
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            If you need access to features that are currently disabled, please contact your employer
                            or account administrator. They can modify your permissions through the settings panel.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

// Helper component for labels
function Label({ children, className = '', ...props }: { children: React.ReactNode; className?: string;[key: string]: any }) {
    return (
        <label className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${className}`} {...props}>
            {children}
        </label>
    );
}
