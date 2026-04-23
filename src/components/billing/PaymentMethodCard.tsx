'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCard, Trash2, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface PaymentMethodCardProps {
    brand: string;
    last4: string;
    expiryMonth: number;
    expiryYear: number;
    isDefault?: boolean;
    onRemove?: () => void;
    onSetDefault?: () => void;
}

export function PaymentMethodCard({
    brand,
    last4,
    expiryMonth,
    expiryYear,
    isDefault,
    onRemove,
    onSetDefault
}: PaymentMethodCardProps) {

    // Helper to get card icon (simplified)
    const getBrandIcon = () => {
        // In a real app, mapping 'visa', 'mastercard' etc. to specific icons
        return <CreditCard className="h-6 w-6 text-primary" />;
    };

    return (
        <Card className="flex items-center justify-between p-4 bg-card/40 backdrop-blur-sm border-border/50 hover:bg-card/60 transition-colors">
            <div className="flex items-center gap-4">
                <div className="h-12 w-16 bg-background rounded-md border flex items-center justify-center shadow-sm">
                    {getBrandIcon()}
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <p className="font-semibold capitalize text-foreground">
                            {brand} ending in {last4}
                        </p>
                        {isDefault && (
                            <Badge variant="default" className="text-[10px] h-5 px-1.5">
                                Default
                            </Badge>
                        )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Expires {expiryMonth.toString().padStart(2, '0')}/{expiryYear}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2">
                {!isDefault && (
                    <Button variant="ghost" size="sm" onClick={onSetDefault} className="text-xs">
                        Make Default
                    </Button>
                )}
                <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={onRemove}
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        </Card>
    );
}
