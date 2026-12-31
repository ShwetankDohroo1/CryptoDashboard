import Skeleton, { SkeletonGroup, TextSkeleton } from "../ui/Skeleton";

//same sizes as ProfileHeader and ProfileDetails
const ProfileSkeleton = () => (
    <SkeletonGroup label="Loading your profile">
        <div className="flex items-center gap-5">
            <Skeleton className="size-20 rounded-full" />
            <Skeleton className="h-5 w-40" />
        </div>
        <div className="mt-7 space-y-5">
            {[...Array(2)].map((_, i) => (
                <div key={i} className="space-y-2">
                    <Skeleton className="h-3.5 w-20" />
                    <TextSkeleton line="h-9" className="h-4 w-48" />
                </div>
            ))}
            <Skeleton className="h-10 w-28 rounded-lg" />
        </div>
    </SkeletonGroup>
);
export default ProfileSkeleton;
