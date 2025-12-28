// @ts-nocheck
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { StrategyProviderWrapper } from '@/components/StrategyProviderWrapper';

export const metadata = {
  title: 'CandelView Pro',
  description: 'Multi-Timeframe Forex Chart Application',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <StrategyProviderWrapper>
          {children}
          <Toaster />
        </StrategyProviderWrapper>
      </body>
    </html>
  );
}
