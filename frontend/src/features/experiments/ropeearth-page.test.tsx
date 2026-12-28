/**
 * The page of a rope round the Earth against the engine's defaults (`src/test/experiments.ts`): the ball with its rope, the chart and the
 * square, every equation explained; the same height round every ball; the rope pulled up at one point; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RopeearthPage, RopeearthPreview } from "./ropeearth-page";

const X = E.ropeearth;
const { balls, lifts, status } = X.play;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
      plain(fill(line, values)),
    ),
  );
const view = () => screen.findByRole("img", { name: X.view_rope });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("a rope round the Earth", () => {
  it("draws the ball, the chart and the square, every equation explained, a metre longer", async () => {
    renderWithProviders(<RopeearthPage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_corner })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(status.even, { ball: balls.earth, extra: "1 m", height: "15.9 cm" });
  });

  it("rises just as high round every other ball", async () => {
    renderWithProviders(<RopeearthPage />);
    await view();
    for (const ball of [balls.football, balls.atomium, balls.moon, balls.sun]) {
      pick(ball);
      await says(status.even, { ball, extra: "1 m", height: "15.9 cm" });
    }
  });

  it("rises the higher the larger the ball when it is pulled up at one point", async () => {
    renderWithProviders(<RopeearthPage />);
    await view();
    pick(lifts.point);
    await says(status.point, { ball: balls.earth, extra: "1 m", height: "121.5 m", touch: "39.4 km" });
    pick(balls.football);
    await says(status.point, { ball: balls.football, extra: "1 m", height: "55.4 cm", touch: "15.4 cm" });
    pick(balls.sun);
    await says(status.point, { ball: balls.sun, extra: "1 m", height: "580.5 m", touch: "898.8 km" });
  });

  it("takes ten metres of rope, typed", async () => {
    renderWithProviders(<RopeearthPage />);
    await view();
    const field = screen.getByRole("textbox", { name: `${X.play.extra} (m)` });
    act(() => {
      fireEvent.change(field, { target: { value: "10" } });
      fireEvent.blur(field);
    });
    await says(status.even, { ball: balls.earth, extra: "10 m", height: "1.6 m" });
  });

  it("sets up a check case", async () => {
    renderWithProviders(<RopeearthPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The fifth: a millimetre more, pulled up at one point.
    act(() => fireEvent.click(buttons[4]));
    await says(status.point, { ball: balls.earth, extra: "0.001 m", height: "1.2 m", touch: "3,937 m" });
  });

  it("changes the square's size by the slider", async () => {
    renderWithProviders(<RopeearthPage />);
    await view();
    setSlider(X.corner.slider, "100");
    await waitFor(() => expect(sliderText(X.corner.slider)).toMatch(/^100/));
  });

  it("previews the ball, no controls", async () => {
    renderWithProviders(<RopeearthPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
