/**
 * The page of the star that becomes a top against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the scene, the chart and
 * the trick, every equation explained; the core before its fall at first,
 * standing; the Crab pulsar and its age; a core that hangs; the age only for a
 * neutron star; the check cases' "Set it up"; the fall; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PulsarPage, PulsarPreview } from "./pulsar-page";

const P = E.pulsar;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's number box: the input of a logarithmic track holds a position, not the value. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};
const scene = () => screen.findByRole("img", { name: P.view_scene });
/** The scene's two beams: only a neutron star has them. */
const beams = (view: HTMLElement) => view.querySelectorAll("path");

beforeEach(() => {
  mockExperiments();
});

describe("the star that becomes a top", () => {
  it("draws the scene, the chart and the trick, every equation explained, the core at first", async () => {
    renderWithProviders(<PulsarPage />);
    const view = await scene();
    expect(beams(view)).toHaveLength(0);
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(1);
    expect(screen.getByRole("img", { name: P.view_halves }).querySelectorAll("circle")).toHaveLength(3);
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.core, { km: "1,350", period: "100.0 s" });
    expect(screen.getByText(P.model.real)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("goes to the Crab pulsar, 30 turns a second after 937 years, and back to its birth", async () => {
    renderWithProviders(<PulsarPage />);
    const view = await scene();
    press(P.play.crab);
    await said(S.braked, { age: "937", rate: "30" });
    expect(beams(view)).toHaveLength(2);
    setSlider(P.play.age, "0");
    await said(S.star, { km: "12", rate: "59", times: "12,656" });
  });

  it("lets a core that turns too fast hang, without beams or age", async () => {
    renderWithProviders(<PulsarPage />);
    const view = await scene();
    typeIn(P.play.radius, "km", "12");
    await said(S.star, { km: "12", rate: "127", times: "12,656" });
    expect(screen.getByRole("slider", { name: P.play.age })).toBeEnabled();
    typeIn(P.play.core, "s", "5");
    await said(S.hung, { km: "28.2", rate: "457" });
    expect(beams(view)).toHaveLength(0);
    expect(screen.getByRole("slider", { name: P.play.age })).toBeDisabled();
  });

  it("shrinks to half the radius: four times as fast", async () => {
    renderWithProviders(<PulsarPage />);
    await scene();
    typeIn(P.play.radius, "km", "675");
    await said(S.shrinking, { km: "675", times: "4.0", period: "25.0 s" });
  });

  it("sets up the check case of the simulated core", async () => {
    renderWithProviders(<PulsarPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await said(S.star, { km: "12", rate: "1,209", times: "12,656" });
  });

  it("lets the core fall in once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<PulsarPage />);
    await scene();
    press("Run");
    await waitFor(() => expect(screen.queryByText(fill(S.core, { km: "1,350", period: "100.0 s" }))).toBeNull(), {
      timeout: 60_000,
    });
  });

  it("previews the fall, no controls", async () => {
    renderWithProviders(<PulsarPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
