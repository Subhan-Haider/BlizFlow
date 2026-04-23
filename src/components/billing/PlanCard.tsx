'use client';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { ScaleOnHover } from '@/components/ui/motion';

interface PlanFeature {
    text: string;
    included: boolean;
}

interface PlanCardProps {
    name: string;
    price: string;
    period?: string;
    description: string;
    features: PlanFeature[];
    isCurrent?: boolean;
    isPopular?: boolean;
    onUpgrade?: () => void;
    buttonText?: string;
    delay?: number;
}

export function PlanCard({
    name,
    price,
    period = '/month',
    description,
    features,
    isCurrent,
    isPopular,
    onUpgrade,
    buttonText = 'Upgrade',
    delay = 0,
}: PlanCardProps) {
    return (
        <ScaleOnHover className="h-full">
            <div
                className={cn(
                    "h-full animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards",
                    "relative"
                )}
                style={{ animationDelay: `${delay}s` }}
            >
                {isPopular && (
                    <div className="absolute -top-3 left-0 right-0 flex justify-center z-20">
                        <span className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                            Most Popular
                        </span>
                    </div>
                )}

                <Card className={cn(
                    "h-full flex flex-col border transition-all duration-300",
                    isCurrent
                        ? "bg-emerald-50/50 border-2 border-emerald-500/20 shadow-xl shadow-emerald-500/5"
                        : "bg-card hover:bg-card/80 shadow-lg hover:shadow-xl border-border/50",
                    isPopular && !isCurrent && "border-indigo-500/30 shadow-indigo-500/10"
                )}>
                    <CardHeader className="pb-4">
                        <div className="flex justify-between items-start mb-2">
                            <CardTitle className="text-xl font-bold">{name}</CardTitle>
                            {isCurrent && (
                                <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">
                                    Current
                                </Badge>
                            )}
                        </div>
                        <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-bold tracking-tight">{price}</span>
                            {price !== 'Free' && <span className="text-muted-foreground text-sm font-medium">{period}</span>}
                        </div>
                        <CardDescription className="pt-2 text-sm">{description}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 pb-6">
                        <ul className="space-y-3">
                            {features.map((feature, i) => (
                                <li key={i} className="flex items-start gap-3 text-sm">
                                    {feature.included ? (
                                        <div className={cn(
                                            "shrink-0 h-5 w-5 rounded-full flex items-center justify-center mt-0.5",
                                            isCurrent ? "bg-emerald-200/50 text-emerald-700" : "bg-primary/10 text-primary"
                                        )}>
                                            <Check className="h-3 w-3" strokeWidth={3} />
                                        </div>
                                    ) : (
                                        <div className="shrink-0 h-5 w-5 rounded-full bg-muted flex items-center justify-center mt-0.5 text-muted-foreground">
                                            <X className="h-3 w-3" />
                                        </div>
                                    )}
                                    <span className={cn(
                                        "leading-6",
                                        feature.included ? "text-foreground font-medium" : "text-muted-foreground"
                                    )}>
                                        {feature.text}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                    <CardFooter className="pt-0">
                        <Button
                            className={cn(
                                "w-full font-bold shadow-sm transition-all h-11",
                                isCurrent
                                    ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border border-emerald-200 cursor-default disabled:opacity-100"
                                    : isPopular
                                        ? "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-violet-500/25 shadow-md hover:shadow-lg hover:scale-[1.02]"
                                        : "bg-gray-900 text-white hover:bg-gray-800 hover:scale-[1.02]"
                            )}
                            variant={isCurrent ? "outline" : "default"}
                            onClick={isCurrent ? undefined : onUpgrade}
                            disabled={isCurrent}
                        >
                            {isCurrent ? (
                                <span className="flex items-center gap-2">
                                    <Check className="h-4 w-4" /> Active Plan
                                </span>
                            ) : buttonText}
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </ScaleOnHover>
    );
}
