/**
 * The page of the neutron's brake against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained, the neutron on its way to hydrogen; the end; one hit in the middle; lead; a new neutron; a
 * check case's "Set it up"; hit by hit for a reader who asked for reduced motion; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom Run makes one whole hit, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NeutronbrakePage, NeutronbrakePreview } from "./neutronbrake-page";
import { energyText, threeDigits } from "./neutronbrake-views";
import { figures, journey, type Setup } from "./simulate/neutronbrake";

const X = E.neutronbrake;
const S = X.play.status;
const START: Setup = { nucleus: "hydrogen", way: "chance", offset: 0, seed: 1942, hits: 0 };
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The page's line for a setting, from the port and the catalogue. */
const line = (change: Partial<Setup>) => {
  const setup = { ...START, ...change };
  const way = journey(setup);
  const f = figures(setup, way);
  const begun = figures({ ...setup, hits: 0 }, way).speed_km_s;
  const values: Record<string, string> = {
    hits: f.hits.toLocaleString("en"),
    total: f.total.toLocaleString("en"),
    energy: energyText(f.energy_ev, "en"),
    speed: threeDigits(f.speed_km_s, "en"),
    share: threeDigits((100 * f.speed_km_s) / begun, "en"),
  };
  return plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), S[f.state]));
};
/** The page's own line among the status regions: the kit's tiles have some, too. */
const says = (change: Partial<Setup>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(line(change)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the neutron's brake", () => {
  it("shows a fast neutron before its first hit, every equation explained", async () => {
    renderWithProviders(<NeutronbrakePage />);
    const view = await drawing();
    expect(view).toHaveTextContent(X.play.nuclei.hydrogen);
    expect(view).not.toHaveTextContent(X.scene.after);
    for (const name of [X.view_journey, X.view_transfer]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says({});
  });

  it("goes to the end, where the neutron is as slow as a room is warm", async () => {
    renderWithProviders(<NeutronbrakePage />);
    const view = await drawing();
    press(X.play.end);
    await says({ hits: 19 });
    expect(view).toHaveTextContent(X.scene.after);
  });

  it("stops in one hit in the middle of hydrogen, and hardly slows off lead", async () => {
    renderWithProviders(<NeutronbrakePage />);
    await drawing();
    choose(X.play.way_aimed);
    press(X.play.end);
    await says({ way: "aimed", hits: 1 });
    expect(line({ way: "aimed", hits: 1 })).toBe(plain(S.stopped));
    choose(X.play.nuclei.lead);
    setSlider(X.play.hits, 1);
    await says({ nucleus: "lead", way: "aimed", hits: 1 });
    setSlider(X.play.offset, 0.5);
    await says({ nucleus: "lead", way: "aimed", offset: 0.5 });
  });

  it("goes hit by hit for a reader without motion, and back to the start", async () => {
    renderWithProviders(<NeutronbrakePage />);
    await drawing();
    press(PLAY.start);
    await says({ hits: 1 });
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    await says({});
  });

  it("sends a new neutron", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<NeutronbrakePage />);
    await drawing();
    press(X.play.again);
    await says({ seed: 2_147_483_648 });
  });

  it("sets up the case of lead hit in the middle", async () => {
    renderWithProviders(<NeutronbrakePage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, the mark's speed without a setting.
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says({ nucleus: "lead", way: "aimed", hits: 1 });
  });

  it("previews the hits, no controls", async () => {
    renderWithProviders(<NeutronbrakePreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
