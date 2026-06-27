import React, { useState, useRef, useCallback, useEffect } from "react";

export type TrafficPoint = {
  date: string;
  visitors: number;
  pageviews: number;
  revenue?: number;
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function smoothPath(points: { x: number; y: number }[], yMin?: number, yMax?: number) {
  if (points.length < 2) return "";
  const t = 0.38;
  const clampY = (y: number) => {
    let v = y;
    if (yMin !== undefined) v = Math.max(v, yMin);
    if (yMax !== undefined) v = Math.min(v, yMax);
    return v;
  };
  let d = `M${points[0].x},${clampY(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    const cp1x = p1.x + (p2.x - p0.x) * t;
    const cp1y = clampY(p1.y + (p2.y - p0.y) * t);
    const cp2x = p2.x - (p3.x - p1.x) * t;
    const cp2y = clampY(p2.y - (p3.y - p1.y) * t);
    d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${clampY(p2.y)}`;
  }
  return d;
}

function niceTicks(maxValue: number, count = 5): { ticks: number[]; max: number } {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return { ticks: [0, 1, 2, 3, 4], max: 4 };
  const rough = maxValue / count;
  const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / pow10;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * pow10;
  const max = Math.ceil(maxValue / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step / 2; v += step) ticks.push(Number(v.toFixed(10)));
  return { ticks, max };
}

