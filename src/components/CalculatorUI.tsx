"use client";

import React, { useEffect, useCallback, useRef, useState } from "react";
import { useCalculatorStore } from "@/store/useCalculatorStore";
import type { CalculatorDefaults } from "@/lib/drupal";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import FlowViz from "@/components/FlowViz";

/* ─── Unicode Math Symbols for Screen Reader Compliance ─── */
const MINUS = "\u2212"; // −
const TIMES = "\u00D7"; // ×
const EQUALS = "\u003D"; // =

/* ─── Currency Formatter (INR, no currency icon per compliance) ─── */
function formatINR(value: number): string {
    if (value >= 10000000) {
        return `${(value / 10000000).toFixed(2)} Cr`;
    }
    if (value >= 100000) {
        return `${(value / 100000).toFixed(2)} L`;
    }
    return new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0,
    }).format(value);
}

/* ─── Slider Field Component ─── */
interface SliderFieldProps {
    id: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit?: string;
    onChange: (value: number) => void;
    description?: string;
    formatValue?: (v: number) => string;
}

function SliderField({
    id,
    label,
    value,
    min,
    max,
    step,
    unit = "",
    onChange,
    description,
    formatValue,
}: SliderFieldProps) {
    const displayValue = formatValue ? formatValue(value) : `${value}`;
    const [animating, setAnimating] = useState(false);
    const timeoutRef = useRef<NodeJS.Timeout>();

    const handleChange = useCallback(
        (vals: number[]) => {
            onChange(vals[0]);
            setAnimating(true);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            timeoutRef.current = setTimeout(() => setAnimating(false), 300);
        },
        [onChange]
    );

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <Label htmlFor={id} className="text-sm font-medium text-slate-700">
                    {label}
                </Label>
                <div
                    aria-live="polite"
                    aria-atomic="true"
                    aria-relevant="additions text"
                    className={`text-sm font-semibold text-brand-blue tabular-nums ${animating ? "value-animate" : ""}`}
                >
                    {displayValue}
                    {unit && <span className="text-brand-grey ml-1 font-normal">{unit}</span>}
                </div>
            </div>
            {description && (
                <p className="text-xs text-muted-foreground">{description}</p>
            )}
            <Slider
                id={id}
                min={min}
                max={max}
                step={step}
                value={[value]}
                onValueChange={handleChange}
                aria-label={label}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuenow={value}
                aria-valuetext={`${displayValue}${unit}`}
            />
            <div className="flex justify-between text-[10px] text-brand-grey">
                <span>{formatValue ? formatValue(min) : min}{unit}</span>
                <span>{formatValue ? formatValue(max) : max}{unit}</span>
            </div>
        </div>
    );
}

/* ─── Phase Config Card ─── */
interface PhaseCardProps {
    phase: "goGo" | "slowGo" | "noGo";
    title: string;
    subtitle: string;
    badgeClass: string;
    ageRange: string;
    icon: string;
}

