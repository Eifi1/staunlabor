/**
 * The page on impacts against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the years run
 * to the hundred million; another body, another draw; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ImpactoddsPage, ImpactoddsPreview } from "./impactodds-page";
import { chanceText, sizeText, yearsText } from "./impactodds-views";
import { figures, history } from "./simulate/impactodds";

const X = E.impactodds;
const S = X.play.status;
const SEED = 1908;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
/** What the page has to say of a body after so many years, from the port. */
const says = (size_m: number, years: number, seed = SEED) => {
  const largest = Math.max(
    ...history(seed)
      .filter((hit) => hit.year <= years)
      .map((hit) => hit.size_m),
  );
  const values = {
    years: yearsText(years, "en"),
    size: sizeText(largest, "en"),
    body: sizeText(size_m, "en"),
    chance: chanceText(figures({ size_m, years, seed }).chance, "en"),
  };
  return waitFor(() => expect(lines()).toContain(plain(fill(largest >= size_m ? S.seen : S.unseen, values))));
};
const drawing = () => screen.findByRole("img", { name: X.view_history });
/** Typed, not slid: the slider's track is logarithmic. */
const type = (name: string, value: string) => {
  act(() => fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } }));
  act(() => fireEvent.blur(screen.getByRole("textbox", { name })));
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how often one hits us", () => {
  it("draws the history, the hundred earths and the laws, every equation explained", async () => {
    renderWithProviders(<ImpactoddsPage />);
    expect(await drawing()).toBeInTheDocument();
    for (const name of [X.view_hundred, X.view_laws]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getAllByTestId("hit")).toHaveLength(11);
    await says(60, 80);
  });

  it("runs from the first year to a hundred million", async () => {
    renderWithProviders(<ImpactoddsPage />);
    await drawing();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    passSeconds(17);
    await says(60, 1e8);
    expect(screen.getAllByTestId("hit")).toHaveLength(100);
  }, 180_000);

  it("takes another body and another draw", async () => {
    renderWithProviders(<ImpactoddsPage />);
    await drawing();
    type(`${X.play.size} (m)`, "20");
    await says(20, 80);
    press(X.play.next);
    await says(20, 80, SEED + 1);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ImpactoddsPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(5000, 20_000_000);
    act(() => fireEvent.click(buttons[0]));
    await says(4.74, 1);
  });

  it("writes a small chance as one in so many and none as certain", () => {
    expect(plain(chanceText(7.6e-7, "en"))).toBe("1 : 1,300,000");
    expect(plain(chanceText(0.1133, "en"))).toBe("11 %");
    expect(plain(chanceText(1, "en"))).toBe("> 99.9 %");
  });

  it("previews the history alone, no controls", async () => {
    renderWithProviders(<ImpactoddsPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
