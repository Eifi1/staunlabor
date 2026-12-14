/**
 * The sticker album against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): an empty album and the expectation held back,
 * a packet and ten opened as the port deals them (held to the engine by
 * `simulate.test.ts`), the album filled to the end in the packet the engine
 * fills it in, alone and with ten collectors, and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { AlbumPage } from "./album-page";
import { collect } from "./simulate/album";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const A = E.album;
const P = A.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const n = (value: number) => formatNumber(value, 0, "en");

/** The engine's collection of the exhibit's seed: alone, or ten collectors. */
const engineRun = (collectors: number) => {
  const found = cases.album.collections.find((k) => k.stickers === 680 && k.collectors === collectors);
  expect(found).toBeDefined();
  return found!.collection;
};

const ready = () => screen.findByRole("img", { name: fill(A.view, { filled: 0, places: 680 }) });

describe("the sticker album", () => {
  it("shows an empty album and holds back the expectation, every equation explained", async () => {
    renderWithProviders(<AlbumPage />);
    await ready();
    expect(screen.getByText(P.start)).toBeInTheDocument();
    expect(screen.queryByText(A.figures.expected)).not.toBeInTheDocument();
    // Six in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(15);
    showAnswer();
    expect(screen.getByText(A.figures.expected)).toBeInTheDocument();
    expect(screen.getByText(P.expected)).toBeInTheDocument();
  });

  it("opens a packet and then ten as the generator deals them", async () => {
    renderWithProviders(<AlbumPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: P.open_one }));
    // The first packet: five different stickers, all new.
    expect(
      screen.getByText(fill(P.status_alone, { rounds: 1, filled: 5, places: 680, doubles: 0 })),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: P.open_ten }));
    const filled = collect(680, 5, 1, 2010, 11).filled[10];
    const status = fill(P.status_alone, { rounds: 11, filled: n(filled), places: 680, doubles: n(55 - filled) });
    expect(screen.getByText(status)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(A.view, { filled, places: 680 }) })).toBeInTheDocument();
  });

  it("fills the album in the packet the engine fills it in, and lets the answer out", async () => {
    renderWithProviders(<AlbumPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: P.end }));
    const full = engineRun(1).full!;
    expect(full).toBe(1104);
    const status = fill(P.full_alone, {
      rounds: n(full),
      stickers: n(5 * full),
      places: 680,
      doubles: n(5 * full - 680),
    });
    expect(screen.getByText(status)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.open_one })).toBeDisabled();
    expect(screen.getByText(A.figures.expected)).toBeInTheDocument();
  });

  it("lets ten collectors swap until all ten albums are full", async () => {
    renderWithProviders(<AlbumPage />);
    await ready();
    setSlider(A.setting.collectors, 10);
    fireEvent.click(screen.getByRole("button", { name: P.end }));
    const full = engineRun(10).full!;
    const doubles = n(5 * 10 * full - 6800);
    expect(screen.getByText(fill(P.full_group, { collectors: 10, rounds: n(full), doubles }))).toBeInTheDocument();
  });

  it("sets Sardy and Velenik's album up for a check case, 699 packets opened", async () => {
    renderWithProviders(<AlbumPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[3]);
    const filled = collect(660, 5, 1, 2010, 699).filled[698];
    const status = fill(P.status_alone, { rounds: 699, filled: n(filled), places: 660, doubles: n(5 * 699 - filled) });
    expect(await screen.findByText(status)).toBeInTheDocument();
  });
});
