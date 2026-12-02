import type { Metadata, Viewport } from "next";
import "./globals.css";
import { cookies } from "next/headers";
import { dirFor } from "@/lib/i18n/dictionaries";
import { PwaRegister } from "@/components/common/pwa-register";

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Groundwork";
const tagline =
  process.env.NEXT_PUBLIC_APP_TAGLINE ??
  "Organize. Learn. Support one another.";

export const metadata: Metadata = {
  title: {
    default: appName,
    template: `%s · ${appName}`,
  },
  description: tagline,
  applicationName: appName,
  manifest: "/manifest.webmanifest",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://groundwork-two-lake.vercel.app",
  ),
  openGraph: {
    title: appName,
    description: tagline,
    type: "website",
    siteName: appName,
  },
  twitter: {
    card: "summary",
    title: appName,
    description: tagline,
  },
  appleWebApp: {
    capable: true,
    title: appName,
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const locale = cookieStore.get("gw_locale")?.value ?? "en";
  const dir = dirFor(locale);

  return (
    <html lang={locale} dir={dir} className="bg-black h-full antialiased">
      <body className="min-h-full min-h-dvh bg-black text-fg font-sans">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
