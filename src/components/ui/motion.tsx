'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ReactNode } from 'react';

// Fade In Animation
export function FadeIn({
    children,
    duration = 0.5,
    delay = 0,
    className = ""
}: {
    children: ReactNode,
    duration?: number,
    delay?: number,
    className?: string
}) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration, delay, ease: "easeOut" }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

// Slide Up Animation
export function SlideUp({
    children,
    duration = 0.5,
    delay = 0,
    yOffset = 20,
    className = ""
}: {
    children: ReactNode,
    duration?: number,
    delay?: number,
    yOffset?: number,
    className?: string
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: yOffset }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: yOffset }}
            transition={{ duration, delay, ease: "easeOut" }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

// Stagger Container for children
export function StaggerContainer({
    children,
    staggerChildren = 0.1,
    delayChildren = 0,
    className = ""
}: {
    children: ReactNode;
    staggerChildren?: number;
    delayChildren?: number;
    className?: string;
}) {
    return (
        <motion.div
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={{
                visible: {
                    transition: {
                        staggerChildren,
                        delayChildren,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

// Stagger Item (use inside StaggerContainer)
export function StaggerItem({ children, className = "" }: { children: ReactNode, className?: string }) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

// Scale On Hover (for cards/buttons)
export function ScaleOnHover({ children, className = "" }: { children: ReactNode, className?: string }) {
    return (
        <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 17 }}
            className={className}
        >
            {children}
        </motion.div>
    );
}
