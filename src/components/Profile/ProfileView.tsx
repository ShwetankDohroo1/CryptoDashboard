"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDialog } from "@/components/DialogBoxs";
import DeviceLink from "@/components/Profile/DeviceLink";
import ProfileDetails from "@/components/Profile/ProfileDetails";
import ProfileHeader from "@/components/Profile/ProfileHeader";
import ProfileSettings from "@/components/Profile/ProfileSetting";
import ProfileSkeleton from "@/components/Profile/profile-skeleton";
import { Button } from "@/components/ui/button";
import StateMessage from "@/components/ui/state-message";
import { useDeleteMe, useProfile } from "@/hooks/useProfile";
import { errorMessage } from "@/lib/http";

export default function ProfileView() {
    const { data: profile, isError, isFetching, refetch } = useProfile();
    const [isDeleting, setIsDeleting] = useState(false);
    const remove = useDeleteMe();

    if (!profile && isError && !isFetching) {
        return <StateMessage title="Couldn't load your profile" description="Something went wrong while loading it. Try again." onRetry={refetch} />;
    }

    const handleDelete = () => remove.mutate(undefined, {
        onSuccess: () => {
            setIsDeleting(false);
            toast.success("Your data was deleted");
        },
        onError: (err) => toast.error(errorMessage(err)),
    });

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="space-y-6">
                <section aria-label="Your details" className="panel p-5 sm:p-6">
                    {profile ? <><ProfileHeader profile={profile} /><ProfileDetails profile={profile} /></> : <ProfileSkeleton />}
                </section>
                <ProfileSettings />
            </div>
            <div className="space-y-6">
                <DeviceLink />
                <section className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold">Your data</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Download everything saved about you, or delete it: profile, portfolio, lists, favorites and alerts.</p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <Button asChild variant="secondary"><a href="/api/me/export" download><Download /> Download</a></Button>
                        <Button variant="destructive" onClick={() => setIsDeleting(true)}>Delete my data</Button>
                    </div>
                </section>
            </div>
            <ConfirmDialog open={isDeleting} title="Delete everything?" description="Your profile, portfolio, lists, favorites and alerts will be removed on all your devices. This can't be undone." confirmLabel="Delete my data"
                isPending={remove.isPending} onClose={() => setIsDeleting(false)} onConfirm={handleDelete} />
        </div>
    );
}
