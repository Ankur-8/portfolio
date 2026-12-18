import type { Metadata, Viewport } from "next";
import { Courier_Prime, Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

// A soft, slightly old-fashioned serif for headings, and a typewriter face for
// the small print on signs and labels.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const courier = Courier_Prime({
  variable: "--font-courier",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Ankur Bhardwaj | Software Engineer",
  description:
    "Portfolio of Ankur Bhardwaj, a software engineer building full-stack and AI-powered applications.",
};

export const viewport: Viewport = {
  themeColor: "#a9d3ea",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${fraunces.variable} ${courier.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
