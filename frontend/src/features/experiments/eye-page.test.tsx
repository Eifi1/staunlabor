/**
 * Seeing sharply against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`), every eye the port's (held to the engine by
 * `simulate.test.ts`): the drawings and every equation explained; the start's
 * short-sighted eye, sharp at the book and not at the mountain; the glasses that
 * fit; the pinhole; age, and an eye no distance is sharp for; the check cases'
 * "Set it up"; the lens on its way under a clock; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EyePage, EyePreview } from "./eye-page";
import { useTried } from "./tried";

const S = E.eye;
const P = S.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const section = () => screen.findByRole("img", { name: S.view_eye });
const tile = (label: string) => screen.getAllByText(label)[0].closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("seeing sharply, near and far", () => {
  it("draws the eye, what it sees and its charts, every equation explained", async () => {
    renderWithProviders(<EyePage />);
    await section();
    for (const name of [S.view_seen, S.view_reach, S.view_company])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Six in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(tile(S.figures.used)).toContain("0.2");
    expect(tile(S.figures.used)).toContain(fill(S.figures.used_note, { most: "9.5" }));
    expect(tile(S.figures.far)).toContain("26");
    expect(tile(S.figures.fitted)).toMatch(/[-−]4\.00/);
  });

  it("sees the book sharply at the start, and the mountain neither then nor when it looks there", async () => {
    renderWithProviders(<EyePage />);
    await section();
    const blurred = (mm: string, moons: string) => fill(S.status.mountain_before, { mm, moons });
    expect(status()).toBe(`${S.status.book_sharp} ${blurred("1.6", "1.8")}`);
    choose(P.mountain);
    await waitFor(() => expect(status()).toContain(blurred("1.5", "1.7")));
    expect(tile(S.figures.blur_mountain)).toContain("52");
  });

  it("makes the mountain sharp with the glasses that fit, and offers them once", async () => {
    renderWithProviders(<EyePage />);
    await section();
    choose(P.mountain);
    press(P.fit);
    await waitFor(() => expect(status()).toContain(S.status.mountain_sharp));
    expect(screen.getByRole("button", { name: P.fit })).toBeDisabled();
    expect(tile(S.figures.far)).toContain(S.figures.any_distance);
    choose(P.book);
    await waitFor(() => expect(status()).toContain(S.status.book_sharp));
    expect(status()).toContain(S.status.mountain_before.split("{{")[0]);
    press("Start again");
    await waitFor(() => expect(screen.getByRole("button", { name: P.fit })).toBeEnabled());
  });

  it("narrows the blur through the pinhole, where no acuity was measured", async () => {
    renderWithProviders(<EyePage />);
    await section();
    choose(P.mountain);
    press(P.pinhole);
    await waitFor(() => expect(tile(S.figures.blur_mountain)).toContain("13"));
    expect(tile(S.figures.acuity)).toContain(S.figures.acuity_none);
    press(P.pinhole);
    await waitFor(() => expect(tile(S.figures.blur_mountain)).toContain("52"));
  });

  it("loses the book with age, and an old long-sighted eye loses everything", async () => {
    renderWithProviders(<EyePage />);
    await section();
    choose(S.company.fits);
    await waitFor(() => expect(status()).toContain(S.status.book_sharp));
    setSlider(P.age, 60);
    await waitFor(() => expect(status()).not.toContain(S.status.book_sharp));
    expect(tile(S.figures.fitted)).toContain("3.75");
    choose(S.company.long);
    await waitFor(() => expect(status()).toContain(S.status.nothing));
    expect(tile(S.figures.near)).toContain(S.figures.nowhere);
  });

  it("sets up the cases: the eye that fits, then the wrong glasses of half a dioptre", async () => {
    renderWithProviders(<EyePage />);
    await section();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain(S.status.mountain_sharp));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(tile(S.figures.blur_mountain)).toContain("6"));
    expect(status()).toContain(S.status.mountain_before.slice(0, 20));
  });

  it("lets the drawn lens bulge on its way to the book, while the figures stand at once", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<EyePage />);
      const drawing = await section();
      const lens = (d: string) => fill(S.section.lens, { d });
      const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
      choose(S.company.fits);
      choose(P.mountain);
      wait(6000);
      expect(drawing).toHaveTextContent(lens("0.0"));
      choose(P.book);
      expect(tile(S.figures.used)).toContain("4.0");
      wait(200);
      expect(drawing).not.toHaveTextContent(lens("+4.0"));
      expect(drawing).not.toHaveTextContent(lens("0.0"));
      wait(6000);
      expect(drawing).toHaveTextContent(lens("+4.0"));
    } finally {
      vi.useRealTimers();
    }
  });

  it("previews the eye, without the controls", async () => {
    renderWithProviders(<EyePreview paused />);
    await section();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
