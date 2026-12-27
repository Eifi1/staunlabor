/**
 * The page of the raw and the boiled egg against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; both turning before the stop; what
 * comes back after a fifth of a second, after a longer hold, and with a stiff inside nothing; the check
 * cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a run stands at its end at once, so no frame has
 * to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EggspinPage, EggspinPreview } from "./eggspin-page";

const X = E.eggspin;
const P = X.play;
/** Every status region's words: the kit's tiles have empty ones, the page's line is among them. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const free = (back: string) => P.status.free.replace("{{back}}", back);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));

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
  vi.unstubAllGlobals();
});

describe("the raw and the boiled egg", () => {
  it("draws both eggs and the three charts, every equation explained, both turning at first", async () => {
    renderWithProviders(<EggspinPage />);
    const drawn = within(await scene());
    for (const name of [X.view_speed, X.view_hold, X.view_thickness]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(statuses()).toContain(P.status.turning);
    // 8 rad/s, the raw one and the boiled one.
    expect(drawn.getAllByText(/1\.27/)).toHaveLength(2);
    expect(sliderText(P.hold)).toMatch(/^0\.20/);
  });

  it("lets go: the raw egg comes back to 43 %, the boiled one stays", async () => {
    renderWithProviders(<EggspinPage />);
    const drawn = within(await scene());
    go();
    await waitFor(() => expect(statuses()).toContain(free("43")));
    expect(drawn.getAllByText(/0\.00/)).toHaveLength(1);
    expect(drawn.getAllByText(/0\.5[45]/)).toHaveLength(1);
  });

  it("gives back less after a longer hold, and waits again when a slider moves", async () => {
    renderWithProviders(<EggspinPage />);
    await scene();
    go();
    await waitFor(() => expect(statuses()).toContain(free("43")));
    setSlider(P.hold, "1");
    await waitFor(() => expect(statuses()).toContain(P.status.turning));
    go();
    await waitFor(() => expect(statuses()).toContain(free("15")));
  });

  it("can hardly tell a stiff raw egg from a boiled one", async () => {
    renderWithProviders(<EggspinPage />);
    await scene();
    setSlider(P.viscosity, "10");
    await waitFor(() => expect(sliderText(P.viscosity)).toMatch(/^10/));
    go();
    await waitFor(() => expect(statuses()).toContain(P.status.hardly.replace("{{hold}}", "0.20")));
  });

  it("sets up the check of the half and lets go", async () => {
    renderWithProviders(<EggspinPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()).toContain(free("48")));
    expect(sliderText(P.before)).toMatch(/^30/);
  });

  it("previews both eggs, no controls", async () => {
    renderWithProviders(<EggspinPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
