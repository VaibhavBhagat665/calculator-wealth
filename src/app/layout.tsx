import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Multi-Phase Retirement Planner | FinCal Innovation Hackathon",
  description:
    "A narrative-driven, multi-phase retirement planning calculator with interactive Sankey flow visualization.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex flex-col">
        {/* Main content */}
        <div className="flex-1">{children}</div>

        {/* ─── Mandatory Disclaimer (permanently affixed) ─── */}
        <footer className="disclaimer-bar px-4 py-3 text-center" role="contentinfo">
          <p>
            This tool has been designed for information purposes only. Actual
            results may vary depending on various factors involved in capital
            market. Investor should not consider above as a recommendation for
            any schemes of HDFC Mutual Fund. Past performance may or may not be
            sustained in future and is not a guarantee of any future returns.
          </p>
        </footer>
      </body>
    </html>
  );
}
