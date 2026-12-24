/**
 * The page of the shrew that is always eating against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the scene, the two charts, every equation explained; the shrew that eats its own
 * weight; the elephant warm by rest alone; colder air; the cold sleep of the small and of the large; food past the
 * drawing's four bodies; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShrewPage, ShrewPreview } from "./shrew-page";

const X = E.shrew;
const S = X.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const hours = (n: string) => fill(X.units.hours, { n });
const eats = (share: string, time: string) => fill(S.eats, { share, time });
const said = (...lines: string[]) =>
  waitFor(() => expect(screen.getByText(lines.join(" "), { selector: '[role="status"]' })).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const drawn = (view: HTMLElement, what: "squares" | "waves") =>
  view.querySelector(`[data-${what}]`)?.getAttribute(`data-${what}`);

beforeEach(() => {
  mockExperiments();
});

describe("the shrew that is always eating", () => {
  it("draws the scene and the charts, every equation explained, the shrew eating its own weight", async () => {
    renderWithProviders(<ShrewPage />);
    const view = await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await said(fill(S.heats, { times: "4.7" }), eats("100", hours("19")));
    expect(drawn(view, "waves")).toBe("5");
    expect(drawn(view, "squares")).toBe("99");
    expect(screen.getByText(X.sweet.answer)).toBeInTheDocument();
    expect(screen.getByText(X.model.measured)).toBeInTheDocument();
  });

  it("keeps the elephant warm by rest alone, on two hundredths of his weight", async () => {
    renderWithProviders(<ShrewPage />);
    const view = await scene();
    press(X.play.elephant);
    await said(S.rests, eats("2.1", fill(X.units.days, { n: "37" })));
    expect(drawn(view, "waves")).toBe("0");
    expect(drawn(view, "squares")).toBe("2");
    expect(screen.getByText(X.play.frosty)).toBeInTheDocument();
  });

  it("asks more food of the shrew in colder air, and none less past 20 degrees", async () => {
    renderWithProviders(<ShrewPage />);
    await scene();
    setSlider(X.play.air, 0);
    await said(fill(S.heats, { times: "6.5" }), eats("136", hours("14")));
    setSlider(X.play.air, 25);
    await said(S.moves, eats("63", hours("30")));
  });

  it("saves the shrew food by a cold sleep, and the elephant none", async () => {
    renderWithProviders(<ShrewPage />);
    await scene();
    setSlider(X.play.cold, 8);
    await said(fill(S.heats, { times: "4.7" }), eats("71", hours("27")), fill(S.cools, { c: "12", saved: "29" }));
    press(X.play.elephant);
    await waitFor(() => expect(screen.getByText(new RegExp(S.stays_warm))).toBeInTheDocument());
  });

  it("says so when the food is more than the drawing holds", async () => {
    renderWithProviders(<ShrewPage />);
    const view = await scene();
    expect(screen.getByText(X.scene.square)).toBeInTheDocument();
    setSlider(X.play.air, -20);
    setSlider(X.play.fur, 0.5);
    await waitFor(() => expect(screen.getByText(X.scene.more)).toBeInTheDocument());
    expect(drawn(view, "squares")).toBe("400");
    expect(drawn(view, "waves")).toBe("8");
  });

  it("sets up the check cases' elephant and mouse", async () => {
    renderWithProviders(<ShrewPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await said(S.rests, eats("2.1", fill(X.units.days, { n: "37" })));
    act(() => fireEvent.click(buttons[2]));
    await said(fill(S.heats, { times: "3.8" }), eats("63", hours("30")));
  });

  it("previews the elephant first, no controls", async () => {
    renderWithProviders(<ShrewPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
