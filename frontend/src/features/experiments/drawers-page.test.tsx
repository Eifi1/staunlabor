/**
 * The page of one drawer too many against the engine's defaults (`src/test/experiments.ts`): the scene and the trick's chart, every
 * equation explained; the chest that stands with four full drawers open and falls with the fifth, the climbing child that tips it with two, the
 * strap that holds it, every drawer shut and both sides even; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DrawersPage, DrawersPreview } from "./drawers-page";

const M = E.drawers;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the chest: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(plain(fill(line, values))),
  );
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("one drawer too many", () => {
  it("draws the chest and the trick's chart, every equation explained, and stands with two drawers open", async () => {
    renderWithProviders(<DrawersPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_ladder })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.stands, { hold: "92.2", pull: "17.7" });
    expect(screen.getAllByTestId("drawer-open")).toHaveLength(2);
    expect(screen.getByTestId("chest-stands")).toBeInTheDocument();
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
  });

  it("falls with the fifth drawer, and nothing pulls it with every drawer shut", async () => {
    renderWithProviders(<DrawersPage />);
    await scene();
    setSlider(M.play.open, "4");
    await says(S.stands, { hold: "56.9", pull: "35.3" });
    setSlider(M.play.open, "5");
    await says(S.tips, { hold: "39.2", pull: "44.1" });
    expect(screen.getByTestId("chest-falls")).toBeInTheDocument();
    setSlider(M.play.open, "0");
    await says(S.calm);
  });

  it("falls when a child of 16 kg climbs, not when it keeps still, and hangs on the strap", async () => {
    renderWithProviders(<DrawersPage />);
    await scene();
    setSlider(M.play.child_kg, "16");
    expect(screen.getByTestId("child")).toBeInTheDocument();
    await says(S.stands, { hold: "92.2", pull: "64.7" });
    choose(M.play.child_climbs);
    await says(S.tips, { hold: "92.2", pull: "93.4" });
    setSlider(M.play.open, "5");
    choose(M.play.strap_wall);
    await says(S.strapped, { newton: "81" });
    expect(screen.getByTestId("strap")).toBeInTheDocument();
    expect(screen.getByTestId("chest-stands")).toBeInTheDocument();
  });

  it("says when both sides are even", async () => {
    renderWithProviders(<DrawersPage />);
    await scene();
    // 20 · 0.2 behind the edge; 5 · 5 · 0.1 and 5 · 0.3 before it.
    setSlider(M.play.open, "5");
    setSlider(M.play.clothes_kg, "2");
    setSlider(M.play.child_kg, "5");
    await says(S.even, { hold: "39.2" });
    expect(screen.getByTestId("chest-stands")).toBeInTheDocument();
  });

  it("sets up a case, without the strap", async () => {
    renderWithProviders(<DrawersPage />);
    await scene();
    choose(M.play.strap_wall);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(S.tips, { hold: "39.2", pull: "119.9" });
    expect(screen.queryByTestId("strap")).not.toBeInTheDocument();
  });

  it("previews the falling chest, no controls", async () => {
    renderWithProviders(<DrawersPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("chest-falls")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
