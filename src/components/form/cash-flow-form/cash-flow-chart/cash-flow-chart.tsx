"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import { TriangleAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/helpers/currency";
import { formatDateShort } from "@/helpers/date";
import { formatMonthLong, formatMonthShort, parseMonthKey, toMonthKey } from "@/helpers/month";
import type { MissingInvoice } from "@/helpers/invoice";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import type { ChartRange, DailyBalance } from "./types";
import { daysUntilEndOfWeeks, toDailyPoints, toMonthlyPoints } from "./simulate";

const RANGES: { id: ChartRange; label: string }[] = [
  { id: "nine-weeks", label: "Próximas 9 semanas" },
  { id: "six-months", label: "Próximos 6 meses" },
];

/**
 * Length of the short range, from the Monday of the current week: always covers the rest of
 * this month and the whole next one, whatever the day.
 */
const WEEKS = 9;

/** Below this chart width, only every other Monday gets a label. */
const NARROW_WIDTH = 520;

/** Compact Y-axis ticks ("2,5k") so the axis takes little width on mobile. */
function formatAxisValue(v: unknown): string {
  const thousands = Number(v) / 1_000;
  return `${thousands.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
}

interface BalanceTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<{ dataKey?: unknown; value?: unknown }>;
  /** Display name for each series, keyed by dataKey. */
  names: Record<string, string>;
}

/**
 * Narrow tooltip (name above value) so it fits inside the plot area on small screens;
 * Recharts keeps it within the chart as long as it is narrower than the plot.
 */
function BalanceTooltip({ active, label, payload, names }: BalanceTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="flex max-w-40 flex-col gap-1.5 border border-border bg-card px-3 py-2 text-xs text-card-foreground shadow-md">
      <span className="font-semibold">{label}</span>
      {payload.map((item) => {
        const key = String(item.dataKey ?? "");
        return (
          <div key={key} className="flex flex-col">
            <span className="text-muted-foreground">{names[key] ?? key}</span>
            <span className={cn("font-mono font-bold", key === "value" && "text-primary")}>
              {formatCurrency(Number(item.value))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Measures a container so Recharts can render with explicit dimensions
 * (bypasses Recharts dimension warnings from ResponsiveContainer).
 */
function useContainerSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setSize({ width: rect.width, height: rect.height });

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      setSize({
        width: entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width,
        height: entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height,
      });
    });

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return { ref, size, isReady: size.width > 50 && size.height > 50 };
}

function Highlight({ label, value, tone }: { label: string; value: string; tone?: "accent" }) {
  return (
    <div className="flex flex-col gap-1 bg-muted px-4 py-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("font-mono text-lg font-bold", tone === "accent" && "text-primary")}>
        {value}
      </span>
    </div>
  );
}

interface CashFlowChartProps {
  /** Daily projection from today through the end of the sixth month ahead. */
  projection: DailyBalance[];
  initialBalance: number;
  /** Invoices with no launched amount yet, marked where they are due. */
  missingInvoices: MissingInvoice[];
  isLoading: boolean;
}

/** Groups missing invoices by a key (due day or month), keeping the order and the card names. */
function groupMissing(
  missing: MissingInvoice[],
  keyOf: (m: MissingInvoice) => string,
): { key: string; cards: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const m of missing) groups.set(keyOf(m), [...(groups.get(keyOf(m)) ?? []), m.cardName]);
  return Array.from(groups, ([key, cards]) => ({ key, cards }));
}

const MISSING_LINE = {
  stroke: "var(--warning)",
  strokeWidth: 1.5,
  strokeDasharray: "2 3",
} as const;

const MISSING_LABEL = {
  value: "sem fatura",
  position: "insideBottomLeft",
  offset: 6,
  fontSize: 11,
  fontWeight: 600,
  fill: "var(--warning)",
} as const;

/**
 * Projected balance chart with two ranges: the next 9 weeks, day by day (step chart, with a line
 * where each month starts), and the next 6 months (end-of-month line plus each month's lowest
 * balance).
 */
export function CashFlowChart({
  projection,
  initialBalance,
  missingInvoices,
  isLoading,
}: CashFlowChartProps) {
  const [range, setRange] = useState<ChartRange>("nine-weeks");
  const { ref, size, isReady } = useContainerSize();

  const daily = useMemo(() => {
    if (range === "six-months" || projection.length === 0) return projection;
    return projection.slice(0, daysUntilEndOfWeeks(projection[0].date, WEEKS));
  }, [range, projection]);

  const dailyPoints = useMemo(() => toDailyPoints(daily), [daily]);
  const monthlyPoints = useMemo(() => toMonthlyPoints(daily).slice(1), [daily]);

  /** Mondays label the X axis; every other one on narrow screens. */
  const weekTicks = useMemo(() => {
    const mondays = daily.filter((d) => d.date.getDay() === 1).map((d) => formatDateShort(d.date));
    return size.width < NARROW_WIDTH ? mondays.filter((_, i) => i % 2 === 0) : mondays;
  }, [daily, size.width]);

  /** First day of each month after today, marked with the month's name. */
  const monthStarts = useMemo(
    () =>
      daily
        .slice(1)
        .filter((d) => d.date.getDate() === 1)
        .map((d) => ({ x: formatDateShort(d.date), label: formatMonthLong(d.date) })),
    [daily],
  );

  /** Missing invoices due inside the range shown (the 6 months leave out the current one). */
  const visibleMissing = useMemo(() => {
    const first = daily[0]?.date;
    const end = daily[daily.length - 1]?.date;
    if (!first || !end) return [];
    const currentMonth = toMonthKey(first);
    return missingInvoices.filter(
      (m) => m.dueDate <= end && (range === "nine-weeks" || m.monthKey !== currentMonth),
    );
  }, [range, daily, missingInvoices]);

  const missingByDay = useMemo(
    () => groupMissing(visibleMissing, (m) => formatDateShort(m.dueDate)),
    [visibleMissing],
  );

  const missingByMonth = useMemo(
    () => groupMissing(visibleMissing, (m) => formatMonthShort(parseMonthKey(m.monthKey))),
    [visibleMissing],
  );

  const lowest = useMemo(() => {
    if (daily.length === 0) return null;
    return daily.reduce((min, d) => (d.value < min.value ? d : min), daily[0]);
  }, [daily]);

  const tightestMonth = useMemo(() => {
    if (monthlyPoints.length === 0) return null;
    return monthlyPoints.reduce((min, m) => (m.minValue < min.minValue ? m : min));
  }, [monthlyPoints]);

  const last = daily[daily.length - 1];
  const lastMonth = monthlyPoints[monthlyPoints.length - 1];
  const endValue = range === "nine-weeks" ? last?.value ?? initialBalance : lastMonth?.value ?? 0;
  const delta = endValue - initialBalance;

  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0">
      <div role="tablist" aria-label="Período do gráfico" className="flex self-start border border-input">
        {RANGES.map((r) => (
          <button
            key={r.id}
            role="tab"
            aria-selected={range === r.id}
            onClick={() => setRange(r.id)}
            className={cn(
              "h-10 px-4 text-sm font-bold transition-colors",
              range === r.id ? "bg-foreground text-background" : "text-foreground hover:bg-muted",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {range === "nine-weeks"
              ? `Saldo projetado em ${last ? formatDateShort(last.date) : "-"}`
              : `Saldo projetado no fim de ${lastMonth?.label ?? "-"}`}
          </h2>
          <span className="font-mono text-4xl font-bold tracking-tight">
            {formatCurrency(endValue)}
          </span>
          <span className={cn("text-sm", delta >= 0 ? "text-success" : "text-destructive")}>
            {delta >= 0 ? "+ " : "− "}
            {formatCurrency(Math.abs(delta))} em relação a hoje
          </span>
        </div>
        {range === "nine-weeks" && lowest && (
          <Highlight
            label={`Menor saldo · ${formatDateShort(lowest.date)}`}
            value={formatCurrency(lowest.value)}
            tone="accent"
          />
        )}
        {range === "six-months" && tightestMonth && (
          <Highlight
            label={`Mês mais apertado · ${tightestMonth.label}`}
            value={formatCurrency(tightestMonth.minValue)}
            tone="accent"
          />
        )}
      </div>

      <div className="relative w-full min-w-0 h-[320px]">
        <div ref={ref} className="absolute inset-0 flex items-center justify-center overflow-hidden">
          {!isReady || isLoading ? (
            <Spinner className="size-6 text-muted-foreground" />
          ) : range === "nine-weeks" ? (
            <ComposedChart
              width={size.width}
              height={size.height}
              data={dailyPoints}
              margin={{ top: 24, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                ticks={weekTicks}
                interval={0}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatAxisValue}
                width={40}
              />
              <Tooltip
                offset={8}
                content={({ active, label, payload }) => (
                  <BalanceTooltip
                    active={active}
                    label={label}
                    payload={payload}
                    names={{ value: "Saldo" }}
                  />
                )}
              />
              <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
              {monthStarts.map((m) => (
                <ReferenceLine
                  key={m.x}
                  x={m.x}
                  stroke="var(--muted-foreground)"
                  strokeDasharray="4 4"
                  label={{
                    value: m.label,
                    position: "insideTopLeft",
                    offset: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    fill: "var(--foreground)",
                  }}
                />
              ))}
              {missingByDay.map((m) => (
                <ReferenceLine
                  key={`missing-${m.key}`}
                  x={m.key}
                  {...MISSING_LINE}
                  label={MISSING_LABEL}
                />
              ))}
              <Area
                type="stepAfter"
                dataKey="value"
                stroke="var(--primary)"
                strokeWidth={2.5}
                fill="var(--primary)"
                fillOpacity={0.12}
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
              {lowest && (
                <ReferenceDot
                  x={formatDateShort(lowest.date)}
                  y={lowest.value}
                  r={5}
                  fill="var(--primary)"
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              )}
            </ComposedChart>
          ) : (
            <ComposedChart
              width={size.width}
              height={size.height}
              data={monthlyPoints}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatAxisValue}
                width={40}
              />
              <Tooltip
                offset={8}
                content={({ active, label, payload }) => (
                  <BalanceTooltip
                    active={active}
                    label={label}
                    payload={payload}
                    names={{ value: "Fim do mês", minValue: "Menor saldo" }}
                  />
                )}
              />
              <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
              {missingByMonth.map((m) => (
                <ReferenceLine
                  key={`missing-${m.key}`}
                  x={m.key}
                  {...MISSING_LINE}
                  label={MISSING_LABEL}
                />
              ))}
              <Area
                type="linear"
                dataKey="value"
                stroke="var(--primary)"
                strokeWidth={3}
                fill="var(--primary)"
                fillOpacity={0.12}
                dot={{ r: 3, strokeWidth: 0, fill: "var(--primary)" }}
                isAnimationActive={false}
              />
              <Line
                type="linear"
                dataKey="minValue"
                stroke="var(--muted-foreground)"
                strokeWidth={2}
                strokeDasharray="6 5"
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          )}
        </div>
      </div>

      {missingByMonth.length > 0 && (
        <Alert variant="warning">
          <TriangleAlertIcon />
          <AlertTitle>Fatura ainda não lançada</AlertTitle>
          <AlertDescription>
            <p>
              {missingByMonth.map((m) => `${m.key}: ${m.cards.join(", ")}`).join(" · ")}. Até
              lançar o valor, esses meses só contam as recorrências do cartão.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {range === "six-months" && (
        <div className="flex flex-wrap gap-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-[3px] w-[18px] bg-primary" />
            Fim do mês
          </span>
          <span className="flex items-center gap-2">
            <span className="w-[18px] border-t-2 border-dashed border-muted-foreground" />
            Menor saldo do mês
          </span>
        </div>
      )}
    </div>
  );
}