function formatTickShort(v: number): string {
  if (v >= 1000000) return `${(v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1)}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return String(v);
}

function formatAxisLabel(date: string, total: number): string {
  const hourly = /^[A-Za-z]{3}\s+\d{1,2}\s+(\d{1,2}):(\d{2})$/.exec(date);
  if (hourly) {
    const h = Number(hourly[1]);
    const ampm = h < 12 ? "am" : "pm";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}${ampm}`;
  }
  const hourOnly = /^(\d{1,2}):(\d{2})$/.exec(date);
  if (hourOnly) {
    const h = Number(hourOnly[1]);
    const ampm = h < 12 ? "am" : "pm";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}${ampm}`;
  }
  const parts = date.split(" ");
  if (parts.length === 2 && /^\d+$/.test(parts[1])) {
    return total <= 14 ? date : parts[1];
  }
  return date;
}

// ── Animation hooks ───────────────────────────────────────────────────────────

function useAnimatedNumber(target: number, duration = 450): number {
  const [val, setVal] = useState(target);
  const displayRef = useRef(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = displayRef.current;
    if (from === target) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const startedAt = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / duration);
      const v = from + (target - from) * ease(t);
      displayRef.current = v;
      setVal(v);
      if (t < 1) rafRef.current = requestAnimationFrame(step);
      else rafRef.current = null;
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [target, duration]);

  return val;
}

function useResampledMorph(data: TrafficPoint[], duration = 480): TrafficPoint[] {
  const [displayed, setDisplayed] = useState<TrafficPoint[]>(data);
  const prevRef = useRef<TrafficPoint[]>(data);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = prevRef.current;
    const to = data;

    if (from.length === 0) { prevRef.current = to; setDisplayed(to); return; }

    const resample = (src: TrafficPoint[], n: number): TrafficPoint[] =>
      Array.from({ length: n }, (_, i) => {
        const t = n <= 1 ? 0 : i / (n - 1);
        const srcF = t * (src.length - 1);
        const lo = Math.floor(srcF);
        const hi = Math.min(lo + 1, src.length - 1);
        const f = srcF - lo;
        return {
          date: to[i]?.date ?? src[lo].date,
          visitors: src[lo].visitors + (src[hi].visitors - src[lo].visitors) * f,
          pageviews: src[lo].pageviews + (src[hi].pageviews - src[lo].pageviews) * f,
          revenue:
            src[lo].revenue !== undefined || src[hi].revenue !== undefined
              ? (src[lo].revenue ?? 0) + ((src[hi].revenue ?? 0) - (src[lo].revenue ?? 0)) * f
              : undefined,
        };
      });

    const fromResampled = resample(from, to.length);
    prevRef.current = to;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const startedAt = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / duration);
      const e = ease(t);
      setDisplayed(
        fromResampled.map((f, i) => ({
          date: to[i].date,
          visitors: f.visitors + (to[i].visitors - f.visitors) * e,
          pageviews: f.pageviews + (to[i].pageviews - f.pageviews) * e,
          revenue:
            f.revenue !== undefined || to[i].revenue !== undefined
              ? (f.revenue ?? 0) + ((to[i].revenue ?? 0) - (f.revenue ?? 0)) * e
              : undefined,
        })),
      );
      if (t < 1) rafRef.current = requestAnimationFrame(step);
      else rafRef.current = null;
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [data, duration]);

  return displayed;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function SVGGraph({
  data,
  animKey,
  granularity,
  showRevenueAxis,
}: {
  data: TrafficPoint[];
  animKey: number;
  granularity: "hour" | "day";
  showRevenueAxis: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const displayedData = useResampledMorph(data, 480);

  const W = 1280;
  const H = 360;
  void showRevenueAxis;
  const hasNewSignups = data.some((d) => ((d as { newSignups?: number }).newSignups ?? 0) > 0);
  const PAD = { top: 24, right: 24, bottom: 48, left: 44 };
  const n = displayedData.length;
  const spanN = Math.max(n, 1);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const baseline = PAD.top + innerH;

  const targetMaxV = Math.max(1, ...data.map((d) => d.visitors));
  const vAxis = niceTicks(targetMaxV, 5);

  const animatedVMax = useAnimatedNumber(vAxis.max, 450);

  const xScale = useCallback(
    (i: number) => PAD.left + (n <= 1 ? innerW / 2 : (i / (spanN - 1)) * innerW),
    [n, spanN, innerW, PAD.left],
  );
  const yScaleV = (v: number) => PAD.top + innerH - (v / animatedVMax) * innerH;

  const ptsV = displayedData.map((d, i) => ({ x: xScale(i), y: yScaleV(d.visitors) }));
  const lineV = smoothPath(ptsV, PAD.top, baseline);
  const areaV = n > 1 && lineV ? `${lineV} L${xScale(n - 1)},${baseline} L${xScale(0)},${baseline} Z` : "";

  const focusLeftBound =
    activeIdx === null ? PAD.left :
    activeIdx <= 0 ? PAD.left :
    (xScale(activeIdx - 1) + xScale(activeIdx)) / 2;
  const focusRightBound =
    activeIdx === null ? W - PAD.right :
    activeIdx >= n - 1 ? W - PAD.right :
    (xScale(activeIdx) + xScale(activeIdx + 1)) / 2;
  const focusWidth = Math.max(1, focusRightBound - focusLeftBound);

  const barStep = n > 1 ? innerW / (n - 1) : innerW;
  const barW = Math.max(6, Math.min(30, barStep * 0.52));

  const maxLabels = Math.min(8, n);
  const xLabels: { i: number; label: string }[] = Array.from({ length: maxLabels }, (_, k) => {
    const i = Math.round(k * (n - 1) / Math.max(maxLabels - 1, 1));
    return { i, label: formatAxisLabel(data[i]?.date ?? displayedData[i]?.date ?? "", n) };
  }).filter((item, idx, arr) => idx === 0 || item.i !== arr[idx - 1].i);

  const [xLabelOpacity, setXLabelOpacity] = useState(1);
  const prevGranularityRef = useRef(granularity);
  useEffect(() => {
    if (prevGranularityRef.current === granularity) return;
    prevGranularityRef.current = granularity;
    setXLabelOpacity(0);
    const id = setTimeout(() => setXLabelOpacity(1), 60);
    return () => clearTimeout(id);
  }, [granularity]);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const svg = svgRef.current;
      if (!svg || n === 0) return;
      const rect = svg.getBoundingClientRect();
      const x = (clientX - rect.left) * (W / rect.width);
      if (n <= 1) { setActiveIdx(0); return; }
      const step = innerW / (spanN - 1);
      setActiveIdx(Math.max(0, Math.min(n - 1, Math.round((x - PAD.left) / step))));
    },
    [n, spanN, innerW, PAD.left],
  );

  if (!data.length) {
    return (
      <div className="flex h-[220px] items-center justify-center text-xs text-muted-foreground">
        No traffic data for this period yet.
      </div>
    );
  }

  const ap = activeIdx;

  const tooltipPct = ap === null ? 50 : Math.max(0, Math.min(100, ((xScale(ap) - PAD.left) / innerW) * 100));
  const tooltipStyle: React.CSSProperties =
    ap === null ? {} :
    tooltipPct < 15
      ? { left: `calc(${(PAD.left / W) * 100}% + 10px)`, top: "10px", transform: "translateX(0)" }
      : tooltipPct > 85
        ? { left: `calc(${((W - PAD.right) / W) * 100}% - 10px)`, top: "10px", transform: "translateX(-100%)" }
        : { left: `${(xScale(ap) / W) * 100}%`, top: "10px", transform: "translateX(-50%)" };

  function fmtDate(raw: string): string {
    if (granularity === "hour") {
      const m = /^([A-Za-z]{3})\s+(\d{1,2})\s+(\d{1,2}):(\d{2})$/.exec(raw);
      if (m) {
        const h = Number(m[3]);
        const ampm = h < 12 ? "am" : "pm";
        const h12 = h % 12 === 0 ? 12 : h % 12;
        const yr = new Date().getUTCFullYear();
        const d = new Date(`${m[1]} ${m[2]} ${yr} ${m[3]}:00:00 UTC`);
        const day = Number.isFinite(d.getTime())
          ? d.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })
          : `${m[1]} ${m[2]}`;
        return `${day} · ${h12}${ampm}`;
      }
    }
    const yr = new Date().getUTCFullYear();
    const d = new Date(`${raw} ${yr}`);
    return Number.isFinite(d.getTime())
      ? d.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" })
      : raw;
  }

  function barOpacity(i: number): number {
    if (ap === null) return 1;
    const dist = Math.abs(i - ap);
    if (dist === 0) return 1;
    if (dist === 1) return 0.42;
    return 0.08;
  }

  const gid = `sg${animKey}`;

  return (
    <div className="relative w-full">
      {ap !== null && (
        <div
          className="pointer-events-none absolute top-1 z-10 min-w-[172px] rounded-xl px-3.5 py-2.5 text-[11.5px] text-white shadow-xl"
          style={{ ...tooltipStyle, background: "rgba(24,24,27,0.96)" }}
        >
          <p className="mb-1.5 font-semibold tracking-tight">{fmtDate(data[ap].date)}</p>
          <div className="mb-1.5 h-px bg-white/12" />
          <div className="flex items-center gap-2 py-0.5">
            <span className="h-3 w-3 shrink-0 rounded-[3px] bg-[hsl(204_88%_72%)]" />
            <span className="flex-1 text-white/65">Visitors</span>
            <span className="pl-3 font-semibold tabular-nums">{data[ap].visitors.toLocaleString()}</span>
          </div>
          {hasNewSignups && (
            <div className="flex items-center gap-2 py-0.5">
              <span className="h-3 w-3 shrink-0 rounded-[3px] border border-dashed border-[hsl(204_88%_72%)]" />
              <span className="flex-1 text-white/65">Sign-ups</span>
              <span className="pl-3 font-semibold tabular-nums">{((data[ap] as { newSignups?: number }).newSignups ?? 0).toLocaleString()}</span>
            </div>
          )}
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMinYMid meet"
        className="block w-full select-none touch-pan-y"
        style={{ height: "clamp(360px, 36vw, 520px)" }}
        onPointerMove={(e) => updateFromClientX(e.clientX)}
        onPointerDown={(e) => updateFromClientX(e.clientX)}
        onPointerLeave={() => setActiveIdx(null)}
      >
        <defs>
          <linearGradient id={`${gid}gV`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(204 88% 68%)" stopOpacity="0.26" />
            <stop offset="100%" stopColor="hsl(204 88% 68%)" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${gid}ca`}>
            <rect x={PAD.left} y={PAD.top} width={innerW} height={innerH} />
          </clipPath>
        </defs>

        {vAxis.ticks.filter((t) => t !== 0).map((t) => {
          const y = yScaleV(t);
          return (
            <line key={`g${t}`} x1={PAD.left} y1={y} x2={W - PAD.right} y2={y}
              stroke="hsl(var(--border))" strokeWidth="1" strokeDasharray="3 5" opacity={0.55} />
          );
        })}

        <line x1={PAD.left} y1={baseline} x2={W - PAD.right} y2={baseline} stroke="hsl(var(--border))" strokeWidth="1.5" opacity="1" />
        <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={baseline} stroke="hsl(var(--border))" strokeWidth="1.5" opacity="1" />
        <line x1={W - PAD.right} y1={PAD.top} x2={W - PAD.right} y2={baseline} stroke="hsl(var(--border))" strokeWidth="1.5" opacity="1" />

        {vAxis.ticks.map((t) => (
          <text key={`vl${t}`} x={PAD.left - 9} y={yScaleV(t) + 4} textAnchor="end" fontSize="13" className="fill-muted-foreground" style={{ fontVariantNumeric: "tabular-nums" }}>
            {formatTickShort(t)}
          </text>
        ))}

        {hasNewSignups && displayedData.map((d, i) => {
          const v = ((d as { newSignups?: number }).newSignups ?? 0);
          if (v <= 0) return null;
          const bh = Math.max(2, baseline - yScaleV(v));
          return (
            <rect key={`ns${i}`} x={xScale(i) - barW / 2} y={baseline - bh} width={barW} height={bh} rx={3} ry={3}
              fill="none" stroke="hsl(204 88% 65%)" strokeWidth="1.5" strokeDasharray="3 3"
              opacity={barOpacity(i)} style={{ transition: "opacity 0.12s" }} />
          );
        })}

        {areaV && <path d={areaV} fill={`url(#${gid}gV)`} opacity={ap === null ? 1 : 0.22} clipPath={`url(#${gid}ca)`} />}
        <path d={lineV} fill="none" stroke="hsl(204 88% 68%)" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" opacity={ap === null ? 1 : 0.24} clipPath={`url(#${gid}ca)`} />

        {ap !== null && (
          <>
            <clipPath id={`${gid}focus`}>
              <rect x={focusLeftBound} y={PAD.top} width={focusWidth} height={innerH} />
            </clipPath>
            {areaV && <path d={areaV} fill={`url(#${gid}gV)`} opacity={0.88} clipPath={`url(#${gid}focus)`} />}
            <path d={lineV} fill="none" stroke="hsl(204 88% 68%)" strokeWidth="2.8"
              strokeLinecap="round" strokeLinejoin="round" clipPath={`url(#${gid}focus)`} />
          </>
        )}

        {ap !== null && (
          <>
            <line x1={ptsV[ap].x} y1={PAD.top} x2={ptsV[ap].x} y2={baseline}
              stroke="hsl(var(--foreground))" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 4" />
            <circle cx={ptsV[ap].x} cy={ptsV[ap].y} r="4.5" fill="hsl(204 88% 60%)" stroke="white" strokeWidth="2" />
          </>
        )}

        {xLabels.map(({ i, label }) => (
          <text key={`xl${i}`} x={xScale(i)} y={H - 12} textAnchor="middle" fontSize="13" className="fill-muted-foreground"
            style={{ fontVariantNumeric: "tabular-nums", opacity: xLabelOpacity, transition: "opacity 0.3s ease" }}>
            {label}
          </text>
        ))}
      </svg>
    </div>
  );
}
