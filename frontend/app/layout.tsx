import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AvatarAI Portfolio",
  description: "Turn public LinkedIn profile data into a personal portfolio.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
