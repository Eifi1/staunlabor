/**
 * The page of "How many children until a girl?" against the engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; one family more; another rule for the same families; families running in, holding still, starting again and
 * drawn anew; the last family; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { FirstgirlPage, FirstgirlPreview } from "./firstgirl-page";
import { MOST_FAMILIES, STEPS, children, village, type Setup } from "./simulate/firstgirl";
import { useTried } from "./tried";

const X = E.firstgirl;
const P = X.play;
const PAGE: Setup = { seed: 29, families: 14, rule: "girl", most: 12, girl_pct: 50 };
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits = 0) => formatNumber(value, digits, "en");
const ready = () => screen.findByRole("img", { name: X.view.village });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** What the status regions say (the stat tiles have empty ones). */
const lines = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(lines()).toContain(line));

/** What the line under the drawing says of a village. */
function line(change: Partial<Setup> = {}): string {
  const setup = { ...PAGE, ...change };
  const { children: born, girls, shares } = village(setup);
  return fill(P.status.counted, {
    families: n(setup.families),
    children: n(born),
    girls: n(girls),
    child: n(100 * shares.by_child, 1),
    family: n(100 * shares.by_family, 1),
  });
}

/** Steps the browser's frames by hand: `play(n)` plays `n` frames of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (count: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.unstubAllGlobals());

describe("how many children until a girl", () => {
  it("shows fourteen families and the births in order, every equation explained", async () => {
    renderWithProviders(<FirstgirlPage />);
    const drawing = await ready();
    expect(screen.getByRole("img", { name: X.view.births })).toBeInTheDocument();
    expect(within(drawing).getAllByTestId("girl")).toHaveLength(14);
    expect(within(drawing).getAllByTestId("boy")).toHaveLength(13);
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    await says(line());
  });

  it("adds one family at a press and shows the last fourteen", async () => {
    renderWithProviders(<FirstgirlPage />);
    const drawing = await ready();
    press(P.one);
    await says(line({ families: 15 }));
    const shown = Array.from({ length: 14 }, (_, i) => children(PAGE, i + 2)).flat();
    expect(within(drawing).getAllByTestId("girl")).toHaveLength(shown.filter(Boolean).length);
    expect(within(drawing).getAllByTestId("boy")).toHaveLength(shown.filter((girl) => !girl).length);
  });

  it("lets the same families follow another rule, another limit and another chance", async () => {
    renderWithProviders(<FirstgirlPage />);
    await ready();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.rules.ahead })));
    await says(line({ rule: "ahead" }));
    setSlider(P.most, "5");
    await says(line({ rule: "ahead", most: 5 }));
    setSlider(P.girl, "60");
    await says(line({ rule: "ahead", most: 5, girl_pct: 60 }));
  });

  it("runs on from step to step, holds still at a press, and draws other families", async () => {
    const play = frames();
    renderWithProviders(<FirstgirlPage />);
    await ready();
    press(PLAY.start);
    await says(P.status.running);
    play(20);
    press(PLAY.pause);
    const later = STEPS.filter((families) => families > 14).slice(0, 12);
    expect(later.some((families) => lines().includes(line({ families })))).toBe(true);
    press(P.other);
    await says(line({ seed: 30 }));
  });

  it("stops at the last family", async () => {
    renderWithProviders(<FirstgirlPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(line({ families: MOST_FAMILIES }));
    expect(screen.getByRole("button", { name: P.one })).toBeDisabled();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<FirstgirlPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[2]));
    await says(line({ rule: "ahead" }));
    act(() => fireEvent.click(buttons[3]));
    await says(line({ most: 20, girl_pct: 10_000 / 205 }));
  });

  it("previews the families, no controls", async () => {
    renderWithProviders(<FirstgirlPreview paused />);
    expect(await ready()).toBeInTheDocument();
    expect(screen.getByText(fill(X.view.last, { family: "16" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
