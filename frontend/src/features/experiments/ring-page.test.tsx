/**
 * The jumping ring's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the coil and the four rings, every
 * equation explained, a press that throws the aluminium ring to the engine's
 * height, the slit ring that stays put, the voltage that moves the figures,
 * and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RingPage } from "./ring-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { figures, type Coil, type Ring } from "./simulate/ring";

const BUILD = fixtures.defaults.ring as { coil: Coil; rings: Ring[] };
const [ALUMINIUM] = BUILD.rings;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("The jumping ring", () => {
  it("shows the coil, the four rings and the press, and explains every equation", async () => {
    renderWithProviders(<RingPage />);
    expect(await screen.findByRole("img", { name: E.ring.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: E.ring.closeup })).toBeInTheDocument();
    for (const kind of ["aluminium", "copper", "slit", "cold"] as const)
      expect(screen.getByRole("radio", { name: E.ring.kinds[kind] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.ring.play.press })).toBeEnabled();
    expect(screen.getByText(E.ring.play.waiting)).toBeInTheDocument();
    // The ring's current 90° + 58.9° behind the coil's.
    expect(screen.getByText(E.ring.scope.caption.replace("{{lag}}", "149"))).toBeInTheDocument();
    // Six in what happens, two in how it is computed, one for each of the six checks.
    expect(legends()).toHaveLength(14);
  });

  it("gives the aluminium ring's figures as the port computes them", async () => {
    renderWithProviders(<RingPage />);
    await screen.findByRole("img", { name: E.ring.view });
    const shown = figures(BUILD.coil, ALUMINIUM);
    expect(shown.launch_height_m).toBeCloseTo(1.3751, 4);
    expect(shown.float_height_m).toBeCloseTo(0.0848, 4);
    expect(
      screen.getByText(
        E.ring.change.status
          .replace("{{ring}}", E.ring.kinds.aluminium)
          .replace("{{m}}", "1.38")
          .replace("{{cm}}", "8.5"),
      ),
    ).toBeInTheDocument();
    for (const value of ["60", "22.9", "0.121", "58.9", "98", "5.3"])
      expect(screen.getByText(value)).toBeInTheDocument();
  });

  it("throws the aluminium ring 1.38 m with a press and keeps that jump for the ring", async () => {
    renderWithProviders(<RingPage />);
    await screen.findByRole("img", { name: E.ring.view });
    fireEvent.click(screen.getByRole("button", { name: E.ring.play.press }));
    // The switch is closed: no second press until it lets go.
    expect(screen.getByRole("button", { name: E.ring.play.press })).toBeDisabled();
    // The page's frames, in real time: generous waits for a busy machine.
    expect(
      await screen.findByText(E.ring.play.flew.replace("{{m}}", "1.38"), undefined, { timeout: 60_000 }),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: E.ring.play.press })).toBeEnabled(), {
      timeout: 60_000,
    });
  }, 180_000);

  it("leaves the slit ring on the coil, with no current in it", async () => {
    renderWithProviders(<RingPage />);
    await screen.findByRole("img", { name: E.ring.view });
    fireEvent.click(screen.getByRole("radio", { name: E.ring.kinds.slit }));
    expect(screen.getByText(E.ring.scope.none)).toBeInTheDocument();
    expect(screen.getByText(E.ring.change.slit.replace("{{ring}}", E.ring.kinds.slit))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: E.ring.play.press }));
    expect(await screen.findByText(E.ring.play.still)).toBeInTheDocument();
  });

  it("throws and floats the ring lower at a lower voltage", async () => {
    renderWithProviders(<RingPage />);
    await screen.findByRole("img", { name: E.ring.view });
    expect(sliderText(E.ring.change.voltage)).toMatch(/^230\b/);
    setSlider(E.ring.change.voltage, "120");
    await waitFor(() => expect(sliderText(E.ring.change.voltage)).toMatch(/^120\b/));
    expect(
      await screen.findByText(
        E.ring.change.status
          .replace("{{ring}}", E.ring.kinds.aluminium)
          .replace("{{m}}", "0.43")
          .replace("{{cm}}", "5.9"),
      ),
    ).toBeInTheDocument();
  });

  it("sets the slit ring's case up from another voltage: 230 V again, the slit ring pressed, staying put", async () => {
    renderWithProviders(<RingPage />);
    await screen.findByRole("img", { name: E.ring.view });
    setSlider(E.ring.change.voltage, "120");
    await waitFor(() => expect(sliderText(E.ring.change.voltage)).toMatch(/^120\b/));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[4]);
    expect(await screen.findByText(E.ring.play.still)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: E.ring.kinds.slit })).toBeChecked();
    expect(sliderText(E.ring.change.voltage)).toMatch(/^230\b/);
  });
});
