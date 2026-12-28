import { useEffect } from "react";

/**
 * When the skeleton of `index.html` goes: as soon as the first page stands.
 *
 * It is drawn before the app has loaded and lies over it until then. The app's first
 * drawing is often not the page yet but `Suspense`'s fallback, while the page's own
 * chunk is fetched; going at that moment, the skeleton gave way to a spinner and the
 * spinner to the page. So the fallback holds it, and its end, by the page or by an
 * error, lets it go. Pages opened later have the fallback alone: nothing here brings
 * the skeleton back.
 *
 * What this deliberately does not do: wait for the engine's numbers. And should the app
 * never get here, the skeleton goes by itself after eight seconds (`index.html`).
 */
const STARTING = "starting";
let waiting = 0;

const pageStands = () => document.documentElement.classList.remove(STARTING);

/** For the fallback a page's chunk is waited for under. */
export function useHoldsSkeleton(): void {
  useEffect(() => {
    waiting += 1;
    return () => {
      waiting -= 1;
      if (waiting === 0) pageStands();
    };
  }, []);
}

/** For the app's root, whose effect runs after its children's: a page that needed no
 *  chunk stands already. */
export function useEndsSkeleton(): void {
  useEffect(() => {
    if (waiting === 0) pageStands();
  }, []);
}
