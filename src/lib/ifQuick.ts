//waits a moment for data that is usually cached, undefined when it takes longer or fails.
//Pages then go out without it, and the browser asks for it
export async function ifQuick<T>(promise: Promise<T>, limitMs = 500): Promise<T | undefined> {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<undefined>((resolve) => { timer = setTimeout(resolve, limitMs, undefined); });
    try {
        return await Promise.race([promise.catch(() => undefined), late]);
    }
    finally {
        clearTimeout(timer);
    }
}
