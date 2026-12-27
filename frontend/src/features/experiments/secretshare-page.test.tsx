/**
 * The page of the safe three of five open against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; two shares that leave all 101 numbers, a third
 * that opens the safe, a wrong number that misses; plain numbers, of which 12 are left; the large safe; a new deal of
 * the same number; the padlocks; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SecretsharePage, SecretsharePreview } from "./secretshare-page";

const X = E.secretshare;
const S = X.play.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const person = (n: number) => press(fill(X.play.person, { person: n }));
const scene = () => screen.findByRole("img", { name: X.view_safe });
/** The number written on the safe. */
const onSafe = () => screen.getByRole("img", { name: X.view_safe }).querySelector("[data-number]")?.textContent;

const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("three of five open the safe", () => {
  it("draws the safe, the padlocks and the fan, every equation explained, with two shares that know nothing", async () => {
    renderWithProviders(<SecretsharePage />);
    await scene();
    for (const name of [X.view_locks, X.view_fan]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.two, { guess: 60, all: 101 }));
    expect(onSafe()).toBe("60");
  });

  it("opens with a third share, misses with a wrong number, and knows nothing with one or none", async () => {
    renderWithProviders(<SecretsharePage />);
    await scene();
    person(5);
    expect(status()).toContain(fill(S.open, { secret: 37 }));
    expect(onSafe()).toBe("37");
    setSlider(X.play.guess, 38);
    expect(status()).toContain(fill(S.miss, { guess: 38 }));
    person(5);
    person(4);
    expect(status()).toContain(fill(S.one, { guess: 38, all: 101 }));
    person(2);
    expect(status()).toContain(fill(S.nobody, { all: 101 }));
  });

  it("gives something away in plain numbers", async () => {
    renderWithProviders(<SecretsharePage />);
    await scene();
    choose(X.play.reckonings.plain);
    expect(status()).toContain(fill(S.out, { guess: 60, last: 100, all: 101, left: 12 }));
    setSlider(X.play.guess, 45);
    expect(status()).toContain(fill(S.left, { guess: 45, all: 101, left: 12 }));
    person(2);
    person(4);
    person(1);
    expect(status()).toContain(fill(S.all, { guess: 45 }));
  });

  it("has a larger safe, in plain numbers with every eighth number left", async () => {
    renderWithProviders(<SecretsharePage />);
    await scene();
    choose(fill(X.play.size_to, { last: 1612 }));
    expect(status()).toContain(fill(S.two, { guess: 1000, all: 1613 }));
    choose(X.play.reckonings.plain);
    expect(status()).toContain(fill(S.out, { guess: 1000, last: 1612, all: 1613, left: 122 }));
  });

  it("tries every number in turn, and stops at the one three shares give", async () => {
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const play = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<SecretsharePage />);
    await scene();
    press("Start");
    play(20);
    expect(status()).toContain(S.trying);
    play(260);
    expect(status()).toContain(fill(S.two, { guess: 100, all: 101 }));
    person(5);
    press("Start");
    play(280);
    expect(status()).toContain(fill(S.open, { secret: 37 }));
  });

  it("deals the same number out anew", async () => {
    renderWithProviders(<SecretsharePage />);
    await scene();
    person(1);
    press(X.play.deal);
    expect(status()).toContain(fill(S.open, { secret: 37 }));
    expect(onSafe()).toBe("37");
  });

  it("counts the padlocks, and never asks for more people than there are", async () => {
    renderWithProviders(<SecretsharePage />);
    await scene();
    expect(tile(X.locks.locks_tile)).toContain("10");
    setSlider(X.locks.people, 11);
    setSlider(X.locks.needed, 6);
    expect(tile(X.locks.locks_tile)).toContain("462");
    setSlider(X.locks.people, 3);
    expect(screen.getByRole("slider", { name: X.locks.needed })).toHaveValue("3");
  });

  it("sets up Wikipedia's example, the page's own and the paper's cabinet", async () => {
    renderWithProviders(<SecretsharePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(fill(S.open, { secret: 1234 }));
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.left, { guess: 1234, all: 1613, left: 807 }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.out, { guess: 60, last: 100, all: 101, left: 12 }));
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("slider", { name: X.locks.people })).toHaveValue("11");
  });

  it("shows only the safe in the preview", async () => {
    renderWithProviders(<SecretsharePreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
