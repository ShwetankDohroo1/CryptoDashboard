import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateProfile } from "@/hooks/useProfile";
import { errorMessage } from "@/lib/http";
import { Profile } from "@/types";

//username and email, both are optional
const ProfileDetails = ({ profile }: { profile: Profile }) => {
    //null while not editing
    const [draft, setDraft] = useState<{ username: string; email: string } | null>(null);
    const { mutate, isPending } = useUpdateProfile();
    const fields = [
        { key: "username", label: "Username", type: "text", maxLength: 40 },
        { key: "email", label: "Email (optional)", type: "email", maxLength: 200 },
    ] as const;

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!draft) return;
        mutate(draft, {
            onSuccess: () => {
                toast.success("Profile updated");
                setDraft(null);
            },
            onError: (err) => toast.error(errorMessage(err)),
        });
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {fields.map(({ key, label, type, maxLength }) => (
                <div key={key} className="space-y-2">
                    {draft ? (
                        <>
                            <Label htmlFor={`profile-${key}`} className="text-muted-foreground">{label}</Label>
                            <Input id={`profile-${key}`} type={type} maxLength={maxLength} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
                        </>
                    ) : (
                        <>
                            <p className="text-sm font-medium leading-none text-muted-foreground">{label}</p>
                            <p className="flex min-h-9 items-center break-all">{profile[key] || "Not set"}</p>
                        </>
                    )}
                </div>
            ))}
            {draft ? (
                <div className="flex gap-3">
                    <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : "Save changes"}</Button>
                    <Button type="button" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
                </div>
            ) : <Button type="button" variant="secondary" onClick={() => setDraft({ username: profile.username, email: profile.email })}>Edit profile</Button>}
        </form>
    );
};
export default ProfileDetails;