function PhaseCard({ phase, title, subtitle, badgeClass, ageRange, icon }: PhaseCardProps) {
    const store = useCalculatorStore();
    const config = store[phase];

    return (
        <Card className="border-0 shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                    <span
                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${badgeClass}`}
                        aria-hidden="true"
                    >
                        {icon}
                    </span>
                    <div>
                        <CardTitle className="text-base">{title}</CardTitle>
                        <CardDescription>{subtitle}</CardDescription>
                    </div>
                </div>
                <span className="text-xs text-brand-grey mt-1 block">{ageRange}</span>
            </CardHeader>
            <CardContent className="space-y-4">
                <SliderField
                    id={`${phase}-duration`}
                    label="Duration"
                    value={config.duration}
                    min={1}
                    max={20}
                    step={1}
                    unit=" yrs"
                    onChange={(v) => store.setPhase(phase, "duration", v)}
                />
                <SliderField
                    id={`${phase}-multiplier`}
                    label={`Expense Factor (${TIMES})`}
                    value={config.multiplier}
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    unit={TIMES}
                    onChange={(v) => store.setPhase(phase, "multiplier", v)}
                    formatValue={(v) => v.toFixed(2)}
                    description={
                        config.multiplier > 1
                            ? `${((config.multiplier - 1) * 100).toFixed(0)}% more than baseline`
                            : config.multiplier < 1
                                ? `${((1 - config.multiplier) * 100).toFixed(0)}% less than baseline`
                                : "Same as baseline"
                    }
                />
                {/* Live region for phase corpus */}
                <div
                    aria-live="polite"
                    aria-atomic="true"
                    aria-relevant="additions text"
                    className="mt-3 p-3 rounded-lg bg-muted"
                >
                    <p className="text-xs text-muted-foreground">Corpus needed for this phase</p>
                    <p className="text-lg font-bold text-foreground tabular-nums">
                        {formatINR(
                            phase === "goGo"
                                ? store.goGoCorpus
                                : phase === "slowGo"
                                    ? store.slowGoCorpus
                                    : store.noGoCorpus
                        )}
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}

/* ─── Result Stat Card ─── */
function ResultStat({
    label,
    value,
    subtitle,
    highlight = false,
}: {
    label: string;
    value: string;
    subtitle?: string;
    highlight?: boolean;
}) {
    return (
        <div
            className={`p-5 rounded-xl ${highlight ? "result-gradient text-white" : "bg-white border border-slate-200"}`}
        >
            <p
                className={`text-xs font-medium mb-1 ${highlight ? "text-blue-200" : "text-muted-foreground"}`}
            >
                {label}
            </p>
            <div
                aria-live="polite"
                aria-atomic="true"
                aria-relevant="additions text"
            >
                <p className={`text-2xl font-bold tabular-nums ${highlight ? "text-white" : "text-brand-blue"}`}>
                    {value}
                </p>
            </div>
            {subtitle && (
                <p className={`text-xs mt-1 ${highlight ? "text-blue-200" : "text-muted-foreground"}`}>
                    {subtitle}
                </p>
            )}
        </div>
    );
}

/* ─── Main Calculator UI ─── */
interface CalculatorUIProps {
    defaults: CalculatorDefaults;
}

export default function CalculatorUI({ defaults }: CalculatorUIProps) {
    const store = useCalculatorStore();
    const initialized = useRef(false);

    useEffect(() => {
        if (!initialized.current) {
            store.initDefaults(defaults);
            initialized.current = true;
        }
    }, [defaults, store]);

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
            {/* ─── Header ─── */}
            <header className="text-center space-y-3">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-blue/10 text-brand-blue text-sm font-medium">
                    <span aria-hidden="true">◆</span>
                    Multi-Phase Retirement Planner
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
                    Plan Your Retirement Journey
                </h1>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                    Model three distinct life phases {MINUS} active years, transition, and later life {MINUS} to
                    build a comprehensive retirement strategy tailored to your lifestyle.
                </p>
            </header>

            {/* ─── Section 1: Your Story ─── */}
            <section aria-labelledby="your-story-heading">
                <h2 id="your-story-heading" className="text-xl font-semibold text-foreground mb-5 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-brand-blue/10 flex items-center justify-center text-brand-blue text-sm" aria-hidden="true">1</span>
                    Your Story
                </h2>
                <Card className="border-0 shadow-md">
                    <CardContent className="pt-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                            <SliderField
                                id="current-age"
                                label="Current Age"
                                value={store.currentAge}
                                min={18}
                                max={70}
                                step={1}
                                unit=" yrs"
                                onChange={(v) => store.setField("currentAge", v)}
                            />
                            <SliderField
                                id="retirement-age"
                                label="Retirement Age"
                                value={store.retirementAge}
                                min={Math.max(store.currentAge + 1, 40)}
                                max={75}
                                step={1}
                                unit=" yrs"
                                onChange={(v) => store.setField("retirementAge", v)}
                            />
                            <SliderField
                                id="monthly-expenses"
                                label="Monthly Expenses"
                                value={store.monthlyExpenses}
                                min={10000}
                                max={500000}
                                step={5000}
                                onChange={(v) => store.setField("monthlyExpenses", v)}
                                formatValue={formatINR}
                            />
                            <SliderField
                                id="current-savings"
                                label="Current Savings"
                                value={store.currentSavings}
                                min={0}
                                max={10000000}
                                step={50000}
                                onChange={(v) => store.setField("currentSavings", v)}
                                formatValue={formatINR}
                            />
                            <SliderField
                                id="inflation-rate"
                                label="Expected Inflation Rate"
                                value={store.inflationRate}
                                min={2}
                                max={12}
                                step={0.5}
                                unit="%"
                                onChange={(v) => store.setField("inflationRate", v)}
                            />
                            <SliderField
                                id="pre-retirement-return"
                                label="Pre-Retirement Return"
                                value={store.preRetirementReturn}
                                min={4}
                                max={18}
                                step={0.5}
                                unit="%"
                                onChange={(v) => store.setField("preRetirementReturn", v)}
                            />
                            <SliderField
                                id="post-retirement-return"
                                label="Post-Retirement Return"
                                value={store.postRetirementReturn}
                                min={2}
                                max={14}
                                step={0.5}
                                unit="%"
                                onChange={(v) => store.setField("postRetirementReturn", v)}
                            />
                        </div>
                    </CardContent>
                </Card>
            </section>

            {/* ─── Section 2: Retirement Phases ─── */}
            <section aria-labelledby="phases-heading">
                <h2 id="phases-heading" className="text-xl font-semibold text-foreground mb-2 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-brand-blue/10 flex items-center justify-center text-brand-blue text-sm" aria-hidden="true">2</span>
                    Your Retirement Phases
                </h2>
                <p className="text-muted-foreground mb-5 text-sm">
                    Retirement isn&apos;t one-size-fits-all. Adjust each phase to reflect your expected
                    lifestyle and spending patterns.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <PhaseCard
                        phase="goGo"
                        title="Go-Go Phase"
                        subtitle="Active & adventurous years"
                        badgeClass="phase-badge-gogo"
                        ageRange={`Age ${store.retirementAge} ${MINUS} ${store.retirementAge + store.goGo.duration}`}
                        icon="✦"
                    />
                    <PhaseCard
                        phase="slowGo"
                        title="Slow-Go Phase"
                        subtitle="Gradually slowing down"
                        badgeClass="phase-badge-slowgo"
                        ageRange={`Age ${store.retirementAge + store.goGo.duration} ${MINUS} ${store.retirementAge + store.goGo.duration + store.slowGo.duration}`}
                        icon="◈"
                    />
                    <PhaseCard
                        phase="noGo"
                        title="No-Go Phase"
                        subtitle="Healthcare & essential needs"
                        badgeClass="phase-badge-nogo"
                        ageRange={`Age ${store.retirementAge + store.goGo.duration + store.slowGo.duration} ${MINUS} ${store.retirementAge + store.goGo.duration + store.slowGo.duration + store.noGo.duration}`}
                        icon="✚"
                    />
                </div>
            </section>

            {/* ─── Section 3: Your Plan (Results) ─── */}
            <section aria-labelledby="plan-heading">
                <h2 id="plan-heading" className="text-xl font-semibold text-foreground mb-5 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-brand-blue/10 flex items-center justify-center text-brand-blue text-sm" aria-hidden="true">3</span>
                    Your Plan
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <ResultStat
                        label="Total Retirement Corpus"
                        value={formatINR(store.totalRetirementCorpus)}
                        subtitle={`Needed at age ${store.retirementAge}`}
                        highlight
                    />
                    <ResultStat
                        label="Your Savings Will Grow To"
                        value={formatINR(store.futureValueOfCurrentSavings)}
                        subtitle={`By age ${store.retirementAge}`}
                    />
                    <ResultStat
                        label="Gap to Fund"
                        value={formatINR(store.gapToFund)}
                        subtitle={`Total ${MINUS} Future Savings`}
                    />
                    <ResultStat
                        label="Required Monthly SIP"
                        value={formatINR(store.requiredMonthlySIP)}
                        subtitle={`For ${store.yearsToRetirement} years`}
                        highlight
                    />
                </div>

                {/* ─── Inflated Expenses Detail ─── */}
                <Card className="border-0 shadow-md mb-8">
                    <CardContent className="pt-6">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                            <div className="flex-1">
                                <p className="text-xs text-muted-foreground mb-1">
                                    Today&apos;s Annual Expenses
                                </p>
                                <div aria-live="polite" aria-atomic="true" aria-relevant="additions text">
                                    <p className="text-xl font-bold text-foreground tabular-nums">
                                        {formatINR(store.monthlyExpenses * 12)}
                                    </p>
                                </div>
                            </div>
                            <div className="text-xl text-brand-grey" aria-hidden="true">→</div>
                            <div className="flex-1">
                                <p className="text-xs text-muted-foreground mb-1">
                                    Inflated Annual Expenses at Retirement
                                </p>
                                <div aria-live="polite" aria-atomic="true" aria-relevant="additions text">
                                    <p className="text-xl font-bold text-brand-red tabular-nums">
                                        {formatINR(store.inflatedAnnualExpenses)}
                                    </p>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    After {store.yearsToRetirement} years at {store.inflationRate}% inflation
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* ─── Capital Flow Visualization ─── */}
                <Card className="border-0 shadow-md">
                    <CardHeader>
                        <CardTitle className="text-lg">Capital Flow</CardTitle>
                        <CardDescription>
                            How your retirement corpus flows into each life phase
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FlowViz />
                    </CardContent>
                </Card>
            </section>
        </div>
    );
}
