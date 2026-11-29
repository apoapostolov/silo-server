import { createContext, useContext } from "react";

/**
 * The minimized panel's accessible name follows the same 4 Hz playhead store
 * the bottom bar reads. The provider lives in the playback host so the player
 * does not subscribe to that store for any other display mode.
 */
export const InPagePipPlayingContext = createContext(false);

export function useInPagePipPlaying(): boolean {
  return useContext(InPagePipPlayingContext);
}
