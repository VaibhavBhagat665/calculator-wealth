"use client";

import React, { useRef, useEffect, useMemo } from "react";
import { useCalculatorStore } from "@/store/useCalculatorStore";
import { sankey, sankeyLinkHorizontal } from "d3-sankey";

/* ─── Types ─── */
interface NodeDatum {
    name: string;
    color: string;
    index?: number;
    x0?: number;
    x1?: number;
    y0?: number;
    y1?: number;
}

interface LinkDatum {
    source: number | NodeDatum;
    target: number | NodeDatum;
    value: number;
    width?: number;
    y0?: number;
    y1?: number;
}

/* ─── Constants ─── */
const PHASE_COLORS = {
    accumulation: "#2d63b0",
    corpus: "#224c87",
    goGo: "#224c87",
    slowGo: "#919090",
    noGo: "#da3832",
};

const LINK_COLORS = {
    toCorpus: "rgba(34, 76, 135, 0.35)",
    toGoGo: "rgba(34, 76, 135, 0.3)",
    toSlowGo: "rgba(145, 144, 144, 0.3)",
    toNoGo: "rgba(218, 56, 50, 0.3)",
};

/* ─── Currency format helper ─── */
function formatCr(value: number): string {
    if (value >= 10000000) return `${(value / 10000000).toFixed(1)} Cr`;
    if (value >= 100000) return `${(value / 100000).toFixed(1)} L`;
    return `${(value / 1000).toFixed(0)}K`;
}

