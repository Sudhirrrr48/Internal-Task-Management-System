import type { Metadata } from "next";
import { Providers } from "@/providers";
import "@/index.css";

export const metadata: Metadata = {
  title: "GarunaCDX - Internal Task Execution System",
  description: "A fast, simple, and reliable internal task management system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen gradient-bg">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
