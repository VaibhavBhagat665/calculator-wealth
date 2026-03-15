import { create } from "zustand";
import type { CalculatorDefaults } from "@/lib/drupal";

/* ──────────────────────────────── Types ──────────────────────────────── */

export interface PhaseConfig {
    duration: number; // years
    multiplier: number; // expense multiplier (e.g., 1.2 = 120%)
}

export interface CalculatorState {
    // ─── Inputs ───
    currentAge: number;
    retirementAge: number;
    lifeExpectancy: number;
    monthlyExpenses: number;
    currentSavings: number;
    inflationRate: number; // percentage (e.g., 6 means 6%)
    preRetirementReturn: number; // percentage
    postRetirementReturn: number; // percentage

    // ─── Multi-Phase Config ───
    goGo: PhaseConfig;
    slowGo: PhaseConfig;
    noGo: PhaseConfig;

    // ─── Derived (computed) ───
    yearsToRetirement: number;
    inflatedAnnualExpenses: number;
    goGoCorpus: number;
    slowGoCorpus: number;
    noGoCorpus: number;
    totalRetirementCorpus: number;
    requiredMonthlySIP: number;
    futureValueOfCurrentSavings: number;
    gapToFund: number;

    // ─── Actions ───
    setField: (field: string, value: number) => void;
    setPhase: (
        phase: "goGo" | "slowGo" | "noGo",
        key: keyof PhaseConfig,
        value: number
    ) => void;
    initDefaults: (defaults: CalculatorDefaults) => void;
}

/* ──────────────────────────── Math Helpers ────────────────────────────── */

/**
 * Future Value of a lump sum
 * FV = PV × (1 + r)^n
 */
function futureValue(pv: number, annualRate: number, years: number): number {
    if (years <= 0) return pv;
    return pv * Math.pow(1 + annualRate / 100, years);
}

/**
 * Present Value of an Annuity (beginning of period)
 * Models a stream of annual withdrawals growing at inflation, discounted at return rate.
 *
 * PV = P × [(1 − ((1+g)/(1+r))^n) / (r − g)]    when r ≠ g
 * PV = P × n / (1 + r)                             when r ≈ g
 *
 * Where P = first year's withdrawal, g = inflation, r = post-retirement return
 */
function pvOfGrowingAnnuity(
    annualPayment: number,
    inflationPct: number,
    returnPct: number,
    years: number
): number {
    if (years <= 0 || annualPayment <= 0) return 0;

    const r = returnPct / 100;
    const g = inflationPct / 100;

    if (Math.abs(r - g) < 0.0001) {
        // r ≈ g edge case
        return (annualPayment * years) / (1 + r);
    }

    const ratio = (1 + g) / (1 + r);
    return (annualPayment * (1 - Math.pow(ratio, years))) / (r - g);
}

/**
 * Required Monthly SIP to reach a future value.
 * FV = SIP × [((1 + r)^n − 1) / r]
 * → SIP = FV × r / ((1 + r)^n − 1)
 *
 * r = monthly rate, n = total months
 */
function requiredSIP(
    target: number,
    annualReturnPct: number,
    years: number
): number {
    if (target <= 0 || years <= 0) return 0;

    const monthlyRate = annualReturnPct / 100 / 12;
    const months = years * 12;

    if (monthlyRate === 0) return target / months;

    const compoundFactor = Math.pow(1 + monthlyRate, months) - 1;
    return (target * monthlyRate) / compoundFactor;
}

/* ───────────────────────── Recalculate All ────────────────────────────── */

