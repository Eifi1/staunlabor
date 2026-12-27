/**
 * The page of the pendulum that always takes the same time against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; both pendulums waiting at first; a minute on the wide
 * one well behind on a free string and in step between the cheeks, ahead between cheeks too big, never "0.0000 swings"; the narrow swing never
 * wider than the wide one; the check cases' "Set it up"; the preview.
 *
 * The clock is moved by the page's own minute, so no frame has to be waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CycloidpendulumPage, CycloidpendulumPreview } from "./cycloidpendulum-page";

const X = E.cycloidpendulum;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("the pendulum that always takes the same time", () => {
  it("draws both pendulums waiting, every equation explained", async () => {
    renderWithProviders(<CycloidpendulumPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_rate })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(fill(P.status.wait, { wide: "50", narrow: "10" }))).toBeInTheDocument();
  });

  it("leaves the wide pendulum 1.36 swings behind after a minute on free strings", async () => {
    renderWithProviders(<CycloidpendulumPage />);
    await scene();
    press(P.minute);
    expect(await screen.findByText(fill(P.status.behind, { seconds: "60", lag: "1.36" }))).toBeInTheDocument();
  });

  it("keeps the two in step between the cheeks, and lets both go anew when the cheeks come", async () => {
    renderWithProviders(<CycloidpendulumPage />);
    await scene();
    press(P.minute);
    press(P.add);
    expect(await screen.findByText(fill(P.status.wait, { wide: "50", narrow: "10" }))).toBeInTheDocument();
    press(P.minute);
    expect(await screen.findByText(fill(P.status.step, { seconds: "60", period: "2.006" }))).toBeInTheDocument();
    expect(screen.getByText(P.never)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.remove })).toBeInTheDocument();
  });

  it("sends the wide pendulum ahead between cheeks too big", async () => {
    renderWithProviders(<CycloidpendulumPage />);
    await scene();
    setSlider(P.cheeks, "110");
    press(P.minute);
    expect(await screen.findByText(fill(P.status.ahead, { seconds: "60", lag: "0.14" }))).toBeInTheDocument();
  });

  it("says less than a thousandth of a swing where the lag would print as naught", async () => {
    renderWithProviders(<CycloidpendulumPage />);
    await scene();
    setSlider(P.cheeks, "95");
    setSlider(P.wide, "4");
    setSlider(P.narrow, "3");
    press(P.minute);
    expect(await screen.findByText(fill(P.status.barely, { seconds: "60", lag: "0.001" }))).toBeInTheDocument();
  });

  it("takes the narrow swing along when the wide one becomes smaller", async () => {
    renderWithProviders(<CycloidpendulumPage />);
    await scene();
    setSlider(P.wide, "5");
    await waitFor(() => expect(sliderText(P.narrow)).toMatch(/^5\b/));
    press(P.minute);
    expect(await screen.findByText(fill(P.status.step, { seconds: "60", period: "2.007" }))).toBeInTheDocument();
  });

  it("sets up the widest swing between the cheeks and waits", async () => {
    renderWithProviders(<CycloidpendulumPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(fill(P.status.wait, { wide: "70", narrow: "10" }))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.cheeks)).toMatch(/^100\b/));
  });

  it("previews both pendulums, no controls", async () => {
    renderWithProviders(<CycloidpendulumPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
