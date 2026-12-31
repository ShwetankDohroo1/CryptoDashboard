"use client";
import { useState } from "react";
import Link from "next/link";
import NavProgress from "./nav-progress";

type Props = Omit<React.ComponentProps<typeof Link>, "href" | "prefetch"> & { coinId: string };

//link to a coin. Loading every coin on the screen in advance would be a request per row,
//so the page is only loaded once the pointer or the focus is on the link. By the time of the click it is there
export default function CoinLink({ coinId, children, ...props }: Props) {
    const [isNear, setIsNear] = useState(false);
    return <Link {...props} href={`/coin/${encodeURIComponent(coinId)}`} prefetch={isNear} onPointerEnter={() => setIsNear(true)} onFocus={() => setIsNear(true)}>{children}<NavProgress /></Link>;
}
