import { useRef } from "react";
import { CameraIcon } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { useUploadAvatar } from "@/hooks/useProfile";
import { errorMessage } from "@/lib/http";
import { Profile } from "@/types";

const MAX_BYTES = 2 * 1024 * 1024;

//name and picture of the user
const ProfileHeader = ({ profile: { username, avatarUrl } }: { profile: Profile }) => {
    const fileRef = useRef<HTMLInputElement>(null);
    const { mutate, isPending } = useUploadAvatar();

    const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        //so that choosing the same file again is noticed
        event.target.value = "";
        if (!file) return;
        if (file.size > MAX_BYTES) {
            toast.error("Choose a picture smaller than 2 MB");
            return;
        }
        mutate(file, { onSuccess: () => toast.success("Picture updated"), onError: (err) => toast.error(errorMessage(err)) });
    };

    return (
        <div className="flex items-center gap-5">
            <div className="relative shrink-0">
                {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- private and already small, so it must not go through the shared image cache
                    <img src={avatarUrl} className="size-20 rounded-full object-cover" alt="Your profile picture" width={80} height={80} />
                ) : (
                    <div aria-hidden className="flex size-20 items-center justify-center rounded-full bg-secondary text-2xl font-semibold">{username ? username.charAt(0).toUpperCase() : "?"}</div>
                )}
                <Button size="icon" aria-label="Change picture" title="Change picture" disabled={isPending} className="absolute -bottom-1 -right-1 size-9 rounded-full border-3 border-card bg-foreground text-background hover:bg-foreground/85" onClick={() => fileRef.current?.click()}>
                    <CameraIcon />
                </Button>
                <input type="file" ref={fileRef} hidden accept="image/png,image/jpeg,image/webp" onChange={handleFile} />
            </div>
            <h2 className="min-w-0 truncate text-xl font-semibold">{username || "No name yet"}</h2>
        </div>
    );
};
export default ProfileHeader;
