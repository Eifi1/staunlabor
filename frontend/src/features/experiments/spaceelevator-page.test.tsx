/**
 * The rope into space's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the measured nanotubes at the start, steel heavier than the Earth, the nanotubes
 * hoped for that would do evenly thick; the cabin's weight on the way up and at a shorter rope's end; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpaceelevatorPage, SpaceelevatorPreview } from "./spaceelevator-page";

const P = E.spaceelevator;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value in, as on a logarithmic track, where a slider's place is not its value. */
const type = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => {
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value } });
    fireEvent.blur(box);
  });
};
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the rope into space", () => {
  it("draws the rope, the even rope's stress and the materials, every equation explained", async () => {
    renderWithProviders(<SpaceelevatorPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_taper })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.tapered, { times: "18.7", load: "1", rope: "762 t" }));
  });

  it("finds a steel rope heavier than the Earth, and one of the nanotubes hoped for fit even evenly thick", async () => {
    renderWithProviders(<SpaceelevatorPage />);
    await scene();
    press(P.play.steel);
    expect(status()).toContain(S.earth);
    press(P.play.hoped);
    expect(status()).toContain(fill(S.even, { load: "1", rope: "44.6 t" }));
    press(P.play.bundle);
    expect(status()).toContain(fill(S.tapered, { times: "18.7", load: "1", rope: "762 t" }));
  });

  it("weighs the cabin on its way up, and keeps it on a rope made shorter", async () => {
    renderWithProviders(<SpaceelevatorPage />);
    await scene();
    expect(screen.getByText(fill(P.scene.falls, { km: "400", pct: "88.5" }))).toBeInTheDocument();
    setSlider(P.play.place, 100_000);
    expect(screen.getByText(fill(P.scene.flung, { km: "100,000", pct: "5.4" }))).toBeInTheDocument();
    setSlider(P.play.top, 60_000);
    expect(sliderText(P.play.place)).toMatch(/^60,?000/);
  });

  it("carries twice the load on twice the rope", async () => {
    renderWithProviders(<SpaceelevatorPage />);
    await scene();
    type(P.play.load, "t", "2");
    expect(status()).toContain(fill(S.tapered, { times: "18.7", load: "2", rope: "1,524 t" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<SpaceelevatorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.play.density)).toMatch(/^1,?500/);
    expect(status()).toContain(fill(S.tapered, { times: "4.3", load: "1", rope: "97.4 t" }));
  });

  it("previews the climbing cabin, no controls", async () => {
    renderWithProviders(<SpaceelevatorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