function recalculate(state: Omit<CalculatorState, "setField" | "setPhase" | "initDefaults">) {
    const yearsToRetirement = Math.max(0, state.retirementAge - state.currentAge);

    // Step 1: Inflate current annual expenses to retirement date
    const annualExpenses = state.monthlyExpenses * 12;
    const inflatedAnnualExpenses = futureValue(
        annualExpenses,
        state.inflationRate,
        yearsToRetirement
    );

    // Step 2: Calculate PV of each retirement phase (discounted to retirement date)
    // Go-Go phase starts at retirement
    const goGoAnnual = inflatedAnnualExpenses * state.goGo.multiplier;
    const goGoCorpus = pvOfGrowingAnnuity(
        goGoAnnual,
        state.inflationRate,
        state.postRetirementReturn,
        state.goGo.duration
    );

    // Slow-Go phase starts after Go-Go
    const slowGoStartExpenses = futureValue(
        goGoAnnual,
        state.inflationRate,
        state.goGo.duration
    );
    const slowGoAnnual =
        (slowGoStartExpenses / state.goGo.multiplier) * state.slowGo.multiplier;
    const slowGoCorpusFuture = pvOfGrowingAnnuity(
        slowGoAnnual,
        state.inflationRate,
        state.postRetirementReturn,
        state.slowGo.duration
    );
    // Discount Slow-Go corpus back to retirement date
    const slowGoCorpus =
        slowGoCorpusFuture / Math.pow(1 + state.postRetirementReturn / 100, state.goGo.duration);

    // No-Go phase starts after Slow-Go
    const noGoStartExpenses = futureValue(
        slowGoAnnual,
        state.inflationRate,
        state.slowGo.duration
    );
    const noGoAnnual =
        (noGoStartExpenses / state.slowGo.multiplier) * state.noGo.multiplier;
    const noGoCorpusFuture = pvOfGrowingAnnuity(
        noGoAnnual,
        state.inflationRate,
        state.postRetirementReturn,
        state.noGo.duration
    );
    // Discount No-Go corpus back to retirement date
    const noGoCorpus =
        noGoCorpusFuture /
        Math.pow(
            1 + state.postRetirementReturn / 100,
            state.goGo.duration + state.slowGo.duration
        );

    // Step 3: Total corpus needed at retirement
    const totalRetirementCorpus = goGoCorpus + slowGoCorpus + noGoCorpus;

    // Step 4: Future value of current savings at retirement
    const fvCurrentSavings = futureValue(
        state.currentSavings,
        state.preRetirementReturn,
        yearsToRetirement
    );

    // Step 5: Gap to fill via SIP
    const gapToFund = Math.max(0, totalRetirementCorpus - fvCurrentSavings);

    // Step 6: Required monthly SIP
    const monthlySIP = requiredSIP(
        gapToFund,
        state.preRetirementReturn,
        yearsToRetirement
    );

    return {
        yearsToRetirement,
        inflatedAnnualExpenses,
        goGoCorpus,
        slowGoCorpus,
        noGoCorpus,
        totalRetirementCorpus,
        futureValueOfCurrentSavings: fvCurrentSavings,
        gapToFund,
        requiredMonthlySIP: monthlySIP,
    };
}

/* ───────────────────────── Zustand Store ──────────────────────────────── */

const defaultState = {
    currentAge: 30,
    retirementAge: 60,
    lifeExpectancy: 85,
    monthlyExpenses: 50000,
    currentSavings: 500000,
    inflationRate: 6,
    preRetirementReturn: 12,
    postRetirementReturn: 8,
    goGo: { duration: 10, multiplier: 1.2 },
    slowGo: { duration: 10, multiplier: 0.8 },
    noGo: { duration: 5, multiplier: 1.3 },
};

const initialDerived = recalculate({
    ...defaultState,
    yearsToRetirement: 0,
    inflatedAnnualExpenses: 0,
    goGoCorpus: 0,
    slowGoCorpus: 0,
    noGoCorpus: 0,
    totalRetirementCorpus: 0,
    requiredMonthlySIP: 0,
    futureValueOfCurrentSavings: 0,
    gapToFund: 0,
});

export const useCalculatorStore = create<CalculatorState>((set) => ({
    ...defaultState,
    ...initialDerived,

    setField: (field: string, value: number) =>
        set((state) => {
            const updated = { ...state, [field]: value };
            return { ...updated, ...recalculate(updated) };
        }),

    setPhase: (
        phase: "goGo" | "slowGo" | "noGo",
        key: keyof PhaseConfig,
        value: number
    ) =>
        set((state) => {
            const updated = {
                ...state,
                [phase]: { ...state[phase], [key]: value },
            };
            return { ...updated, ...recalculate(updated) };
        }),

    initDefaults: (defaults: CalculatorDefaults) =>
        set((state) => {
            const updated = {
                ...state,
                currentAge: defaults.currentAge,
                retirementAge: defaults.retirementAge,
                lifeExpectancy: defaults.lifeExpectancy,
                monthlyExpenses: defaults.monthlyExpenses,
                currentSavings: defaults.currentSavings,
                inflationRate: defaults.inflationRate,
                preRetirementReturn: defaults.preRetirementReturn,
                postRetirementReturn: defaults.postRetirementReturn,
                goGo: {
                    duration: defaults.goGoDuration,
                    multiplier: defaults.goGoMultiplier,
                },
                slowGo: {
                    duration: defaults.slowGoDuration,
                    multiplier: defaults.slowGoMultiplier,
                },
                noGo: {
                    duration: defaults.noGoDuration,
                    multiplier: defaults.noGoMultiplier,
                },
            };
            return { ...updated, ...recalculate(updated) };
        }),
}));
