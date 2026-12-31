import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "@workspace/ui/globals.css";
import { ThemeProvider } from "@workspace/app/components/theme-provider";
import { loadLanguage } from "@workspace/app/lib/language";
import { Toaster } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import { LanguageProvider, readerOf } from "@workspace/ui/lib/language/server";
import { cn } from "@workspace/ui/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export async function generateMetadata(): Promise<Metadata> {
  await loadLanguage();
  return {
    title: { default: "Mizan", template: "%s | Mizan" },
    description: t("A profit decision platform for retailers"),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const reader = readerOf(await loadLanguage());
  return (
    <html
      lang={reader.language}
      suppressHydrationWarning
      // Room for the demo bar, so it never covers what the keyboard moves to.
      className={cn("scroll-pt-24 antialiased", fontMono.variable, "font-sans", geist.variable)}
    >
      <body>
        <ThemeProvider>
          <LanguageProvider {...reader}>
            <Toaster>{children}</Toaster>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
