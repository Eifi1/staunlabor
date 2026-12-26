/**
 * The page of the head that flies over the disc against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; what the status line and the head's view say when the
 * sliders and the check cases' "Set it up" change them; the next piece; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom the button shows a piece fetched.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HarddiskPage, HarddiskPreview } from "./harddisk-page";
import { useTried } from "./tried";

const G = E.harddisk;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (find: string, read: string, share: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(
      fill(G.play.status, { find, read, share }),
    ),
  );
/** The search by text reads the page's hard spaces as plain ones; what it looks for has none either. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const captionOf = (number: string, value: string) =>
  plain(fill(G.play.caption, { number, size: fill(G.play.size_kb, { value }) }));
const piece = () => screen.getByTestId("piece").getAttribute("d");

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the head that flies over the disc", () => {
  it("draws the disc, the gap under the head and the time against the pieces, every equation explained", async () => {
    renderWithProviders(<HarddiskPage />);
    await scene();
    for (const name of [G.view_head, G.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says("13.6", "0.78", "95");
    expect(screen.getByText(fill(G.scene.signal, { percent: "67" }))).toBeInTheDocument();
  });

  it("finds the pieces sooner on the outer tenth of the disc", async () => {
    renderWithProviders(<HarddiskPage />);
    await scene();
    setSlider(G.play.used, 10);
    await says("7.9", "0.62", "93");
  });

  it("sets the check cases up: half the disc, and the head 10 nm up", async () => {
    renderWithProviders(<HarddiskPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says("11.2", "0.67", "94");
    act(() => fireEvent.click(buttons[4]));
    await says("13.6", "0.78", "95");
    expect(screen.getByText(fill(G.scene.signal, { percent: "27" }))).toBeInTheDocument();
  });

  it("shows the next piece fetched at once for reduced motion", async () => {
    renderWithProviders(<HarddiskPage />);
    await scene();
    expect(screen.getByText(captionOf("1", "100"))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: G.play.next })));
    expect(screen.getByText(captionOf("2", "100"))).toBeInTheDocument();
    // 10.0 ms of swinging, 0.8 of waiting and 0.7 of reading.
    expect(screen.getByText("11.6 ms")).toBeInTheDocument();
  });

  it("turns where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<HarddiskPage />);
    await scene();
    const before = piece();
    await waitFor(() => expect(piece()).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the disc, no controls", async () => {
    renderWithProviders(<HarddiskPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
