import { DrupalClient } from "next-drupal";

/**
 * Drupal JSON:API client configured for headless data fetching.
 * Uses Next 15's `force-cache` for optimal SSR performance.
 */
export const drupal = new DrupalClient(
    process.env.NEXT_PUBLIC_DRUPAL_BASE_URL || "http://localhost:8080",
    {
        // No auth needed for public read-only calculator defaults
    }
);

/**
 * Default calculator assumptions — used as fallback when Drupal is unreachable.
 */
export interface CalculatorDefaults {
    currentAge: number;
    retirementAge: number;
    lifeExpectancy: number;
    monthlyExpenses: number;
    currentSavings: number;
    inflationRate: number;
    preRetirementReturn: number;
    postRetirementReturn: number;
    goGoDuration: number;
    goGoMultiplier: number;
    slowGoDuration: number;
    slowGoMultiplier: number;
    noGoDuration: number;
    noGoMultiplier: number;
}

export const FALLBACK_DEFAULTS: CalculatorDefaults = {
    currentAge: 30,
    retirementAge: 60,
    lifeExpectancy: 85,
    monthlyExpenses: 50000,
    currentSavings: 500000,
    inflationRate: 6,
    preRetirementReturn: 12,
    postRetirementReturn: 8,
    goGoDuration: 10,
    goGoMultiplier: 1.2,
    slowGoDuration: 10,
    slowGoMultiplier: 0.8,
    noGoDuration: 5,
    noGoMultiplier: 1.3,
};

/**
 * Fetch calculator defaults from Drupal JSON:API.
 * Falls back to hardcoded values if Drupal is unreachable.
 */
export async function fetchCalculatorDefaults(): Promise<CalculatorDefaults> {
    try {
        const baseUrl =
            process.env.NEXT_PUBLIC_DRUPAL_BASE_URL || "http://localhost:8080";
        const response = await fetch(
            `${baseUrl}/jsonapi/node/calculator_defaults?page[limit]=1`,
            {
                cache: "force-cache",
                headers: {
                    Accept: "application/vnd.api+json",
                },
            }
        );

        if (!response.ok) {
            console.warn(
                `Drupal API returned ${response.status}, using fallback defaults.`
            );
            return FALLBACK_DEFAULTS;
        }

        const json = await response.json();
        const attrs = json?.data?.[0]?.attributes;

        if (!attrs) {
            console.warn("No calculator_defaults node found, using fallback.");
            return FALLBACK_DEFAULTS;
        }

        return {
            currentAge: FALLBACK_DEFAULTS.currentAge,
            retirementAge: attrs.field_retirement_age ?? FALLBACK_DEFAULTS.retirementAge,
            lifeExpectancy: attrs.field_life_expectancy ?? FALLBACK_DEFAULTS.lifeExpectancy,
            monthlyExpenses: FALLBACK_DEFAULTS.monthlyExpenses,
            currentSavings: FALLBACK_DEFAULTS.currentSavings,
            inflationRate: attrs.field_inflation_rate ?? FALLBACK_DEFAULTS.inflationRate,
            preRetirementReturn:
                attrs.field_pre_retirement_return ?? FALLBACK_DEFAULTS.preRetirementReturn,
            postRetirementReturn:
                attrs.field_post_retirement_return ?? FALLBACK_DEFAULTS.postRetirementReturn,
            goGoDuration: attrs.field_go_go_duration ?? FALLBACK_DEFAULTS.goGoDuration,
            goGoMultiplier: attrs.field_go_go_multiplier ?? FALLBACK_DEFAULTS.goGoMultiplier,
            slowGoDuration: attrs.field_slow_go_duration ?? FALLBACK_DEFAULTS.slowGoDuration,
            slowGoMultiplier:
                attrs.field_slow_go_multiplier ?? FALLBACK_DEFAULTS.slowGoMultiplier,
            noGoDuration: attrs.field_no_go_duration ?? FALLBACK_DEFAULTS.noGoDuration,
            noGoMultiplier: attrs.field_no_go_multiplier ?? FALLBACK_DEFAULTS.noGoMultiplier,
        };
    } catch (error) {
        console.warn("Failed to connect to Drupal:", error);
        return FALLBACK_DEFAULTS;
    }
}
