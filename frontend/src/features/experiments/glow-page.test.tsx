/**
 * The page of the glowing body against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; red
 * steel, a bulb, the sun with green in the lead and still white, a body too cold to be
 * seen; the account without quanta; heating up; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlowPage, GlowPreview } from "./glow-page";

const X = E.glow;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const told = (line: string) => screen.findByText(line);
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const ball = (view: HTMLElement) => view.querySelector('[data-part="body"]');
/** The temperature slider's place for so many kelvin: its track is logarithmic, 300 to 12 000. */
const track = (kelvin: number) => Math.log(kelvin / 300) / Math.log(40);

beforeEach(() => mockExperiments());

describe("first red, then white, never green", () => {
  it("draws the body, the whole light and the trick, every equation explained, red steel at first", async () => {
    renderWithProviders(<GlowPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_curve })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_lead })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(await told(fill(P.status.red, { n: "1,200" }))).toBeInTheDocument();
    expect(sliderText(P.temperature)).toMatch(/^1.?100\b/);
  });

  it("goes from the bulb's orange through a white led by green to the bluish white of Sirius", async () => {
    renderWithProviders(<GlowPage />);
    await scene();
    choose(P.bodies.bulb);
    expect(await told(fill(P.status.warm, { n: "6.1" }))).toBeInTheDocument();
    choose(P.bodies.sun);
    expect(await told(fill(P.status.green, { share: "88" }))).toBeInTheDocument();
    choose(P.bodies.sirius);
    expect(await told(fill(P.status.blue, { n: "2.2" }))).toBeInTheDocument();
    setSlider(P.temperature, track(6000));
    expect(await told(fill(P.status.white, { share: "84" }))).toBeInTheDocument();
  });

  it("shows nothing of a body too cold to glow, until it is reckoned without quanta", async () => {
    renderWithProviders(<GlowPage />);
    const view = await scene();
    choose(P.bodies.you);
    expect(await told(fill(P.status.cold, { peak: "9.4" }))).toBeInTheDocument();
    expect(screen.getByText(X.scene.nothing)).toBeInTheDocument();
    expect(ball(view)).toHaveAttribute("fill-opacity", "0");
    choose(P.laws.old);
    expect(await told(fill(P.status.old, { n: "1.5" }))).toBeInTheDocument();
    expect(screen.queryByText(X.scene.nothing)).not.toBeInTheDocument();
    expect(screen.getByText(P.power_old)).toBeInTheDocument();
    expect(ball(view)).toHaveAttribute("fill", "rgb(148 177 255)");
    expect(ball(view)).toHaveAttribute("fill-opacity", "1");
  });

  it("heats up from the dark when asked, and stops when the reader sets a temperature", async () => {
    renderWithProviders(<GlowPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: P.heat })));
    await waitFor(() => expect(sliderText(P.temperature)).toMatch(/^7\d\d\b/));
    setSlider(P.temperature, track(3000));
    await waitFor(() => expect(sliderText(P.temperature)).toMatch(/^3.?000\b/));
    await act(() => new Promise((done) => setTimeout(done, 80)));
    expect(sliderText(P.temperature)).toMatch(/^3.?000\b/);
  });

  it("sets a check case up, its temperature and its account", async () => {
    renderWithProviders(<GlowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.temperature)).toMatch(/^300\b/));
    expect(screen.getByRole("radio", { name: P.laws.old })).toBeChecked();
  });

  it("previews the body heating up, without a control", async () => {
    renderWithProviders(<GlowPreview paused />);
    const view = await scene();
    expect(ball(view)?.getAttribute("fill-opacity")).not.toBe("0");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
