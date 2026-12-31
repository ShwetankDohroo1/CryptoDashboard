//calls our own API from the browser. Errors carry the message the server wrote for the visitor
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const isForm = body instanceof FormData;
    let res: Response;
    try {
        res = await fetch(`/api${path}`, {
            method,
            headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
            body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
        });
    }
    catch {
        throw new Error("You seem to be offline. Check your connection, then try again.");
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(data?.error ?? "Something went wrong. Try again.");
    return data as T;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Try again.");
