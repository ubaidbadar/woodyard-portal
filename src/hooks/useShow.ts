import { useEffect, useRef, useState } from "react";
import { holdBack } from "./overlayHistory";
import { useOverlay } from "./useOverlay";

/** How long the "close" state lasts, so exit animations can play before unmounting. */
const EXIT_DURATION = 300;

export type ShowState = "active" | "close" | "";

export type ShowTools = {
    state: ShowState;
    open: () => void;
    close: () => void;
}

export default function useShow(initialState?: ShowState): ShowTools {
    const [state, setState] = useState<ShowState>(initialState || "");
    const exitTimerRef = useRef<number | undefined>(undefined);
    const isActive = state === "active";
    // What had focus when the overlay was opened; closing hands focus back to it.
    const openerRef = useRef<Element | null>(null);
    const releaseBackRef = useRef<(() => void) | undefined>(undefined);

    const open = () => {
        window.clearTimeout(exitTimerRef.current);
        if (!isActive) {
            openerRef.current = document.activeElement;
            releaseBackRef.current = holdBack(close);
        }
        setState("active");
    };

    const close = () => {
        window.clearTimeout(exitTimerRef.current);
        releaseBackRef.current?.();
        releaseBackRef.current = undefined;
        setState("close");
        exitTimerRef.current = window.setTimeout(() => setState(""), EXIT_DURATION);
        if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
        openerRef.current = null;
    };

    useEffect(() => () => {
        window.clearTimeout(exitTimerRef.current);
        releaseBackRef.current?.();
    }, []);

    useOverlay(isActive, close);

    return { state, open, close };
}
