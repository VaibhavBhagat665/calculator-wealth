import type { Metadata } from "next";
import { fetchCalculatorDefaults } from "@/lib/drupal";
import CalculatorUI from "@/components/CalculatorUI";

export const metadata: Metadata = {
  title: "Multi-Phase Retirement Planner | FinCal Innovation Hackathon",
  description:
    "Plan your retirement across three life phases — Go-Go, Slow-Go, and No-Go — with interactive sliders, multi-phase corpus calculations, and a capital flow Sankey diagram.",
  keywords: [
    "retirement calculator",
    "SIP calculator",
    "retirement corpus",
    "Go-Go Slow-Go No-Go",
    "financial planning",
  ],
};

/**
 * React Server Component — fetches defaults from Drupal JSON:API.
 * Falls back to hardcoded defaults if Drupal is unreachable.
 */
export default async function HomePage() {
  const defaults = await fetchCalculatorDefaults();

  return (
    <main>
      <CalculatorUI defaults={defaults} />
    </main>
  );
}
