/**
 * The page of the two protons against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained, the LHC's beam onto a proton at rest; head-on; the energy at its ends and at the page's buttons; back to
 * before the collision; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom Run shows the collision done, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ColliderPage, ColliderPreview } from "./collider-page";
import { energyText } from "./collider-views";
import { figures, type Setup } from "./simulate/collider";

const X = E.collider;
const START: Setup = { way: "resting", beam_gev: 6800 };
const plain = (text: string) => text.replaceAll("\u00a0", " ");
type Enough = keyof typeof X.play.enough;
/** The page's line for a setting, from the port and the catalogue. */
const line = (change: Partial<Setup>, enough: Enough) => {
  const setup = { ...START, ...change };
  const says = X.play.status[setup.way]
    .replaceAll("{{beam}}", energyText(setup.beam_gev, "en"))
    .replaceAll("{{free}}", energyText(figures(setup).free_gev, "en"));
  return plain(`${says} ${X.play.enough[enough]}`);
};
/** The page's own line among the status regions: the kit's tiles have some, too. */
const says = (change: Partial<Setup>, enough: Enough) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(line(change, enough)),
  );
const press = (name: string) =>
  act(() => fireEvent.click(screen.getByRole("button", { name: (found) => plain(found) === plain(name) })));
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const drawing = () => screen.findByRole("img", { name: X.view_hit });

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

describe("two protons that collide", () => {
  it("shows the LHC's beam onto a proton at rest, every equation explained", async () => {
    renderWithProviders(<ColliderPage />);
    expect(await drawing()).toHaveTextContent(X.scene.rests);
    for (const name of [X.view_ladder, X.view_match]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says({}, "z");
  });

  it("frees all of the energy head-on, enough for a Higgs particle", async () => {
    renderWithProviders(<ColliderPage />);
    const view = await drawing();
    choose(X.play.way_headon);
    await says({ way: "headon" }, "higgs");
    expect(view).toHaveTextContent(X.scene.nothing_onward);
  });

  it("follows the energy to its lowest and to the Bevatron's", async () => {
    renderWithProviders(<ColliderPage />);
    await drawing();
    // Typed: the track is logarithmic.
    const field = screen.getByRole("textbox", { name: `${X.play.beam} (GeV)` });
    fireEvent.change(field, { target: { value: "0.1" } });
    fireEvent.blur(field);
    await says({ beam_gev: 0.1 }, "none");
    press(X.play.bevatron);
    await says({ beam_gev: 6.2 }, "antiproton");
    press(X.play.lhc);
    await says({}, "z");
  });

  it("sets just enough for a Higgs particle, either way", async () => {
    renderWithProviders(<ColliderPage />);
    await drawing();
    press(X.play.higgs);
    await says({ beam_gev: 8604 }, "higgs");
    choose(X.play.way_headon);
    press(X.play.higgs);
    await says({ way: "headon", beam_gev: 62.6 }, "higgs");
  });

  it("goes back to before the collision, and shows it done", async () => {
    renderWithProviders(<ColliderPage />);
    const view = await drawing();
    const done = view.querySelectorAll("circle").length;
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    // The two protons alone.
    await waitFor(() => expect(view.querySelectorAll("circle")).toHaveLength(2));
    press(PLAY.start);
    await waitFor(() => expect(view.querySelectorAll("circle")).toHaveLength(done));
  });

  it("sets up the case of the first antiproton", async () => {
    renderWithProviders(<ColliderPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, the collisions a second without a setting.
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await says({ beam_gev: 5.63 }, "antiproton");
  });

  it("previews the collision, no controls", async () => {
    renderWithProviders(<ColliderPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
