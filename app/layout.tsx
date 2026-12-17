import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "メールマガジンアプリ",
  description: "メルマガ・会員管理・個別チャットアプリ",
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
