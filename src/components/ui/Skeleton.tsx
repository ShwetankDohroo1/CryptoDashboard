import { cn } from "@/lib/utils";

export default function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden className={cn("skeleton", className)} />;
}

//wraps a group of skeletons so that screen readers hear one "loading" message
export function SkeletonGroup({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
    return (
        <div role="status" className={className}>
            <span className="sr-only">{label}</span>
            {children}
        </div>
    );
}

//a line of text: the height of the line stays, only the letters are missing
export const TextSkeleton = ({ line, className }: { line: string; className: string }) => (
    <div className={cn("flex items-center", line)}><Skeleton className={className} /></div>
);
