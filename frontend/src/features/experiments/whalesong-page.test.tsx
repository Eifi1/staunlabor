/**
 * The page "The channel that carries the whale's song" against a mocked engine whose
 * defaults are the real engine's (`src/test/experiments.ts`): the drawings, every equation
 * explained; the ray followed at the start, made too steep, and level; the whale near the
 * surface; the cold sea without a channel; the source too deep; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WhalesongPage, WhalesongPreview } from "./whalesong-page";

const M = E.whalesong;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const sea = () => screen.findByRole("img", { name: M.view_sea });

beforeEach(() => mockExperiments());

describe("the channel that carries the whale's song", () => {
  it("draws the sea and the chart, every equation explained, and follows the ray of 8°", async () => {
    renderWithProviders(<WhalesongPage />);
    await sea();
    expect(screen.getByRole("img", { name: M.view_spread })).toBeInTheDocument();
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.channel, { limit: "10.4", share: "18" }));
    expect(status()).toMatch(/between 181 and 2,?278 m down, once up and down in 49\.0 km/);
    expect(status()).toContain("125 times as strong");
  });

  it("loses a ray that is too steep, and says where", async () => {
    renderWithProviders(<WhalesongPage />);
    await sea();
    setSlider(P.launch, "12");
    await waitFor(() => expect(status()).toContain(fill(S.lost_surface, { km: "47" })));
    setSlider(P.launch, "-12");
    await waitFor(() => expect(status()).toContain(fill(S.lost_surface, { km: "6" })));
  });

  it("puts the whale where it sings: few rays stay in, and they come up again after 53 km", async () => {
    renderWithProviders(<WhalesongPage />);
    await sea();
    act(() => fireEvent.change(screen.getByRole("combobox", { name: P.place }), { target: { value: "whale" } }));
    setSlider(P.launch, "0");
    await waitFor(() => expect(status()).toContain(fill(S.channel, { limit: "2.9", share: "5" })));
    expect(status()).toContain("in 52.5 km");
    setSlider(P.source, "500");
    await waitFor(() => expect(screen.getByRole("combobox", { name: P.place })).toHaveValue("own"));
  });

  it("has no deep channel in a cold sea, and holds nothing from a source too deep", async () => {
    renderWithProviders(<WhalesongPage />);
    await sea();
    setSlider(P.source, "4000");
    await waitFor(() => expect(status()).toBe(S.fast));
    setSlider(P.surface, "2");
    await waitFor(() => expect(status()).toBe(S.cold));
  });

  it("sets up the whale's zone and the way from Heard Island", async () => {
    renderWithProviders(<WhalesongPage />);
    await sea();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("combobox", { name: P.place })).toHaveValue("whale"));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain("after 141 minutes"));
  });

  it("previews the sea, no controls", async () => {
    renderWithProviders(<WhalesongPreview paused />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
