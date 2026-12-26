/**
 * The page of the vaccinated who protect the rest against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; an outbreak taken to its end and another drawn; the groups of
 * unprotected people; people who all meet alike; a check case's "Set it up"; the preview.
 *
 * Nothing moves until it is started, so no frame is waited for; the run itself is the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { HerdimmunityPage, HerdimmunityPreview } from "./herdimmunity-page";
import { outbreak, reproduction, town } from "./simulate/herdimmunity";

const X = E.herdimmunity;
const P = X.play;
const S = X.status;
const START = { r0: 15, vaccinated: 0.8, clustered: 0, meet: "neighbours" } as const;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const n = (value: number, digits = 0) => formatNumber(value, digits, "en");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const drawn = (open: number, ill: number, had: number) =>
  screen.findByRole("img", {
    name: fill(X.view, { people: "1600", open: String(open), ill: String(ill), had: String(had) }),
  });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
type Setup = Parameters<typeof outbreak>[0];
const startLine = (setup: Setup) => {
  const unprotected = town(setup.vaccinated, setup.clustered);
  return fill(S.start, { all: n(unprotected.length), met: n(reproduction(setup, unprotected), 2) });
};
const endLine = (setup: Setup, run: number) => {
  const unprotected = town(setup.vaccinated, setup.clustered);
  const [all, ill] = [unprotected.length, outbreak(setup, unprotected, run).ill.length];
  return fill(S.over, { ill: n(ill), all: n(all), spared: n(all - ill) });
};

beforeEach(() => {
  mockExperiments();
});

describe("protected without a jab", () => {
  it("draws the town with its first ill person, every equation explained", async () => {
    renderWithProviders(<HerdimmunityPage />);
    expect(await drawn(320, 1, 0)).toBeInTheDocument();
    await says(`${startLine(START)} ${S.grows}`);
    expect(screen.getByRole("img", { name: X.view_hundred })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.chart.view })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("goes to the outbreak's end, and draws another one from its start", async () => {
    renderWithProviders(<HerdimmunityPage />);
    await drawn(320, 1, 0);
    press(P.to_end);
    expect(await drawn(320, 0, 275)).toBeInTheDocument();
    await says(endLine(START, 0));
    expect(button(P.to_end)).toBeDisabled();
    press(P.dice);
    expect(await drawn(320, 1, 0)).toBeInTheDocument();
    press(P.to_end);
    await says(endLine(START, 1));
  });

  it("says that enough are vaccinated and still too few where the unprotected live together", async () => {
    renderWithProviders(<HerdimmunityPage />);
    await drawn(320, 1, 0);
    setSlider(P.vaccinated, 95);
    await says(`${startLine({ ...START, vaccinated: 0.95 })} ${S.fades}`);
    setSlider(P.clustered, 100);
    await says(`${startLine({ ...START, vaccinated: 0.95, clustered: 1 })} ${S.grows} ${S.gap}`);
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.anyone })));
    await says(`${startLine({ ...START, vaccinated: 0.95, clustered: 1, meet: "anyone" })} ${S.fades}`);
  });

  it("changes to the flu", async () => {
    renderWithProviders(<HerdimmunityPage />);
    await drawn(320, 1, 0);
    press(P.flu);
    await says(`${startLine({ ...START, r0: 1.3 })} ${S.fades}`);
  });

  it("sets up a check case: nobody vaccinated, everyone meeting alike", async () => {
    renderWithProviders(<HerdimmunityPage />);
    await drawn(320, 1, 0);
    // The clustering of the source's own towns cannot be set up.
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    expect(await drawn(1600, 1, 0)).toBeInTheDocument();
    await says(`${startLine({ r0: 2, vaccinated: 0, clustered: 0, meet: "anyone" })} ${S.grows}`);
  });

  it("previews the town, no controls", async () => {
    renderWithProviders(<HerdimmunityPreview paused />);
    expect(await drawn(320, 1, 0)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
