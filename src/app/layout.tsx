import type { Metadata } from "next";
import { BarberPulseProvider as SolahOneProvider } from "@/context/BarberPulseContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "SolahOne – Smart Operations, Loyalty & Automated Hub",
  description:
    "SolahOne: Sistem Manajemen Pelanggan dan Media Sosial — Smart Operations, Loyalty & Automated Hub — One Next Experience.",
  metadataBase: new URL("https://solahone.app"),
  openGraph: {
    title: "SolahOne – One Next Experience",
    description:
      "Smart Operations, Loyalty & Automated Hub untuk Barbershop, Salon, Carwash & Bengkel.",
    url: "https://solahone.app",
    siteName: "SolahOne",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SolahOne",
    description: "Smart Operations, Loyalty & Automated Hub — One Next Experience",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#F8F7F4] font-sans text-[#18181B]">
        <SolahOneProvider>{children}</SolahOneProvider>
      </body>
    </html>
  );
}

