import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mess Menu",
  description: "Browse, manage, and export mess menus."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
