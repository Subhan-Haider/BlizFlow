'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

interface AlertDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

const AlertDialogContext = React.createContext<{
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}>({});

const AlertDialog: React.FC<AlertDialogProps> = ({ open, onOpenChange, children }) => {
  return (
    <AlertDialogContext.Provider value={{ open, onOpenChange }}>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => onOpenChange?.(false)}
          />
          <div className="relative z-50 max-h-[90dvh] w-full min-w-0 max-w-md overflow-y-auto overscroll-contain">{children}</div>
        </div>
      )}
    </AlertDialogContext.Provider>
  );
};

const AlertDialogContent: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  return (
    <div
      className={cn(
        'w-full rounded-lg bg-background p-4 shadow-lg sm:p-6',
        className
      )}
    >
      {children}
    </div>
  );
};

const AlertDialogHeader: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  return (
    <div className={cn('mb-4', className)}>
      {children}
    </div>
  );
};

const AlertDialogTitle: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  return (
    <h2 className={cn('text-lg font-semibold', className)}>
      {children}
    </h2>
  );
};

const AlertDialogDescription: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  return (
    <p className={cn('text-sm text-muted-foreground', className)}>
      {children}
    </p>
  );
};

const AlertDialogFooter: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  return (
    <div className={cn('mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end', className)}>
      {children}
    </div>
  );
};

const AlertDialogCancel: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}> = ({ children, onClick, className, disabled }) => {
  const { onOpenChange } = React.useContext(AlertDialogContext);

  return (
    <Button
      variant="outline"
      onClick={() => {
        onClick?.();
        onOpenChange?.(false);
      }}
      className={className}
      disabled={disabled}
    >
      {children}
    </Button>
  );
};


const AlertDialogAction: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}> = ({ children, onClick, className, disabled }) => {
  const { onOpenChange } = React.useContext(AlertDialogContext);

  return (
    <Button
      onClick={() => {
        onClick?.();
        if (!disabled) onOpenChange?.(false);
      }}
      className={className}
      disabled={disabled}
    >
      {children}
    </Button>
  );
};


const AlertDialogTrigger: React.FC<{
  children: React.ReactNode;
  asChild?: boolean;
}> = ({ children, asChild }) => {
  const { onOpenChange } = React.useContext(AlertDialogContext);

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: () => onOpenChange?.(true),
    } as any);
  }

  return (
    <div onClick={() => onOpenChange?.(true)}>
      {children}
    </div>
  );
};

export {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogTrigger,
};

