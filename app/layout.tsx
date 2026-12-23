import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "中川塾 会員アプリ",
  description: "メルマガ・会員管理・個別チャットアプリ",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
