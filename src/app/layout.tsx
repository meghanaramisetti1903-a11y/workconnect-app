import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/app-provider";
import { Navbar } from "@/components/navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "WorkConnect — Fair Local Work & Transparent Wages",
  description:
    "Direct connections between adult daily-wage workers and verified local employers. Transparent wages, explainable job matching, payment confirmation, and safety support.",
  applicationName: "WorkConnect",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "WorkConnect",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#123e36" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1816" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground flex flex-col">
        <AppProvider>
          <Navbar />
          <main className="flex-1 pb-20 md:pb-8">{children}</main>
          <footer className="hidden md:block border-t border-border/60 bg-muted/30 py-6 text-center text-xs text-muted-foreground">
            WorkConnect · Direct Connections · Transparent Wages · Adult Worker Accounts Only (18+)
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
