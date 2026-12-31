"use client";
import { useLinkStatus } from "next/link";

//goes inside of a link: a thin line at the top of the window while its page is on the way. Fast pages arrive before it shows
export default function NavProgress() {
    const { pending } = useLinkStatus();
    return pending && <span aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left animate-progress bg-primary" />;
}
