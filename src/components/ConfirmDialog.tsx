'use client';

import React from 'react';
import { AlertCircle, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  variant?: 'danger' | 'warning' | 'info';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isLoading = false,
  variant = 'danger'
}) => {
  if (!isOpen) return null;

  const themes = {
    danger: {
      icon: <AlertCircle className="w-6 h-6 text-red-500" />,
      button: 'bg-red-500 hover:bg-red-600 text-white shadow-red-200',
      bg: 'bg-red-50',
    },
    warning: {
      icon: <AlertCircle className="w-6 h-6 text-amber-500" />,
      button: 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-200',
      bg: 'bg-amber-50',
    },
    info: {
      icon: <AlertCircle className="w-6 h-6 text-primary" />,
      button: 'bg-primary hover:bg-primary/90 text-white shadow-primary/20',
      bg: 'bg-primary/5',
    }
  };

  const theme = themes[variant];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-8">
          <div className="flex items-start gap-4">
            <div className={cn("shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center", theme.bg)}>
              {theme.icon}
            </div>
            <div className="flex-1 min-w-0">
               <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
               <p className="text-sm text-slate-500 font-medium leading-relaxed">
                 {description}
               </p>
            </div>
          </div>
        </div>
        
        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-6 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-white hover:text-slate-900 transition-all disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={cn(
              "px-8 py-2.5 rounded-xl text-sm font-bold shadow-lg transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50",
              theme.button
            )}
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmText}
          </button>
        </div>
        
        <button 
           onClick={onClose}
           className="absolute top-6 right-6 p-2 rounded-xl text-slate-400 hover:bg-slate-50 transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
