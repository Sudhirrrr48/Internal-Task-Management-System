# Vercel Deployment Guide: GarunaCDX Task Manager

This guide walks you through the process of deploying your project to Vercel.

## 1. Framework Preset
When you import your project into Vercel, it will ask for a **Framework Preset**.
> [!IMPORTANT]
> **Select "Next.js"**. This is the standard preset for this project.

## 2. Environment Variables
Copy these from your `.env.local` into Vercel during setup:

| Variable Name | Description |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase Anonymous API Key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase Service Role Key |
| `NEXT_PUBLIC_SITE_URL` | Set this to your new Vercel URL (once deployed). |

## 3. Build & Output Settings
Since we modified the build directory to bypass the local OneDrive issue, ensure Vercel knows about the output folder:

- **Build Command**: `npm run build`
- **Output Directory**: `build` (Note: We changed this in `next.config.mjs` from the default `.next`).

## 4. Post-Deployment (Supabase)
Update your **Supabase Dashboard** -> **Authentication** -> **URL Configuration** with your new Vercel Site URL.
