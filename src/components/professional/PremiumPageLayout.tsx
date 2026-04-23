'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';


interface PremiumPageLayoutProps {
    children: React.ReactNode;
    title: string;
    subtitle?: string;
    icon?: React.ElementType;
    actions?: React.ReactNode;
    className?: string;
}

export const PremiumPageLayout = ({
    children,
    title,
    subtitle,
    icon: Icon,
    actions,
    className,
}: PremiumPageLayoutProps) => {
    return (
        <div className="min-h-screen w-full bg-slate-50/50 dark:bg-slate-950/50">
            {/* Abstract Background Gradients */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
                <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-purple-500/10 dark:bg-purple-900/20 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2 animate-pulse [animation-duration:8s]" />
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/10 dark:bg-blue-900/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse [animation-duration:12s]" />
            </div>

            <div className={cn("container mx-auto px-4 py-8 max-w-7xl space-y-8", className)}>
                {/* Header Section */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                    <div className="flex items-start gap-4">
                        {Icon && (
                            <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
                                <Icon className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                            </div>
                        )}
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="mt-1 text-slate-500 dark:text-slate-400 font-medium">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    {actions && (
                        <div className="flex items-center gap-3">
                            {actions}
                        </div>
                    )}
                </motion.div>

                {/* Content Section with Staggered Animation */}
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={{
                        hidden: { opacity: 0 },
                        visible: {
                            opacity: 1,
                            transition: {
                                staggerChildren: 0.1
                            }
                        }
                    }}
                    className="space-y-6"
                >
                    {children}
                </motion.div>
            </div>
        </div>
    );
};
