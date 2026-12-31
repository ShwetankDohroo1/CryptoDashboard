import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateLinkCode, useRedeemLinkCode } from "@/hooks/useProfile";
import { errorMessage } from "@/lib/http";

const onError = (err: unknown) => toast.error(errorMessage(err));

//connects a phone and a laptop to the same user without passwords
const DeviceLink = () => {
    const [code, setCode] = useState("");
    const create = useCreateLinkCode();
    const redeem = useRedeemLinkCode();

    const handleRedeem = (event: React.FormEvent) => {
        event.preventDefault();
        redeem.mutate(code, {
            onSuccess: () => {
                setCode("");
                toast.success("This device is connected");
            },
            onError,
        });
    };

    return (
        <section className="panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Use it on another device</h2>
            <p className="mt-1 text-sm text-muted-foreground">There is no password: your data belongs to this browser. Connect a second device to see the same portfolio there, and to still have it if you lose this one.</p>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                    <p className="text-sm font-medium leading-none">1. Here, get a code</p>
                    {create.data ? (
                        <>
                            <p className="flex min-h-9 items-center font-mono text-xl tracking-widest">{create.data.code.slice(0, 5)} {create.data.code.slice(5)}</p>
                            <p className="text-sm text-muted-foreground">Works once, until {new Date(create.data.expiresAt).toLocaleTimeString(undefined, { timeStyle: "short" })}. Anyone with this code gets your portfolio.</p>
                        </>
                    ) : <Button variant="secondary" disabled={create.isPending} onClick={() => create.mutate(undefined, { onError })}>Show a code</Button>}
                </div>
                <form onSubmit={handleRedeem} className="space-y-2">
                    <Label htmlFor="link-code">2. On the other device, enter it</Label>
                    <div className="flex gap-2">
                        <Input id="link-code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} className="font-mono uppercase" />
                        <Button type="submit" disabled={!code.trim() || redeem.isPending}>Connect</Button>
                    </div>
                    <p className="text-sm text-muted-foreground">Replaces what is saved on that device.</p>
                </form>
            </div>
        </section>
    );
};
export default DeviceLink;
