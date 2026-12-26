/**
 * The page of the mug that changes colour, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the picture there a minute after pouring, a warm room, a lukewarm and an iced drink; the pen's ink that stays away; a
 * check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself and the drawing stands at 60 s.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MagicmugPage, MagicmugPreview } from "./magicmug-page";

const X = E.magicmug;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The page's lines; the kit's tiles have empty `status` regions of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (text: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{{${key}}}`, value), text));
const fieldOf = (label: string) => screen.getByRole("textbox", { name: `${label} (°C)` });
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, value: string) => {
  fireEvent.change(fieldOf(label), { target: { value } });
  fireEvent.blur(fieldOf(label));
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_mug });
const drawn = (element: HTMLElement) => plain(element.textContent ?? "");

beforeEach(() => {
  mockExperiments();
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
  vi.unstubAllGlobals();
});

describe("the mug that changes colour", () => {
  it("draws the mug and its charts, every equation explained, the picture there after a minute", async () => {
    renderWithProviders(<MagicmugPage />);
    const drawing = await scene();
    expect(drawn(drawing)).toContain("after 1 min");
    expect(drawn(drawing)).toContain("0 % coloured");
    expect(drawn(drawing)).toContain("mug: 69.3 °C");
    for (const name of [X.view_loop, X.view_memory]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(lines()).toContain(says(S.clear));
  });

  it("fades only in part with a lukewarm drink, and colours with an iced one", async () => {
    renderWithProviders(<MagicmugPage />);
    await scene();
    type(P.drink, "40");
    expect(lines()).toContain(says(S.fading, { share: "25" }));
    type(P.drink, "20");
    expect(lines()).toContain(says(S.same, { share: "100" }));
    type(P.room, "30");
    type(P.drink, "5");
    expect(lines()).toContain(says(S.iced, { share: "100" }));
  });

  it("keeps the pen's ink as it was before", async () => {
    renderWithProviders(<MagicmugPage />);
    await scene();
    pick(P.pen);
    expect(lines()).toContain(says(S.clear));
    type(P.drink, "45");
    expect(lines()).toContain(says(S.dark));
    pick(P.hot);
    // The mug still warms up after a minute: it is not "down to" its temperature yet.
    expect(lines()).toContain(says(S.clear));
  });

  it("sets up a check case's mug at its moment", async () => {
    renderWithProviders(<MagicmugPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[2]));
    expect(drawn(drawing)).toContain("after 4 h 0 min");
    expect(lines()).toContain(says(S.kept, { wall: "20.3" }));
    act(() => fireEvent.click(cases[3]));
    expect(fieldOf(P.room)).toHaveValue("30");
    expect(lines()).toContain(says(S.start, { share: "50" }));
  });

  it("shows only the mug in the preview", async () => {
    renderWithProviders(<MagicmugPreview paused />);
    expect(drawn(await scene())).toContain("100 % coloured");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
