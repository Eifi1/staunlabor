/**
 * Which magnet wins, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the table, the map and
 * the bars, every equation explained; the two balls to different magnets and to the same; a ball that balances; the bars counted; the map
 * closer; a check case by "Set it up"; the run in slow motion; the preview.
 *
 * The letting go is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for. jsdom paints no canvas: the map's picture is the port's `winner`, held to the engine in `simulate.test.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MagnetpendulumPage, MagnetpendulumPreview } from "./magnetpendulum-page";

const X = E.magnetpendulum;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const table = () => screen.findByRole("img", { name: X.view_table });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** One of a choice's options, by the choice's name and the option's, whose space is a hard one. */
const choose = (group: string, option: string) => {
  const options = within(screen.getByRole("radiogroup", { name: group }));
  act(() => fireEvent.click(options.getByRole("radio", { name: (name) => plain(name) === option })));
};
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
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
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("which magnet wins", () => {
  it("draws the table, the map and the bars, every equation explained, and waits", async () => {
    renderWithProviders(<MagnetpendulumPage />);
    await table();
    expect(screen.getByRole("img", { name: X.view_map })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_share })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready, { nudge: "1 mm" });
  });

  it("sends two balls a millimetre apart to different magnets, a tenth of one to the same", async () => {
    renderWithProviders(<MagnetpendulumPage />);
    await table();
    press(P.release);
    says(P.status.other, { magnet: "A", twin: "B", nudge: "1 mm" });
    choose(P.nudge, "0.1 mm");
    says(P.status.ready, { nudge: "0.1 mm" });
    press(P.release);
    says(P.status.same, { magnet: "A", nudge: "0.1 mm" });
  });

  it("leaves a ball balancing between two magnets", async () => {
    renderWithProviders(<MagnetpendulumPage />);
    await table();
    press(P.starts.balance);
    press(P.release);
    says(P.status.edge_first, { twin: "A" });
  });

  it("counts the doubtful starts", async () => {
    renderWithProviders(<MagnetpendulumPage />);
    await table();
    const bars = screen.getByRole("img", { name: X.view_share });
    await waitFor(() => expect(plain(bars.textContent)).toContain("79.0 %"), { timeout: 60_000 });
    expect(plain(bars.textContent)).toContain("11.5 %");
  }, 180_000);

  it("looks closer at the start, and the sliders grow finer", async () => {
    renderWithProviders(<MagnetpendulumPage />);
    await table();
    choose(P.width, "4 cm");
    expect(screen.getByRole("slider", { name: P.x_cm })).toHaveAttribute("min", "10");
    setSlider(P.x_cm, 12.01);
    expect(sliderText(P.x_cm)).toMatch(/^12\.01\b/);
    says(P.status.ready, { nudge: "1 mm" });
  });

  it("sets up the paper's start far out, and the map widens", async () => {
    renderWithProviders(<MagnetpendulumPage />);
    await table();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.y_cm)).toMatch(/^[\u2212-]40/);
    press(P.release);
    says(P.status.same, { magnet: "A", nudge: "1 mm" });
  });

  it("begins with nothing decided when it moves", async () => {
    motion(false);
    renderWithProviders(<MagnetpendulumPage />);
    await table();
    press(P.release);
    says(P.status.ready, { nudge: "1 mm" });
  });

  it("previews the table, no controls", async () => {
    renderWithProviders(<MagnetpendulumPreview paused />);
    expect(await table()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
