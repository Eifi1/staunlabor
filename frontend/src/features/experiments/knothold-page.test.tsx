/**
 * The clove hitch's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained;
 * the hitch that holds however hard it is pulled, the thicker post on which it slips, the hand that holds it, and the rope only
 * wound; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KnotholdPage, KnotholdPreview } from "./knothold-page";
import { forceText } from "./knothold-views";
import { useTried } from "./tried";

const X = E.knothold;
const S = X.play.status;
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text);
const scene = (way: "hitch" | "turns" = "hitch") => screen.findByRole("img", { name: X.view_scene[way] });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const slips = (need: string, threshold: string) =>
  S.slips_hitch.replace("{{need}}", need).replace("{{threshold}}", threshold);

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the rope that pins itself down", () => {
  it("draws the hitch holding by itself, the tensions and the limit, every equation explained", async () => {
    renderWithProviders(<KnotholdPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_bars, X.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(S.locks);
    expect(screen.getByTestId("holds")).toBeInTheDocument();
  });

  it("holds however hard the load pulls, and needs no hand", async () => {
    renderWithProviders(<KnotholdPage />);
    await scene();
    expect(screen.getByRole("button", { name: X.play.hold })).toBeDisabled();
    for (let k = 0; k < 3; k += 1) press(X.play.harder);
    says(S.locks);
    expect(screen.getByRole("button", { name: X.play.harder })).toBeDisabled();
  });

  it("slips on a post three times as thick until somebody holds the loose end", async () => {
    renderWithProviders(<KnotholdPage />);
    await scene();
    act(() => void setSlider(X.play.post, 300));
    says(slips("8", "0.27"));
    expect(screen.getByTestId("slips")).toBeInTheDocument();
    expect(screen.getByTestId("down")).toBeInTheDocument();
    press(X.play.hold);
    says(S.held_hitch);
    expect(screen.getByTestId("holds")).toBeInTheDocument();
  });

  it("never holds by itself when the rope is only wound", async () => {
    renderWithProviders(<KnotholdPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.ways.turns })));
    expect(await scene("turns")).toBeInTheDocument();
    says(S.slips_turns.replace("{{need}}", "44"));
    press(X.play.hold);
    says(S.held_turns);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<KnotholdPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(S.slips_turns.replace("{{need}}", "44"));
    act(() => fireEvent.click(buttons[3]));
    says(S.locks);
    act(() => fireEvent.click(buttons[4]));
    says(slips("20", "0.23"));
  });

  it("writes a force with tenths only below ten newtons", () => {
    expect([0, 7.32, 43.2].map((force) => forceText(force, "en"))).toEqual(["0\u00a0N", "7.3\u00a0N", "43\u00a0N"]);
  });

  it("previews the hitch on the thin post, no controls", async () => {
    renderWithProviders(<KnotholdPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("holds")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
