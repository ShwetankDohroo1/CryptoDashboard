import { ApiError, route } from "@/lib/api";
import { readAvatarFile } from "@/lib/avatar";

//names are random and never reused, so the browser can keep the picture
export const GET = route<{ file: string }>({}, async ({ params }) => {
    const file = await readAvatarFile(params.file);
    if (!file) throw new ApiError(404, "Picture not found");
    return new Response(file.bytes, {
        headers: { "Content-Type": file.type, "Cache-Control": "private, max-age=31536000, immutable" },
    });
});
