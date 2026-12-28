/**
 * The page of the bubble that turns black against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * bubble, the chart and the two waves, every equation explained; the small black top and Newton's orange at first; the button that
 * drains the bubble until the spot is black; the thick and the pale film; the check cases' "Set it up"; time running; the preview.
 * The canvas itself is not drawn in jsdom: the colours are held to the engine by `simulate.test.ts`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BubblecoloursPage, BubblecoloursPreview } from "./bubblecolours-page";

const P = E.bubblecolours;
const S = P.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (top: string, spot: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(`${top} ${spot}`)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const bubble = () => screen.findByRole("img", { name: P.view_bubble });
const START = [
  fill(S.cap, { time: "40", edge: "98" }),
  fill(S.spot, { thick: "146", colour: P.play.colours.orange, order: "1" }),
] as const;

beforeEach(() => {
  mockExperiments();
});

describe("the soap bubble that turns black", () => {
  it("draws the bubble, the chart and the two waves, every equation explained, a small black top at first", async () => {
    renderWithProviders(<BubblecoloursPage />);
    await bubble();
    expect(screen.getByRole("img", { name: P.view_chart })).toHaveTextContent("146");
    // Three waves in each of the two cases.
    expect(screen.getByRole("img", { name: P.view_waves }).querySelectorAll("polyline")).toHaveLength(6);
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await said(...START);
  });

  it("drains the bubble until the spot is black", async () => {
    renderWithProviders(<BubblecoloursPage />);
    await bubble();
    press(P.play.to_black);
    await said(fill(S.cap, { time: "106", edge: "80" }), fill(S.black, { thick: "4" }));
  });

  it("has no strong colour where the film is thick, and never a black foot", async () => {
    renderWithProviders(<BubblecoloursPage />);
    await bubble();
    setSlider(P.play.time, 10);
    await said(fill(S.none, { time: "10" }), fill(S.pale, { thick: "1,000" }));
    setSlider(P.play.spot, 0);
    await said(fill(S.none, { time: "10" }), fill(S.full, { thick: "4,000" }));
    expect(screen.getByRole("button", { name: P.play.to_black })).toBeDisabled();
    expect(screen.getByText(plain(P.play.black_later))).toBeInTheDocument();
  });

  it("sets up the check case seen from the side", async () => {
    renderWithProviders(<BubblecoloursPage />);
    await bubble();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.play.view)).toMatch(/^0/));
    expect(sliderText(P.play.spot)).toMatch(/^97/);
  });

  it("lets time run once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<BubblecoloursPage />);
    await bubble();
    expect(sliderText(P.play.time)).toMatch(/^40/);
    press("Run");
    await waitFor(() => expect(sliderText(P.play.time)).not.toMatch(/^40/), { timeout: 60_000 });
  });

  it("holds still once the reader is in the field of the time, so that nothing writes over what he types", async () => {
    renderWithProviders(<BubblecoloursPage />);
    await bubble();
    press("Run");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: `${P.play.time} (s)` })));
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
  });

  it("previews the draining bubble, no controls", async () => {
    renderWithProviders(<BubblecoloursPreview paused />);
    expect(await bubble()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
