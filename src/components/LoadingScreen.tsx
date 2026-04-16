'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export const LoadingScreen = ({ message = 'Loading your workspace...' }: { message?: string }) => {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-50/80 backdrop-blur-md transition-all duration-500">
      {/* Premium Orbital Spinner Container */}
      <div className="relative flex items-center justify-center">
        {/* Glow Effect */}
        <div className="absolute w-32 h-32 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        
        {/* Main Logo Card */}
        <div className="relative w-24 h-24 bg-white rounded-[2rem] shadow-2xl border border-white flex items-center justify-center animate-in zoom-in duration-700">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/30 group animate-bounce">
            <span className="text-white font-bold text-4xl font-display">G</span>
          </div>
          
          {/* Orbital Ring 1 */}
          <div className="absolute -inset-4 border-2 border-primary/10 rounded-[2.5rem] animate-[spin_3s_linear_infinite]" />
          {/* Orbital Ring 2 */}
          <div className="absolute -inset-8 border border-slate-200 rounded-[3rem] animate-[spin_6s_linear_infinite_reverse]" />
        </div>
      </div>

      {/* Text Indicator */}
      <div className="mt-12 text-center animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <h2 className="text-lg font-bold text-slate-900 font-display tracking-tight">GarunaCDX</h2>
        <div className="flex items-center gap-2 justify-center mt-2">
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{message}</p>
        </div>
      </div>

      {/* Branding Footer */}
      <div className="absolute bottom-12 left-0 right-0 text-center opacity-30">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Advanced Task Management</p>
      </div>
    </div>
  );
};
