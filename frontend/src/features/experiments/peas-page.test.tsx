/**
 * Mendel's peas' page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three drawings, every equation explained, the
 * status line for each kind of child and harvest, a child sown from the drawing,
 * looking inside, other dice, the check cases' "Set it up", and the preview.
 *
 * It is read for a reader who asked for reduced motion; the harvest waits for the
 * Start button for everybody, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PeasPage, PeasPreview } from "./peas-page";
import { figures, type Bed } from "./simulate/peas";

const P = E.peas;
const S = P.play.status;
const START: Bed = { mother: 0, father: 2, child: 1, partner: "self", seeds: 8, seed: 1866 };
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what the harvest says of the child. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.startsWith("Grandchildren:"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (group: string, name: string) => {
  const box = screen.getByRole("radiogroup", { name: group });
  const option = [...box.querySelectorAll<HTMLElement>("[role=radio]")].find((o) => o.textContent === name);
  act(() => fireEvent.click(option!));
};
const tree = () => screen.findByRole("group", { name: P.view_tree });
/** The page's words for a bed with wrinkled peas among its harvest. */
const counted = (line: string, bed: Partial<Bed>) => {
  const f = figures({ ...START, ...bed });
  const n = f.round + f.wrinkled;
  const words = { n: n.toLocaleString("en-GB"), w: f.wrinkled.toLocaleString("en-GB") };
  return fill(line, { ...words, share: (100 * f.share).toFixed(1) });
};
/** The harvest slider's place for so many peas: its track is logarithmic. */
const track = (peas: number) => Math.log(peas) / Math.log(7324);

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

describe("Mendel's peas", () => {
  it("opens with a pod whose one wrinkled pea has skipped a generation, and explains every equation", async () => {
    renderWithProviders(<PeasPage />);
    await tree();
    for (const view of [P.view_share, P.view_square]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(counted(S.skipped, {}));
    expect(status()).toMatch(/wrinkled among them: 1, 12\.5%/);
    expect(screen.getByText(P.computed.reply)).toBeInTheDocument();
  });

  it("harvests a pod more, or as many as the slider says, and throws other dice", async () => {
    renderWithProviders(<PeasPage />);
    await tree();
    press(P.play.pod);
    await waitFor(() => expect(status()).toBe(counted(S.skipped, { seeds: 16 })));
    setSlider(P.play.seeds, track(7324));
    await waitFor(() => expect(status()).toBe(counted(S.skipped, { seeds: 7324 })));
    expect(screen.getByRole("button", { name: P.play.pod })).toBeDisabled();
    press(P.play.again);
    const other = figures({ ...START, seed: 1867 });
    const line = other.wrinkled ? S.skipped : fill(S.none, { unseen: "10" });
    await waitFor(() => expect(status()).toBe(counted(line, { seed: 1867 })));
  });

  it("solves the riddle: a round child is sown, and its harvest tells whether it hides an r", async () => {
    renderWithProviders(<PeasPage />);
    await tree();
    pick(P.play.father, P.play.genes["1"]);
    // Child 1 carries two R: a pod says little, a hundred peas all but settle it.
    await waitFor(() => expect(status()).toBe(fill(S.none, { n: "8", unseen: "10" })));
    setSlider(P.play.seeds, track(100));
    await waitFor(() => expect(status()).toBe(fill(S.ruled_out, { n: "100" })));
    // Child 3 hides an r; it is sown by pressing it in the drawing.
    press(fill(P.tree.sow, { child: "3" }));
    await waitFor(() => expect(sliderText(P.play.child)).toMatch(/^3\b/));
    setSlider(P.play.seeds, track(100));
    await waitFor(() => expect(status()).toBe(counted(S.back, { father: 1, child: 3, seeds: 100 })));
  });

  it("shows what the peas carry only when one looks inside", async () => {
    renderWithProviders(<PeasPage />);
    const drawing = await tree();
    expect(drawing.textContent).not.toMatch(/Rr/);
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(P.play.look) })));
    await waitFor(() => expect(drawing.textContent).toMatch(/Rr/));
  });

  it("dusts the child with a wrinkled one's pollen, and leaves Mendel's own plants out of the chart", async () => {
    renderWithProviders(<PeasPage />);
    await tree();
    const mendel = () => screen.getByRole("img", { name: P.view_share }).querySelector("[data-mendel]");
    expect(mendel()).not.toBeNull();
    pick(P.play.partner, P.play.partners.wrinkled);
    await waitFor(() => expect(status()).toBe(counted(S.crossed, { partner: "wrinkled" })));
    expect(mendel()).toBeNull();
    // Two wrinkled grandparents have wrinkled children only.
    pick(P.play.mother, P.play.genes["2"]);
    await waitFor(() => expect(status()).toBe(fill(S.wrinkled_child, { n: "8" })));
  });

  it("sets up Mendel's harvest and his backcross", async () => {
    renderWithProviders(<PeasPage />);
    await tree();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(counted(S.skipped, { seeds: 7324 })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(counted(S.crossed, { partner: "wrinkled", seeds: 208 })));
  });

  it("previews the three generations, no controls", async () => {
    renderWithProviders(<PeasPreview paused />);
    expect(await screen.findByLabelText(P.view_tree)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
