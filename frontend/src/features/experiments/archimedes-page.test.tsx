/**
 * Ball, cone and cylinder, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the solids,
 * their slices and the share's arch drawn, every equation explained; the cut moved to the middle and the ends; the lever; the ball
 * squashed and stretched; the cut running, turning back at the top, and stopping under the reader's hand; a check case's "Set it up";
 * and the preview.
 *
 * The frames are the test's own, so a run takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ArchimedesPage, ArchimedesPreview } from "./archimedes-page";

const S = E.archimedes;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const side = (ball: string, cone: string) => fill(P.status.slices, { ball, cone });
const hung = (values: Record<string, string>) => fill(P.status.lever, values);
const solids = () => screen.findByRole("img", { name: S.view_solids });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const radius = (id: string) => Number(screen.getByTestId(id).getAttribute("r"));
const cut = () => Number((screen.getByRole("slider", { name: P.cut }) as HTMLInputElement).value);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the cut run for so many frames of a tenth of a second, a per cent each. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ball, cone and cylinder", () => {
  it("draws the solids, their slices and the arch of shares, every equation explained", async () => {
    renderWithProviders(<ArchimedesPage />);
    await solids();
    expect(lines()).toContain(side("84", "16"));
    expect(screen.getByRole("img", { name: S.view_discs })).toBeInTheDocument();
    // The areas are to one another as the shares.
    expect((radius("disc-ball") / radius("disc-cylinder")) ** 2).toBeCloseTo(0.84, 3);
    expect((radius("disc-double_cone") / radius("disc-cylinder")) ** 2).toBeCloseTo(0.16, 3);
    expect(screen.getByTestId("profile")).toBeInTheDocument();
    // Six in the model, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("finds only ball in the middle and only cone at the ends", async () => {
    renderWithProviders(<ArchimedesPage />);
    await solids();
    setSlider(P.cut, "50");
    expect(lines()).toContain(side("100", "0"));
    setSlider(P.cut, "0");
    expect(lines()).toContain(side("0", "100"));
    setSlider(P.cut, "37");
    expect(lines()).toContain(side("93.24", "6.76"));
  });

  it("hangs the slices on the lever", async () => {
    renderWithProviders(<ArchimedesPage />);
    await solids();
    choose(P.ways.lever);
    setSlider(P.cut, "20");
    expect(screen.getByRole("img", { name: S.view_lever })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_side })).toBeInTheDocument();
    expect(lines()).toContain(hung({ ball: "16", cone: "4", both: "20", arm: "20", along: "4" }));
    expect((radius("hung-ball") / radius("hung-cylinder")) ** 2).toBeCloseTo(0.16, 3);
    expect((radius("hung-cone") / radius("hung-cylinder")) ** 2).toBeCloseTo(0.04, 3);
  });

  it("keeps the shares when the ball is squashed or stretched, and says which it is", async () => {
    renderWithProviders(<ArchimedesPage />);
    await solids();
    setSlider(P.stretch, "40");
    expect(lines()).toContain(`${side("84", "16")} ${plain(P.status.flat)}`);
    setSlider(P.stretch, "200");
    expect(lines()).toContain(`${side("84", "16")} ${plain(P.status.tall)}`);
    choose(P.ways.lever);
    expect(lines()).toContain(
      `${hung({ ball: "21", cone: "9", both: "30", arm: "40", along: "12" })} ${plain(P.status.tall)}`,
    );
  });

  it("waits, runs to the top and back, and stops where the reader sets the cut", async () => {
    renderWithProviders(<ArchimedesPage />);
    await solids();
    run(5);
    expect(cut()).toBe(30);
    setSlider(P.cut, "97");
    // Moved already, so the button says what it does to a run that has begun.
    act(() => fireEvent.click(screen.getByRole("button", { name: /^(start|run|resume|continue)/i })));
    run(8);
    await waitFor(() => expect(cut()).toBeLessThan(100));
    run(20);
    expect(cut()).toBeLessThan(97);
    setSlider(P.cut, "40");
    run(10);
    expect(cut()).toBe(40);
  });

  it("starts by its own name", async () => {
    renderWithProviders(<ArchimedesPage />);
    await solids();
    press(P.start);
    run(20);
    expect(cut()).toBeGreaterThan(30);
  });

  it("sets up a case", async () => {
    renderWithProviders(<ArchimedesPage />);
    await solids();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(lines()).toContain(hung({ ball: "16", cone: "4", both: "20", arm: "20", along: "4" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(lines()).toContain(`${side("0", "100")} ${plain(P.status.tall)}`));
  });

  it("previews the solids, no controls", async () => {
    renderWithProviders(<ArchimedesPreview paused />);
    expect(await solids()).toBeInTheDocument();
    expect(screen.getByTestId("under-ball")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
