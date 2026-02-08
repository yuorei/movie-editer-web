import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Movie Editor",
  description: "ブラウザベースの動画編集ソフト",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
