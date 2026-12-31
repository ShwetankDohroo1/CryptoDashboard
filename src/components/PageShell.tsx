import Navbar from "@/components/Navbar/Navbar";
import SiteFooter from "@/components/SiteFooter";

//navigation and page width shared by every route, keep it mounted while loading so that nothing jumps
export default function PageShell({ title, description, children }: { title?: string; description?: React.ReactNode; children: React.ReactNode }) {
    return (
        //the space at the bottom is for the tab bar on phones
        <div className="flex min-h-dvh flex-col max-sm:pb-[calc(4rem+env(safe-area-inset-bottom))]">
            <Navbar />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-5 sm:px-6 sm:pt-9 lg:px-8">
                {title && (
                    <div className="mb-7">
                        <h1 className="display text-[1.75rem] sm:text-[2rem]">{title}</h1>
                        {description && <p className="mt-3 max-w-2xl text-muted-foreground">{description}</p>}
                    </div>
                )}
                {children}
            </main>
            <SiteFooter />
        </div>
    );
}
