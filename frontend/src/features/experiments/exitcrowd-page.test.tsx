/**
 * The page of the crowd at a door against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; a crowd on its way over faked frames, and begun anew by another pace; the pillar and its slider; a check
 * case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion: the crowd waits until it is started, so the first line can be read.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ExitcrowdPage, ExitcrowdPreview } from "./exitcrowd-page";

const X = E.exitcrowd;
const S = X.play.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const room = () => screen.findByRole("img", { name: X.view_room });
/** The page's own line among the status regions: the stat tiles have empty ones. */
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
const ready = (pace: string) => plain(fill(S.ready, { people: "120", pace }));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the crowd at a door", () => {
  it("shows 120 people waiting, the charts, every equation explained", async () => {
    renderWithProviders(<ExitcrowdPage />);
    // Everyone a circle; no pillar yet.
    expect((await room()).querySelectorAll("circle")).toHaveLength(120);
    for (const name of [X.view_out, X.view_paces, X.view_pillars]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(lines()).toContain(ready("1.5"));
  });

  it("lets them out once it is started, and begins anew at another pace", { timeout: 60_000 }, async () => {
    renderWithProviders(<ExitcrowdPage />);
    await room();
    press(PLAY.start);
    await waitFor(() => expect(lines().some((line) => line.startsWith("Out: "))).toBe(true), { timeout: 30_000 });
    press(PLAY.pause);
    setSlider(X.play.pace, 4);
    expect(lines()).toContain(ready("4.0"));
  });

  it("puts a pillar before the door, and only then asks how far from it", async () => {
    renderWithProviders(<ExitcrowdPage />);
    const drawing = await room();
    expect(screen.queryByRole("slider", { name: X.play.gap })).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.pillars.middle })));
    expect(drawing.querySelectorAll("circle")).toHaveLength(121);
    setSlider(X.play.gap, 0.8);
    expect(sliderText(X.play.gap)).toMatch(/^0\.80/);
  });

  it("sets up the four who are enough at 4 m/s, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<ExitcrowdPage />);
    await room();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, three of them without a setting.
    expect(buttons).toHaveLength(3);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(X.play.pace)).toMatch(/^4\.0/));
    expect(lines()).toContain(ready("4.0"));
  });

  it("previews a crowd already at the door, no controls", async () => {
    renderWithProviders(<ExitcrowdPreview paused />);
    expect(await room()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
