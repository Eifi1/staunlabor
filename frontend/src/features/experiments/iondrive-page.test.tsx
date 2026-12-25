/**
 * The page of the push like two sheets of paper against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the race on four of its days; a slow and a fast
 * jet; the check cases' "Set it up"; and the preview. The race itself is not run here: its day is typed.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IondrivePage, IondrivePreview } from "./iondrive-page";

const X = E.iondrive;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => mockExperiments());

describe("the push like two sheets of paper", () => {
  it("draws the race and both charts, every equation explained, waiting at its start", async () => {
    renderWithProviders(<IondrivePage />);
    await scene();
    for (const label of [X.view_chart, X.view_trick]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.start, { chemical: "489", mn: "92", times: "5,304" }));
    expect(screen.getByText(fill(X.scene.sheets, { mn: "92", n: "1.9" }))).toBeInTheDocument();
  });

  it("falls behind, gets faster, draws ahead and empties its tank", async () => {
    renderWithProviders(<IondrivePage />);
    await scene();
    typeIn(X.play.day, "100");
    expect(status()).toContain(fill(S.behind, { v: "0.66", chemical: "1.31", lead: "8.5", min: "44" }));
    typeIn(X.play.day, "270");
    expect(status()).toContain(fill(S.faster, { v: "1.82", chemical: "1.31", lead: "9.6", day: "390" }));
    typeIn(X.play.day, "1000");
    expect(status()).toContain(fill(S.ahead, { v: "7.36", lead: "191.8", kg: "260" }));
    typeIn(X.play.day, "1635");
    expect(status()).toContain(fill(S.over, { v: "13.16", times: "10.0", need: "57.7" }));
  });

  it("pushes harder with a slow jet and goes further with a fast one", async () => {
    renderWithProviders(<IondrivePage />);
    await scene();
    press(X.play.slow);
    expect(sliderText(X.play.voltage)).toMatch(/^500\b/);
    expect(screen.getByText(fill(X.scene.sheets, { mn: "114", n: "2.3" }))).toBeInTheDocument();
    press(X.play.fast);
    expect(screen.getByText(fill(X.scene.sheets, { mn: "68", n: "1.4" }))).toBeInTheDocument();
    press(X.play.dawn);
    expect(sliderText(X.play.voltage)).toMatch(/^1,?100\b/);
  });

  it("sets up Dawn's 270 days", async () => {
    renderWithProviders(<IondrivePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.day)).toMatch(/^270\b/);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.power)).toMatch(/^4,?263\b/);
    expect(status()).toContain(fill(S.start, { chemical: "489", mn: "164", times: "2,979" }));
  });

  it("previews the race, no controls", async () => {
    renderWithProviders(<IondrivePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
