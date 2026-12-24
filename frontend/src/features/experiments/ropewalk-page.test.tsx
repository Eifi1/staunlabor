/**
 * The rope walker's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three views, every equation explained; the start; what the status says
 * let go, without a pole, held by a walker who answers in time, narrowly and too late, and by the hand; the
 * hand's two buttons; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RopewalkPage, RopewalkPreview } from "./ropewalk-page";
import { useTried } from "./tried";

const R = E.ropewalk;
const S = R.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const pick = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const walker = () => screen.findByRole("img", { name: R.view_walker });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the rope walker's pole", () => {
  it("draws the walker, his tilt and the lengths, every equation explained, and waits for the reader", async () => {
    renderWithProviders(<RopewalkPage />);
    expect(await walker()).toBeInTheDocument();
    for (const name of [R.view_chart, R.view_lengths]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    await says(S.start, fill(S.let_go, { fall: "2.2", alone: "1.4" }));
  });

  it("falls as fast as the page says without a pole, whose sliders then stand still", async () => {
    renderWithProviders(<RopewalkPage />);
    await walker();
    pick(R.play.carries, R.play.carries_without);
    await says(S.start, fill(S.let_go_alone, { fall: "1.4" }));
    expect(screen.getByText(R.play.no_pole)).toBeInTheDocument();
  });

  it("holds himself with room, narrowly and not at all as he answers later", async () => {
    renderWithProviders(<RopewalkPage />);
    await walker();
    pick(R.play.holder, R.play.holder_reflex);
    await says(S.start, fill(S.room_wide, { delay: "0.27", share: "46.2" }));
    setSlider(R.play.delay, "0.6");
    await says(S.start, fill(S.room_narrow, { delay: "0.60", share: "3.4", novices: "14.1" }));
    setSlider(R.play.delay, "0.9");
    await says(S.start, fill(S.room_none, { delay: "0.90", latest: "0.77" }));
    expect(screen.getByText(R.play.too_late)).toBeInTheDocument();
  });

  it("gives the reader two buttons that push while they are held", async () => {
    renderWithProviders(<RopewalkPage />);
    await walker();
    expect(screen.queryByRole("button", { name: R.play.left })).not.toBeInTheDocument();
    pick(R.play.holder, R.play.holder_own);
    await says(S.start, S.own, fill(S.own_limit, { limit: "0.38" }));
    const left = screen.getByRole("button", { name: R.play.left });
    act(() => fireEvent.keyDown(left, { key: "Enter" }));
    expect(left).toHaveAttribute("aria-pressed", "true");
    act(() => fireEvent.keyUp(left, { key: "Enter" }));
    expect(left).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps the droop within a sixth of a shorter pole", async () => {
    renderWithProviders(<RopewalkPage />);
    await walker();
    setSlider(R.play.droop, "2");
    await waitFor(() => expect(sliderText(R.play.droop)).toMatch(/^2\.00/));
    setSlider(R.play.length, "6");
    await waitFor(() => expect(sliderText(R.play.droop)).toMatch(/^1\.00/));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<RopewalkPage />);
    await walker();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.start, fill(S.let_go_alone, { fall: "1.4" }));
    act(() => fireEvent.click(buttons[3]));
    await says(S.start, fill(S.room_narrow, { delay: "0.32", share: "10.0", novices: "14.1" }));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(R.play.droop)).toMatch(/^2\.00/));
    await says(S.start, fill(S.let_go, { fall: "2.3", alone: "1.4" }));
  });

  it("previews both walkers, no controls", async () => {
    renderWithProviders(<RopewalkPreview paused />);
    expect(await walker()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
