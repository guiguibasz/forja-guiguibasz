import type { Metadata, Viewport } from "next";
import "./globals.css";
import { WorkoutStoreProvider } from "@/context/WorkoutStoreContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Forja · Treino & Evolução",
  description:
    "Seu plano de treino, registro rápido na academia, gráficos de evolução e sincronização com Google Sheets e Instinct.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Treino",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="min-h-dvh bg-zinc-950 text-zinc-100 antialiased selection:bg-emerald-500/30">
        <WorkoutStoreProvider>
          <AppShell>{children}</AppShell>
        </WorkoutStoreProvider>
      </body>
    </html>
  );
}
