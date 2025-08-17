import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "../components/web3/providers/Providers";
import { Crypto40Provider } from "../contexts/crypto40Context";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Crypto40 App",
  description: "A Next.js application for Crypto40",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <Crypto40Provider>{children}</Crypto40Provider>
        </Providers>
      </body>
    </html>
  );
}
