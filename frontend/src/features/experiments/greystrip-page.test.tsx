/**
 * The page "One colour, two colours" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings and every equation explained; two equal greys and the grounds taken away; the drawn cars' share; rounds, in which the
 * left tint is kept back until the match is told, and the mean of two; grounds too alike; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GreystripPage, GreystripPreview } from "./greystrip-page";

const X = E.greystrip;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line: the kit's stat tiles have status regions of their own. */
const status = () => document.querySelector("p[role=status]")?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const strips = () => screen.findByRole("img", { name: X.view_strip });
const ramp = () => screen.getByRole("img", { name: X.view_ramp });

beforeEach(() => {
  mockExperiments();
});

describe("one colour, two colours", () => {
  it("shows two equal greys and how the model says they look, every equation explained", async () => {
    renderWithProviders(<GreystripPage />);
    await strips();
    expect(status()).toBe(fill(S.same, { to_left: X.names.turquoise, to_right: X.names.pink }));
    expect(within(ramp()).getByText(fill(X.ramp.model, { tint: "2.7" }))).toBeInTheDocument();
    for (const name of [X.view_plane, X.view_swatch]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("takes the grounds away, and says whether the colours differ", async () => {
    renderWithProviders(<GreystripPage />);
    await strips();
    press(P.cover);
    expect(screen.getByRole("img", { name: X.view_covered })).toBeInTheDocument();
    expect(status()).toBe(S.covered_same);
    setSlider(P.right, 10);
    await waitFor(() => expect(status()).toBe(S.covered_differ));
    press(P.uncover);
    expect(await strips()).toBeInTheDocument();
    expect(status()).toBe(fill(S.differ, { left: "0.0", right: "10.0", asked: "2.7" }));
    press(P.grey);
    expect(status()).toBe(fill(S.same, { to_left: X.names.turquoise, to_right: X.names.pink }));
  });

  it("draws the cars and takes their share", async () => {
    renderWithProviders(<GreystripPage />);
    await strips();
    pick(P.shape_car);
    expect(await screen.findByRole("img", { name: X.view_car })).toBeInTheDocument();
    expect(sliderText(P.share)).toMatch(/^12\.9/);
    setSlider(P.right, 13);
    await waitFor(() => expect(status()).toBe(fill(S.fits, { left: "0.0", right: "13.0" })));
    setSlider(P.share, 0);
    press(P.grey);
    await waitFor(() => expect(status()).toBe(S.same_alike));
  });

  it("keeps the left tint back during a round, and gives the mean of two matches with its error", async () => {
    renderWithProviders(<GreystripPage />);
    await strips();
    expect(screen.getByRole("button", { name: P.match })).toBeDisabled();
    press(P.round);
    expect(status()).toBe(S.matching);
    expect(sliderText(P.right)).toMatch(/^18\.0/);
    expect(within(ramp()).queryByText(fill(X.ramp.left, { tint: "2.0" }))).not.toBeInTheDocument();
    expect(screen.getAllByText(P.later)).toHaveLength(4);
    expect(screen.getByRole("button", { name: P.cover })).toBeDisabled();
    setSlider(P.right, 6);
    await waitFor(() => expect(sliderText(P.right)).toMatch(/^6\.0/));
    press(P.match);
    expect(status()).toBe(fill(S.judged_more, { left: "2.0", right: "6.0", by: "4.0" }));
    expect(screen.getByText(P.own_one)).toBeInTheDocument();
    // The second round lies at −3 % on the left; the same tint there is a match without a share.
    press(P.round);
    setSlider(P.right, -3);
    await waitFor(() => expect(sliderText(P.right)).toMatch(/3\.0/));
    press(P.match);
    expect(status()).toContain(S.judged_same.split("{{left}}")[0]);
    // 4 and 0: the mean 2, and √8/√2 = 2.
    expect(screen.getByText(fill(P.own_many, { made: "2", error: "2.0" }))).toBeInTheDocument();
  });

  it("asks for other grounds where the two are too alike", async () => {
    renderWithProviders(<GreystripPage />);
    await strips();
    setSlider(P.hue_right, 30);
    await waitFor(() => expect(status()).toBe(S.grounds_alike));
    expect(screen.getByRole("button", { name: P.round })).toBeDisabled();
  });

  it("sets up the three matches and the paler ground of the check cases", async () => {
    renderWithProviders(<GreystripPage />);
    await strips();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByText(fill(P.own_many, { made: "3", error: "2.1" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.strength)).toMatch(/^50/);
    expect(screen.getByText(P.own_none)).toBeInTheDocument();
    expect(screen.getByText(fill(P.seen_note, { towards: X.names.turquoise, chroma: "4.8" }))).toBeInTheDocument();
  });

  it("previews the two strips, no controls", async () => {
    renderWithProviders(<GreystripPreview paused />);
    expect(await strips()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
