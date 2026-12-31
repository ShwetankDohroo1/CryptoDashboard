"use client";
import { Bell, ChartCandlestick, CircleUserRound, FlaskConical, List, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/ui/logo";
import NavProgress from "@/components/ui/nav-progress";
import { cn } from "@/lib/utils";

const navLinks = [
    { href: "/", label: "Market", Icon: ChartCandlestick },
    { href: "/user/portfolio", label: "Portfolio", Icon: Wallet },
    { href: "/lab", label: "Lab", Icon: FlaskConical },
    { href: "/user/mylist", label: "Lists", Icon: List },
    { href: "/alerts", label: "Alerts", Icon: Bell },
];
const profile = { href: "/user/profile", label: "Profile", Icon: CircleUserRound };

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

//name and links at the top. On phones the links are at the bottom, where a thumb reaches them
const Navbar = () => {
    const pathname = usePathname();
    //a coin is part of the market
    const isActive = (href: string) => pathname === href || (href === "/" && pathname.startsWith("/coin/"));
    const current = (href: string) => (isActive(href) ? "page" : undefined);

    return (
        <>
            <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
                <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-6 px-4 sm:h-16 sm:px-6 lg:px-8">
                <Link href="/" className={cn("flex items-center gap-2.5 rounded-md", focus)}>
                    <Logo className="size-7" />
                    <span className="display text-base">CryptoDash</span>
                </Link>
                <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
                    {[...navLinks, profile].map(({ href, label }) => (
                        <Link key={href} href={href} aria-current={current(href)}
                            className={cn("rounded-lg px-3 py-2 text-sm font-medium transition-colors", focus, isActive(href) ? "bg-secondary" : "text-muted-foreground hover:text-foreground")}>
                            {label}<NavProgress />
                        </Link>
                    ))}
                </nav>
                <Link href={profile.href} aria-label={profile.label} aria-current={current(profile.href)}
                    className={cn("flex size-11 items-center justify-center rounded-full sm:hidden", focus, isActive(profile.href) ? "bg-secondary" : "text-muted-foreground")}>
                    <profile.Icon className="size-6" /><NavProgress />
                </Link>
                </div>
            </header>

            <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:hidden">
                <ul className="grid grid-cols-5">
                    {navLinks.map(({ href, label, Icon }) => (
                        <li key={href}>
                            <Link href={href} aria-current={current(href)}
                                className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium", focus, "focus-visible:ring-inset", isActive(href) ? "text-primary" : "text-muted-foreground")}>
                                <Icon aria-hidden className="size-5.5" />
                                {label}<NavProgress />
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </>
    );
};
export default Navbar;
