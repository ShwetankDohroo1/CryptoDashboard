//the ghost, also in app/icon.svg and opengraph-image.tsx
export default function Logo({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 32 32" className={className}>
            <path d="M16 2.5C9.1 2.5 4.5 7.7 4.5 14.3v13.1c0 1.7 2 2.5 3.2 1.3l1.6-1.6c.7-.7 1.8-.7 2.5 0l2.9 2.9c.7.7 1.9.7 2.6 0l2.9-2.9c.7-.7 1.8-.7 2.5 0l1.6 1.6c1.2 1.2 3.2.4 3.2-1.3V14.3C27.5 7.7 22.9 2.5 16 2.5Z" fill="var(--primary)" />
            <circle cx="12" cy="13.5" r="2.1" fill="var(--primary-foreground)" />
            <circle cx="20" cy="13.5" r="2.1" fill="var(--primary-foreground)" />
        </svg>
    );
}
