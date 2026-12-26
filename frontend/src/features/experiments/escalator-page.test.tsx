/**
 * The page of stand on the right, walk on the left? against the engine's defaults (`src/test/experiments.ts`): the scene, the chart and the
 * trick's bars, every equation explained; the crowd that is gone sooner with everyone standing, with a walking side at 53 in 100, equally
 * soon at a half; the two queues; the clock; a side without people; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EscalatorPage, EscalatorPreview } from "./escalator-page";

const M = E.escalator;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the escalators: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (crowd: string, mean: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(
      plain(fill(`${crowd} ${mean}`, values)),
    ),
  );
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_race });
const waits = (n: string) => screen.queryAllByText(fill(M.scene.waiting, { n })).length;

beforeEach(() => {
  mockExperiments();
});

describe("stand on the right, walk on the left?", () => {
  it("draws both escalators, the chart and the trick's bars, every equation explained", async () => {
    renderWithProviders(<EscalatorPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_places })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.all, S.mean, { keep: "192.0", all: "160.0", mean: "149.8", standing: "144.0" });
  });

  it("clears the crowd sooner with a walking side at 53 in 100, and equally soon at a half", async () => {
    renderWithProviders(<EscalatorPage />);
    await scene();
    setSlider(M.play.share, "53");
    await says(S.keep, S.mean, { keep: "152.6", all: "160.0", mean: "126.8", standing: "144.0" });
    setSlider(M.play.share, "50");
    await says(S.same, S.mean, { keep: "160.0", all: "160.0", mean: "131.2", standing: "144.0" });
  });

  it("lets the walkers' own queue empty sooner, the whole crowd no sooner", async () => {
    renderWithProviders(<EscalatorPage />);
    await scene();
    choose(M.play.queue_sorted);
    await says(S.all, S.mean, { keep: "192.0", all: "160.0", mean: "134.4", standing: "144.0" });
  });

  it("counts who still waits at the time set, until nobody does", async () => {
    renderWithProviders(<EscalatorPage />);
    await scene();
    // The clock may have started with the page; setting it stops it. After a second one person is on each side.
    setSlider(M.play.time, "1");
    await waitFor(() => expect(waits("298")).toBe(2));
    setSlider(M.play.time, "160");
    await waitFor(() => expect(waits("50")).toBe(1));
    expect(waits("0")).toBe(1);
    setSlider(M.play.time, "256");
    await waitFor(() => expect(waits("0")).toBe(2));
  });

  it("draws a side without people, and says that nobody stands or walks there", async () => {
    renderWithProviders(<EscalatorPage />);
    await scene();
    setSlider(M.play.share, "0");
    await waitFor(() => expect(screen.getAllByText(M.play.nobody).length).toBeGreaterThan(0));
    setSlider(M.play.share, "100");
    await waitFor(() => expect(screen.getAllByText(M.play.nobody).length).toBeGreaterThan(0));
    expect(screen.getByRole("img", { name: M.view_race })).toBeInTheDocument();
  });

  it("sets up a case, in one mixed crowd", async () => {
    renderWithProviders(<EscalatorPage />);
    await scene();
    choose(M.play.queue_sorted);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.all, S.mean, { keep: "192.0", all: "160.0", mean: "149.8", standing: "144.0" });
  });

  it("previews both escalators, no controls", async () => {
    renderWithProviders(<EscalatorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
