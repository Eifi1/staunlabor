/**
 * The jelly's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the jelly standing, slumping, liquid and never set; the two temperatures that push each
 * other along; the warming; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { JellyPage, JellyPreview } from "./jelly-page";

const J = E.jelly;
const P = J.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: J.view_scene });

beforeEach(() => mockExperiments());

describe("water that stands", () => {
  it("draws the net, the piece and the charts, every equation explained, and stands at first", async () => {
    renderWithProviders(<JellyPage />);
    await scene();
    for (const name of [J.view_melt, J.view_net]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(await screen.findByText(fill(P.status.stands, { helices: "1.23", sag: "8.7" }))).toBeInTheDocument();
    expect(screen.getByText(J.scene.stands)).toBeInTheDocument();
  });

  it("never sets with too little gelatine, and slumps with a little more", async () => {
    renderWithProviders(<JellyPage />);
    await scene();
    press(P.thin);
    expect(
      await screen.findByText(fill(P.status.never, { grams: "0.40", set: "5.0", least: "0.53" })),
    ).toBeInTheDocument();
    typeIn(`${P.gelatine} (g)`, "1");
    // 0.615 g, a hair under it in floating point.
    expect(await screen.findByText(/^0\.6[12] g/)).toBeInTheDocument();
    expect(screen.getByText(J.scene.soft)).toBeInTheDocument();
  });

  it("runs in the mouth, whether it set in the fridge or in the room", async () => {
    renderWithProviders(<JellyPage />);
    await scene();
    act(() => setSlider(P.now, 37));
    expect(await screen.findByText(fill(P.status.liquid, { helices: "0.01", runs: "26.4" }))).toBeInTheDocument();
    press(P.room);
    act(() => setSlider(P.now, 37));
    expect(await screen.findByText(new RegExp("30\\.5 °C"), { selector: "[role=status]" })).toBeInTheDocument();
  });

  it("sets anew when made colder, and is warmed along with a warmer setting", async () => {
    renderWithProviders(<JellyPage />);
    await scene();
    press(P.room);
    act(() => setSlider(P.now, 12));
    expect(sliderText(P.set)).toMatch(/^12\.0\b/);
    act(() => setSlider(P.set, 25));
    expect(sliderText(P.now)).toMatch(/^25\.0\b/);
  });

  it("stops warming when another jelly is chosen", async () => {
    renderWithProviders(<JellyPage />);
    await scene();
    press("Start");
    expect(await screen.findByRole("button", { name: "Pause" })).toBeInTheDocument();
    press(P.room);
    expect(await screen.findByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("sets a check case up, its whole jelly", async () => {
    renderWithProviders(<JellyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.gelatine)).toMatch(/^4\.70?\b/);
    expect(sliderText(P.set)).toMatch(/^20\.0\b/);
    expect(sliderText(P.now)).toMatch(/^28\.0\b/);
  });

  it("previews the jelly, without a control", async () => {
    renderWithProviders(<JellyPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
