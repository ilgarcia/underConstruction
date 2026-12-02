"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/helpers/currency";
import { formatMonthShort } from "@/helpers/month";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import type { HistoryChartProps } from "./types";

const CONFIG = {
  closing: { label: "Saldo final", color: "var(--primary)" },
} satisfies ChartConfig;

/** Compact Y-axis ticks ("2,5k") so the axis takes little width on mobile. */
function formatAxisValue(v: unknown): string {
  const thousands = Number(v) / 1_000;
  return `${thousands.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
}

interface ClosingTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<{ value?: unknown }>;
}

function ClosingTooltip({ active, label, payload }: ClosingTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="flex flex-col gap-1 border border-border bg-card px-3 py-2 text-xs shadow-md">
      <span className="font-semibold">{label}</span>
      <span className="text-muted-foreground">Saldo final</span>
      <span className="font-mono font-bold text-primary">
        {formatCurrency(Number(payload[0].value))}
      </span>
    </div>
  );
}

/** Closing balance month by month: the trend the table shows in numbers. */
export function HistoryChart({ rows }: HistoryChartProps) {
  const data = [...rows].reverse().map((row) => ({
    label: formatMonthShort(row.month),
    closing: Number(row.snapshot.vl_closing),
  }));

  return (
    <ChartContainer config={CONFIG} className="aspect-auto h-56 w-full">
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          width={40}
          tickLine={false}
          axisLine={false}
          tickFormatter={formatAxisValue}
        />
        <ReferenceLine y={0} stroke="var(--destructive)" strokeDasharray="4 4" />
        <ChartTooltip content={<ClosingTooltip />} />
        <Line
          dataKey="closing"
          type="monotone"
          stroke="var(--color-closing)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-closing)" }}
        />
      </LineChart>
    </ChartContainer>
  );
}
