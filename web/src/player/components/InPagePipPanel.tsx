import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

export type InPagePipCorner = "tl" | "tr" | "bl" | "br";

const DRAG_THRESHOLD_PX = 6;
// A single click waits just long enough to tell it from the first click of a
// double click, which expands instead of toggling playback.
const SINGLE_CLICK_DELAY_MS = 220;

/** The pointer's release position picks the corner the panel snaps to. */
function nearestCorner(x: number, y: number): InPagePipCorner {
  const right = x > window.innerWidth / 2;
  const bottom = y > window.innerHeight / 2;
  return `${bottom ? "b" : "t"}${right ? "r" : "l"}` as InPagePipCorner;
}

/** Logical insets mirror the panel in right-to-left layouts. */
function cornerInset(corner: InPagePipCorner): CSSProperties {
  return {
    insetInlineStart: corner.endsWith("l") ? "1rem" : undefined,
    insetInlineEnd: corner.endsWith("r") ? "1rem" : undefined,
    insetBlockStart: corner.startsWith("t")
      ? "max(1rem, var(--impersonation-banner-height, 0px))"
      : undefined,
    // The bar's own variable measures its box; its bottom offset sits on the
    // wrapper. Add both, then a gap, so the panel clears the bar.
    insetBlockEnd: corner.startsWith("b")
      ? "calc(var(--watch-bar-height, 0px) + 1.75rem)"
      : undefined,
  };
}

interface InPagePipPanelProps {
  ariaLabel: string;
  onPlayPause: () => void;
  onExpand: () => void;
  children: ReactNode;
}

/**
 * The minimized player's in-page surface. It owns one mounted player: the
 * children are the same video tree the foreground player renders. Dragging
 * only chooses the next corner; the picture never leaves the document.
 */
export function InPagePipPanel({
  ariaLabel,
  onPlayPause,
  onExpand,
  children,
}: InPagePipPanelProps) {
  const [corner, setCorner] = useState<InPagePipCorner>("br");
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);
  const clickTimerRef = useRef<number | null>(null);

  const cancelPendingClick = () => {
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
  };
  useEffect(
    () => () => {
      if (clickTimerRef.current !== null) window.clearTimeout(clickTimerRef.current);
    },
    [],
  );

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    suppressClickRef.current = false;
    dragStartRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_THRESHOLD_PX) {
      return;
    }
    // A drag ends in a click too; that click must not also toggle playback.
    cancelPendingClick();
    suppressClickRef.current = true;
    setCorner(nearestCorner(event.clientX, event.clientY));
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (event.detail > 1) return;
    cancelPendingClick();
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      onPlayPause();
    }, SINGLE_CLICK_DELAY_MS);
  };

  const handleDoubleClick = () => {
    cancelPendingClick();
    onExpand();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        setCorner((current) => `${current[0]}l` as InPagePipCorner);
        break;
      case "ArrowRight":
        event.preventDefault();
        setCorner((current) => `${current[0]}r` as InPagePipCorner);
        break;
      case "ArrowUp":
        event.preventDefault();
        setCorner((current) => `t${current[1]}` as InPagePipCorner);
        break;
      case "ArrowDown":
        event.preventDefault();
        setCorner((current) => `b${current[1]}` as InPagePipCorner);
        break;
      case "Enter":
        event.preventDefault();
        if (event.shiftKey) onExpand();
        else onPlayPause();
        break;
      case " ":
        event.preventDefault();
        onPlayPause();
        break;
      case "Escape":
        event.preventDefault();
        event.currentTarget.blur();
        document.querySelector<HTMLElement>("[data-watch-playback-bar]")?.focus();
        break;
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      data-in-page-pip=""
      className="focus-visible:ring-ring/70 focus-visible:ring-offset-background fixed z-[60] aspect-video max-h-[calc(100dvh-var(--watch-bar-height,0px)-2rem)] w-48 max-w-[calc(100vw-2rem)] cursor-pointer touch-none overflow-hidden rounded-xl bg-black shadow-2xl ring-1 ring-white/10 outline-none select-none focus-visible:ring-[3px] focus-visible:ring-offset-2 sm:w-80"
      style={cornerInset(corner)}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragStartRef.current = null;
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );
}
