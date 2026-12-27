/**
 * Hot in front, cold behind, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; a board, the way at which the front breaks even, a place too far away and ones too close with
 * their lines; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BonfirePage, BonfirePreview } from "./bonfire-page";

const M = E.bonfire;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(fill(line, values)));
const view = () => screen.findByRole("img", { name: M.view_fire });
const drawn = async () => plain((await view()).textContent);

beforeEach(() => {
  mockExperiments();
});

describe("hot in front, cold behind", () => {
  it("draws the fire, the body and both charts, every equation explained", async () => {
    renderWithProviders(<BonfirePage />);
    expect(await drawn()).toContain("+821");
    expect(await drawn()).toContain("−259");
    expect(screen.getByRole("img", { name: M.view_distance })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_round })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.warm, { taken: "1,080", loss: "259", angle: "76" });
  });

  it("turns the front as cold as the back behind a board", async () => {
    renderWithProviders(<BonfirePage />);
    await view();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.board })));
    await says(S.board, { loss: "259" });
    expect(await drawn()).not.toContain("+");
    expect((await view()).querySelector('[data-part="board"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: M.play.go_even })).toBeDisabled();
  });

  it("walks to where the front breaks even, and beyond it", async () => {
    renderWithProviders(<BonfirePage />);
    await view();
    act(() => fireEvent.click(screen.getByRole("button", { name: M.play.go_even })));
    await says(S.even, { loss: "259" });
    expect(await drawn()).toContain("10.7 m");
    setSlider(M.play.distance, "15");
    await says(S.cold, { taken: "135", loss: "259" });
  });

  it("names the guide for people and the burns when the reader comes close", async () => {
    renderWithProviders(<BonfirePage />);
    await view();
    setSlider(M.play.distance, "4");
    await says(S.strong, { arrives: "1,637", loss: "259" });
    setSlider(M.play.distance, "3");
    await says(S.burns, { arrives: "2,658", loss: "259" });
  });

  it("sets up a case and takes the board away for it", async () => {
    renderWithProviders(<BonfirePage />);
    await view();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.board })));
    await says(S.board, { loss: "259" });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.warm, { taken: "520", loss: "259", angle: "60" });
  });

  it("previews the fire, no controls", async () => {
    renderWithProviders(<BonfirePreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
