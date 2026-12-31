import { useState } from "react";

//the last value that wasn't empty, so that a dialog keeps its content while it closes
export function useLast<T>(value: T | null): T | null {
    const [last, setLast] = useState(value);
    if (value !== null && value !== last) setLast(value);
    return value ?? last;
}
