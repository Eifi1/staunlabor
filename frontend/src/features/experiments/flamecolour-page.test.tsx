/**
 * The page "A pinch of salt turns the flame yellow" against the defaults the real engine
 * writes (`src/test/experiments.ts`): the drawings, every equation explained; copper's own
 * flame at the start; the salt and the glass, by button and by slider; a sodium flame, which
 * takes no salt; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlamecolourPage, FlamecolourPreview } from "./flamecolour-page";
import { useTried } from "./tried";

const M = E.flamecolour;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** What the play says of the flame, whichever of the page's status lines it is. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const metals = () => within(screen.getByRole("group", { name: M.play.metal }));
const choose = (name: string) => act(() => fireEvent.click(metals().getByRole("button", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const flame = () => screen.findByRole("img", { name: M.view_flame });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("a pinch of salt turns the flame yellow", () => {
  it("draws the flame and the eye's curve, every equation explained, copper without salt first", async () => {
    renderWithProviders(<FlamecolourPage />);
    await flame();
    expect(screen.getByRole("img", { name: M.view_eye })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(fill(S.pure, { metal: M.metals.copper }));
    expect(screen.getByText(M.play.no_glass)).toBeInTheDocument();
  });

  it("salts potassium's flame, takes the yellow away with the glass, and undoes both", async () => {
    renderWithProviders(<FlamecolourPage />);
    await flame();
    choose(M.metals.potassium);
    press(M.play.salt);
    const salted = fill(S.mixed, { p: "99.0", metal: M.metals.potassium });
    await says(salted);
    press(M.play.glass);
    await says(`${salted} ${fill(S.behind, { p: "2.2" })}`);
    expect(screen.queryByText(M.play.no_glass)).not.toBeInTheDocument();
    press(M.play.salt);
    await says(`${fill(S.pure, { metal: M.metals.potassium })} ${fill(S.through, { p: "36.3" })}`);
    press(M.play.glass);
    await says(fill(S.pure, { metal: M.metals.potassium }));
  });

  it("gives a sodium flame no salt, and says how little passes twelve panes", async () => {
    renderWithProviders(<FlamecolourPage />);
    await flame();
    choose(M.metals.sodium);
    await says(S.sodium);
    expect(screen.getByRole("button", { name: M.play.salt })).toBeDisabled();
    press(M.play.glass);
    await says(`${S.sodium} ${fill(S.through, { p: "0.0081" })}`);
  });

  it("mixes by the slider", async () => {
    renderWithProviders(<FlamecolourPage />);
    await flame();
    setSlider(M.play.sodium, "50");
    await says(fill(S.mixed, { p: "50.0", metal: M.metals.copper }));
    setSlider(M.play.panes, "3");
    await waitFor(() => expect(sliderText(M.play.panes)).toMatch(/^3\b/));
    expect(screen.getByText(fill(M.play.glass_strip, { n: "3" }))).toBeInTheDocument();
  });

  it("sets up the potassium behind twelve panes", async () => {
    renderWithProviders(<FlamecolourPage />);
    await flame();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(`${fill(S.mixed, { p: "99.0", metal: M.metals.potassium })} ${fill(S.behind, { p: "2.2" })}`);
  });

  it("previews a flame, no controls", async () => {
    renderWithProviders(<FlamecolourPreview paused />);
    expect(await flame()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
