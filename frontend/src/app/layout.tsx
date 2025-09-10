import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forsate - Jordan Opportunity Platform",
  description: "Your dreams within reach. Licensed, secure, and trusted opportunity platform in Jordan.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
