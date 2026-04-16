'use client';

import React, { useState, useRef } from 'react';
import { 
  User, 
  Settings as SettingsIcon, 
  Camera, 
  Check, 
  Upload, 
  Loader2, 
  Image as ImageIcon,
  CheckCircle2,
  Trash2,
  Mail,
  Shield,
} from 'lucide-react';
import { useUserRole } from '@/context/RoleContext';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { toast } from 'sonner';

// 25 Predefined seeds for a diverse avatar gallery
const GALLERY_SEEDS = [
  'Liam', 'Mia', 'Noah', 'Ava', 'Oliver', 
  'Sophia', 'Elijah', 'Isabella', 'James', 'Charlotte',
  'William', 'Amelia', 'Benjamin', 'Evelyn', 'Lucas',
  'Abigail', 'Henry', 'Harper', 'Alexander', 'Emily',
  'Sebastian', 'Elizabeth', 'Jack', 'Sofia', 'Levi'
];

export default function SettingsPage() {
  const { user, isAdmin, isManager, setCurrentUser } = useUserRole();
  const [fullName, setFullName] = useState(user?.name || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentAvatar = user?.avatar || '';

  // ─── Actions ───

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsUpdating(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim() })
        .eq('id', user.id);

      if (error) throw error;

      // Update local state
      setCurrentUser({ ...user, name: fullName.trim() });
      toast.success('Profile updated successfully');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSelectAvatar = async (seed: string) => {
    if (!user) return;
    const newAvatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: newAvatarUrl })
        .eq('id', user.id);

      if (error) throw error;

      setCurrentUser({ ...user, avatar: newAvatarUrl });
      toast.success('Avatar updated!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to change avatar');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG, etc.)');
      return;
    }

    // Validate size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    setIsUploading(true);
    setUploadProgress(10); // Start progress

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      // 1. Upload to Supabase Storage
      const { error: uploadError, data } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { cacheControl: '3600', upsert: true });

      if (uploadError) throw uploadError;

      // 2. Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // 3. Update Profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (profileError) throw profileError;

      // 4. Update local state
      setCurrentUser({ ...user, avatar: publicUrl });
      toast.success('Custom profile picture saved!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to upload image');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-10 space-y-10 animate-in fade-in duration-500 pb-20">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-[0.2em] mb-2">
            <SettingsIcon className="w-3.5 h-3.5" />
            System Preferences
          </div>
          <h1 className="text-4xl font-bold text-slate-900 font-display tracking-tight">Account Settings</h1>
          <p className="text-slate-500 font-medium">Manage your personal identity and system preferences</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* ── Left Column: Profile Card ── */}
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden relative group">
            <div className="h-32 bg-primary relative overflow-hidden">
               <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.2),transparent)]" />
            </div>
            <div className="px-8 pb-8 text-center">
              <div className="relative -mt-16 mb-6 inline-block">
                <div className="w-32 h-32 rounded-[2.5rem] bg-white border-8 border-white shadow-2xl overflow-hidden relative">
                  <img 
                    src={currentAvatar} 
                    alt="Current Avatar" 
                    className="w-full h-full object-cover"
                  />
                  {isUploading && (
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center">
                      <Loader2 className="w-8 h-8 text-white animate-spin" />
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-1 right-1 p-2.5 bg-primary text-white rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all border-4 border-white"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                  accept="image/*"
                />
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mb-1">{user?.name}</h2>
              <div className="flex items-center justify-center gap-2">
                <span className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                  isAdmin ? "bg-primary/10 text-primary" : 
                  isManager ? "bg-amber-100 text-amber-600" : "bg-emerald-50 text-emerald-600"
                )}>
                  {user?.role}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-400 text-xs font-medium">{user?.email}</span>
              </div>

              <div className="mt-8 pt-8 border-t border-slate-50 space-y-4">
                 <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                       <Mail className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Primary Email</p>
                        <p className="text-sm font-semibold text-slate-700">{user?.email}</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                       <Shield className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Current Access</p>
                        <p className="text-sm font-semibold text-slate-700">{user?.role} Permissions</p>
                    </div>
                 </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Column: Configuration ── */}
        <div className="lg:col-span-2 space-y-10">
          
          {/* Avatar Gallery Section */}
          <section className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-50 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Avatar Gallery</h3>
              </div>
              <p className="text-xs text-slate-400 font-medium">Choose from 25 premium presets</p>
            </div>
            
            <div className="p-8">
              <div className="grid grid-cols-5 sm:grid-cols-5 md:grid-cols-5 lg:grid-cols-5 gap-4">
                {GALLERY_SEEDS.map((seed) => {
                  const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
                  const isSelected = currentAvatar === avatarUrl;

                  return (
                    <button
                      key={seed}
                      onClick={() => handleSelectAvatar(seed)}
                      className={cn(
                        "relative aspect-square rounded-2xl overflow-hidden transition-all hover:scale-105 active:scale-95 group",
                        isSelected ? "ring-4 ring-primary ring-offset-2" : "hover:ring-2 hover:ring-slate-200"
                      )}
                    >
                      <img 
                        src={avatarUrl} 
                        alt={seed} 
                        className="w-full h-full object-cover transition-transform group-hover:scale-110"
                      />
                      {isSelected && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <CheckCircle2 className="w-6 h-6 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-10 p-6 bg-slate-50 rounded-[2rem] border border-slate-100 flex flex-col items-center text-center gap-4">
                 <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg text-slate-300">
                    <Upload className="w-6 h-6" />
                 </div>
                 <div className="space-y-1">
                    <h4 className="font-bold text-slate-900">Prefer a personal photo?</h4>
                    <p className="text-sm text-slate-500">Upload any custom image from your device</p>
                 </div>
                 <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-all flex items-center gap-2"
                >
                  Browse Files
                 </button>
              </div>
            </div>
          </section>

          {/* Profile Configuration */}
          <section className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-50 overflow-hidden">
             <div className="px-8 py-6 border-b border-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                    <User className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Personal Information</h3>
                </div>
              </div>
              <form onSubmit={handleUpdateProfile} className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Full Identity Name</label>
                      <input 
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium text-slate-700"
                        placeholder="Your full name"
                      />
                   </div>
                   <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                      <input 
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className="w-full px-5 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl text-slate-400 cursor-not-allowed font-medium"
                      />
                   </div>
                </div>
                
                <div className="flex justify-end pt-4">
                  <button 
                    type="submit"
                    disabled={isUpdating || fullName.trim() === user?.name}
                    className="px-10 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20 flex items-center gap-2 disabled:opacity-50 disabled:grayscale"
                  >
                    {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Save Changes
                  </button>
                </div>
              </form>
          </section>

        </div>
      </div>
    </div>
  );
}