/* ─── Component ─── */
export default function FlowViz() {
    const svgRef = useRef<SVGSVGElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const {
        totalRetirementCorpus,
        goGoCorpus,
        slowGoCorpus,
        noGoCorpus,
        goGo,
        slowGo,
        noGo,
        retirementAge,
        requiredMonthlySIP,
        yearsToRetirement,
    } = useCalculatorStore();

    const [hoveredLink, setHoveredLink] = React.useState<number | null>(null);
    const [dimensions, setDimensions] = React.useState({ width: 600, height: 500 });

    // Responsive sizing
    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const w = entry.contentRect.width;
                setDimensions({ width: Math.max(300, w), height: Math.max(400, w * 0.75) });
            }
        });

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    // Compute layout
    const { computedNodes, computedLinks } = useMemo(() => {
        const total = Math.max(totalRetirementCorpus, 1);
        const gogo = Math.max(goGoCorpus, 1);
        const slowgo = Math.max(slowGoCorpus, 1);
        const nogo = Math.max(noGoCorpus, 1);

        const nodes: NodeDatum[] = [
            { name: "Monthly SIP", color: PHASE_COLORS.accumulation },
            { name: "Retirement Corpus", color: PHASE_COLORS.corpus },
            { name: "Go-Go Phase", color: PHASE_COLORS.goGo },
            { name: "Slow-Go Phase", color: PHASE_COLORS.slowGo },
            { name: "No-Go Phase", color: PHASE_COLORS.noGo },
        ];

        const links: LinkDatum[] = [
            { source: 0, target: 1, value: total },
            { source: 1, target: 2, value: gogo },
            { source: 1, target: 3, value: slowgo },
            { source: 1, target: 4, value: nogo },
        ];

        const margin = { top: 20, right: 30, bottom: 20, left: 30 };
        const w = dimensions.width - margin.left - margin.right;
        const h = dimensions.height - margin.top - margin.bottom;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const generator = (sankey as any)()
            .nodeId((d: NodeDatum) => d.index)
            .nodeWidth(24)
            .nodePadding(40)
            .nodeAlign((node: NodeDatum) => {
                const idx = node.index ?? 0;
                if (idx === 0) return 0;
                if (idx === 1) return 1;
                return 2;
            })
            .extent([
                [margin.left, margin.top],
                [margin.left + w, margin.top + h],
            ]);

        const result = generator({
            nodes: nodes.map((d, i) => ({ ...d, index: i })),
            links: links.map((d) => ({ ...d })),
        });

        return {
            computedNodes: result.nodes as NodeDatum[],
            computedLinks: result.links as LinkDatum[],
        };
    }, [totalRetirementCorpus, goGoCorpus, slowGoCorpus, noGoCorpus, dimensions]);

    // Link path generator (untyped to avoid d3-sankey generic issues)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const linkPath = (sankeyLinkHorizontal as any)();

    // Node label info
    const nodeInfo: Record<number, string> = {
        0: `${formatCr(requiredMonthlySIP)}/mo \u00D7 ${yearsToRetirement} yrs`,
        1: formatCr(totalRetirementCorpus),
        2: `${formatCr(goGoCorpus)} \u00B7 ${goGo.duration} yrs`,
        3: `${formatCr(slowGoCorpus)} \u00B7 ${slowGo.duration} yrs`,
        4: `${formatCr(noGoCorpus)} \u00B7 ${noGo.duration} yrs`,
    };

    const linkLabels = [
        "Accumulation \u2192 Corpus",
        `Go-Go (Age ${retirementAge}\u2013${retirementAge + goGo.duration})`,
        `Slow-Go (Age ${retirementAge + goGo.duration}\u2013${retirementAge + goGo.duration + slowGo.duration})`,
        `No-Go (Age ${retirementAge + goGo.duration + slowGo.duration}\u2013${retirementAge + goGo.duration + slowGo.duration + noGo.duration})`,
    ];

    const linkColorArr = [
        LINK_COLORS.toCorpus,
        LINK_COLORS.toGoGo,
        LINK_COLORS.toSlowGo,
        LINK_COLORS.toNoGo,
    ];

    return (
        <div ref={containerRef} className="w-full">
            <svg
                ref={svgRef}
                width={dimensions.width}
                height={dimensions.height}
                viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
                role="img"
                aria-label={`Capital flow diagram showing ${formatCr(totalRetirementCorpus)} retirement corpus distributed across three retirement phases: Go-Go ${formatCr(goGoCorpus)}, Slow-Go ${formatCr(slowGoCorpus)}, No-Go ${formatCr(noGoCorpus)}`}
                className="mx-auto"
            >
                {/* Links */}
                <g>
                    {computedLinks.map((link, i) => {
                        const path = linkPath(link);
                        if (!path) return null;
                        const isHovered = hoveredLink === i;

                        return (
                            <g key={`link-${i}`}>
                                <path
                                    d={path}
                                    className="sankey-link"
                                    fill="none"
                                    stroke={linkColorArr[i]}
                                    strokeWidth={Math.max(4, link.width || 4)}
                                    strokeOpacity={isHovered ? 0.7 : 0.3}
                                    onMouseEnter={() => setHoveredLink(i)}
                                    onMouseLeave={() => setHoveredLink(null)}
                                    style={{ cursor: "default" }}
                                />
                                {isHovered && (
                                    <title>{linkLabels[i]}</title>
                                )}
                            </g>
                        );
                    })}
                </g>

                {/* Nodes */}
                <g>
                    {computedNodes.map((node, i) => {
                        const x0 = node.x0 ?? 0;
                        const x1 = node.x1 ?? 0;
                        const y0 = node.y0 ?? 0;
                        const y1 = node.y1 ?? 0;
                        const nw = x1 - x0;
                        const nh = y1 - y0;

                        return (
                            <g key={`node-${i}`}>
                                <rect
                                    x={x0}
                                    y={y0}
                                    width={nw}
                                    height={nh}
                                    rx={4}
                                    fill={node.color}
                                    style={{ cursor: "default" }}
                                />
                                <text
                                    x={i <= 1 ? x1 + 8 : x0 - 8}
                                    y={y0 + nh / 2 - 6}
                                    textAnchor={i <= 1 ? "start" : "end"}
                                    fill="#1a1a2e"
                                    fontSize={12}
                                    fontWeight={600}
                                    fontFamily="Inter, sans-serif"
                                >
                                    {node.name}
                                </text>
                                <text
                                    x={i <= 1 ? x1 + 8 : x0 - 8}
                                    y={y0 + nh / 2 + 10}
                                    textAnchor={i <= 1 ? "start" : "end"}
                                    fill="#919090"
                                    fontSize={11}
                                    fontFamily="Inter, sans-serif"
                                >
                                    {nodeInfo[i]}
                                </text>
                            </g>
                        );
                    })}
                </g>
            </svg>

            {/* Accessible screen reader summary */}
            <div className="sr-only" aria-live="polite" aria-atomic="true" aria-relevant="additions text">
                Retirement corpus of {formatCr(totalRetirementCorpus)} is distributed as follows:
                Go-Go phase receives {formatCr(goGoCorpus)} for {goGo.duration} years,
                Slow-Go phase receives {formatCr(slowGoCorpus)} for {slowGo.duration} years,
                No-Go phase receives {formatCr(noGoCorpus)} for {noGo.duration} years.
            </div>
        </div>
    );
}
