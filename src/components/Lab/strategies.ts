import { BacktestResult, StrategyId } from "@/lib/backtest";

//how each strategy is shown. The colors belong to the strategies and never move to another one
export const STRATEGIES: { id: StrategyId; name: string; description: string; color: string }[] = [
    { id: "lump", name: "Lump sum", description: "Everything on the first day", color: "var(--chart-1)" },
    { id: "sip", name: "SIP", description: "Equal parts at fixed intervals", color: "var(--chart-2)" },
    { id: "dip", name: "Buy the dip", description: "A fifth after each big fall", color: "var(--chart-3)" },
    { id: "trend", name: "Follow the trend", description: "In above the average price, out below it", color: "var(--chart-4)" },
];

export const strategyOf = ({ id }: BacktestResult) => STRATEGIES.find((strategy) => strategy.id === id)!;
