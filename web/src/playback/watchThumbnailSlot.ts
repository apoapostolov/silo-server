import { createContext, useContext } from "react";

/**
 * The minimized bar owns the box the live player is portalled into. The
 * player keeps its React tree and media element; only its DOM parent moves.
 */
export interface WatchThumbnailSlot {
  element: HTMLElement | null;
  setElement: (element: HTMLElement | null) => void;
}

export const WatchThumbnailSlotContext = createContext<WatchThumbnailSlot | null>(null);

export function useWatchThumbnailSlot() {
  return useContext(WatchThumbnailSlotContext);
}
