import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { STORE_NAME } from "@/lib/store-config";

const display = Outfit({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: { default: STORE_NAME, template: `%s · ${STORE_NAME}` },
  description: `${STORE_NAME} — phones, laptops, audio and accessories`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
