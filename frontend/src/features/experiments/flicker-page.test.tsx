/**
 * The steady light's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the lamp that flickers at 30 Hz, on the edge at its limit and steady at 100; the
 * film, steady at 48 on a dim screen; the small swing seen at no rate; the images a jumping gaze lays side by side; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlickerPage, FlickerPreview } from "./flicker-page";

const X = E.flicker;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** On a logarithmic track the value is typed: the slider's own scale is the kit's. */
const type = (name: string, value: string) => {
  const field = screen.getByRole("textbox", { name });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
const FLICKERS = fill(S.flickers, { rate: "30", ripple: "21", limit: "59" });

beforeEach(() => {
  mockExperiments();
});

describe("the light that holds still", () => {
  it("draws the light, the chart, the gaze and the trick, every equation explained, and flickers at 30 Hz", async () => {
    renderWithProviders(<FlickerPage />);
    await scene();
    for (const name of [X.view_chart, X.view_gaze, X.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five for the eye, one for the gaze, one for the light on the retina, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(FLICKERS);
  });

  it("is on the edge at its limit and steady on the mains", async () => {
    renderWithProviders(<FlickerPage />);
    await scene();
    press(X.play.to_limit);
    expect(status()).toContain(fill(S.edge, { rate: "58.9" }));
    press(X.play.mains);
    expect(status()).toContain(fill(S.steady, { rate: "100", ripple: "0.056", limit: "59" }));
    expect(screen.getByText(X.play.needed_over)).toBeInTheDocument();
    expect(screen.getByText(fill(X.chart.above, { n: "100" }))).toBeInTheDocument();
  });

  it("shows each frame of a film twice on a dim screen and is steady; as bright as a monitor it flickers", async () => {
    renderWithProviders(<FlickerPage />);
    await scene();
    press(X.play.twice);
    expect(status()).toContain(fill(S.steady, { rate: "48", ripple: "0.59", limit: "43" }));
    type(`${X.play.luminance} (cd/m²)`, "200");
    expect(status()).toContain(fill(S.flickers, { rate: "48", ripple: "2.78", limit: "59" }));
  });

  it("is seen at no rate where the light is dim and hardly swings", async () => {
    renderWithProviders(<FlickerPage />);
    await scene();
    type(`${X.play.luminance} (cd/m²)`, "0.5");
    setSlider(X.play.swing, 2);
    // A hard swing's fundamental is a little stronger, and is seen at some rates below the slider's.
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.soft })));
    expect(status()).toContain(S.never);
    expect(screen.getByRole("button", { name: X.play.to_limit })).toBeDisabled();
  });

  it("lays the flashes further apart, the faster the gaze jumps", async () => {
    renderWithProviders(<FlickerPage />);
    await scene();
    press(X.play.twice);
    expect(screen.getByText("9.4")).toBeInTheDocument();
    setSlider(X.gaze.speed, 700);
    expect(screen.getByText("14.6")).toBeInTheDocument();
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<FlickerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("radio", { name: X.play.soft })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.gaze.speed)).toMatch(/^449/);
    expect(status()).toContain(fill(S.steady, { rate: "1,000", ripple: "< 0.001", limit: "59" }));
  });

  it("previews the lamp's curve, no controls", async () => {
    renderWithProviders(<FlickerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
