/**
 * The page of the hose that takes three people against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the B nozzle is too much for one by the rule of
 * thumb and not for two; shut it does not push; the C nozzle, a lean beyond the drawing; a check case's "Set it up"; and
 * the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FirehosePage, FirehosePreview } from "./firehose-page";

const X = E.firehose;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the hose that takes three people", () => {
  it("draws the hose, the chart and the trick, every equation explained, and is too much for one", async () => {
    renderWithProviders(<FirehosePage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.push, { water: "12.1", n: "383", kg: "39" }));
    expect(status()).toContain(fill(S.over, { each: "383" }));
  });

  it("is within the rule of thumb for two, and for three", async () => {
    renderWithProviders(<FirehosePage />);
    await scene();
    pick("2");
    expect(status()).toContain(fill(S.within, { each: "191" }));
    pick("3");
    expect(status()).toContain(fill(S.within, { each: "128" }));
  });

  it("does not push while it is shut", async () => {
    renderWithProviders(<FirehosePage />);
    await scene();
    pick(X.play.shut);
    expect(status()).toContain(fill(S.shut, { t: "2,209" }));
    expect(screen.getByText(X.play.no_push)).toBeInTheDocument();
    expect(screen.queryByText(fill(X.play.on_water, { n: "0" }))).not.toBeInTheDocument();
    pick(X.play.open);
    expect(status()).toContain(fill(S.over, { each: "383" }));
  });

  it("sets the C nozzle, which one can hold, and says when a lean is more than is drawn", async () => {
    renderWithProviders(<FirehosePage />);
    await scene();
    press(X.play.nozzle_c);
    expect(sliderText(X.play.jet)).toMatch(/^12\.0\b/);
    expect(status()).toContain(fill(S.within, { each: "113" }));
    expect(screen.queryByText(X.play.lean_far)).not.toBeInTheDocument();
    press(X.play.nozzle_b);
    typeIn(`${X.play.pressure} (bar)`, "10");
    expect(status()).toContain(fill(S.over, { each: "766" }));
    expect(screen.getByText(X.play.lean_far)).toBeInTheDocument();
  });

  it("sets up the push one person can hold alone, and the three people", async () => {
    renderWithProviders(<FirehosePage />);
    await scene();
    pick(X.play.shut);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.jet)).toMatch(/^24\.4\b/);
    expect(status()).toContain("334 N");
    expect(status()).not.toContain(fill(S.shut, { t: "2,209" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(S.within, { each: "128" }));
  });

  it("previews three people as the pressure climbs, no controls", async () => {
    renderWithProviders(<FirehosePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
