import Link from "next/link";
import { Button } from "./button";
import Logo from "./logo";

type Props = {
    title: string;
    description: string;
    onRetry?: () => void;
    action?: { label: string } & ({ href: string } | { onClick: () => void });
};

//used for empty and error states
export default function StateMessage({ title, description, onRetry, action }: Props) {
    return (
        <div role={onRetry ? "alert" : undefined} className="flex flex-col items-center panel px-6 py-16 text-center">
            <Logo className="size-10" />
            <h2 className="display mt-5 text-xl sm:text-2xl">{title}</h2>
            <p className="mt-3 max-w-md text-muted-foreground">{description}</p>
            {onRetry && <Button size="lg" className="mt-7" onClick={onRetry}>Try again</Button>}
            {action && ("href" in action
                ? <Button asChild size="lg" className="mt-7"><Link href={action.href}>{action.label}</Link></Button>
                : <Button size="lg" className="mt-7" onClick={action.onClick}>{action.label}</Button>)}
        </div>
    );
}
