import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Telugu } from "next/font/google";
import { MotionConfig } from "motion/react";
import { AppProvider } from "@/context/app-context";
import { AppShell } from "@/components/app-shell";
import { PwaRegister } from "@/components/pwa-register";
import { getSessionUser } from "@/lib/session";
import "./globals.css";

export const dynamic = "force-dynamic";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-telugu",
  display: "swap",
});

export const metadata: Metadata = {
  title: "UntilHired",
  description:
    "Private current affairs MCQ practice in Telugu and English for friends.",
  appleWebApp: {
    capable: true,
    title: "UntilHired",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialUser = await getSessionUser();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${notoSansTelugu.variable}`}
    >
      <body className="font-sans">
        <PwaRegister />
        <MotionConfig reducedMotion="user">
          <AppProvider initialUser={initialUser}>
            <AppShell>{children}</AppShell>
          </AppProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
