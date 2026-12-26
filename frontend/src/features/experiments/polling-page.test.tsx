/**
 * The page of the poll of a thousand against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; one more poll, new polls, another country, a village where all are asked, a lopsided sample and
 * the ballots of 1936; a check case's "Set it up"; the preview.
 *
 * Nothing moves until it is started, so no frame is waited for; the run itself is the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import type { PollingRequest } from "@/shared/types/experiments";
import { PollingPage, PollingPreview } from "./polling-page";
import { gather, poll } from "./simulate/polling";

const X = E.polling;
const P = X.play;
const S = X.status;
const START: PollingRequest = { share: 0.55, people: 8_000_000, asked: 1000, eager: 1, seed: 4 };
const DIGEST: PollingRequest = { ...START, share: 0.6246, people: 44_427_179, asked: 2_266_566, eager: 2.314 };
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const drawn = () => screen.findByRole("img", { name: X.view });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
/** What the page must say after so many polls of a country, where one digit is enough. */
function lineOf(setup: PollingRequest, polls = 16, digits = 1) {
  const last = poll(setup, polls - 1);
  const percent = (share: number) => formatNumber(100 * share, digits, "en");
  const latest = fill(S.latest, {
    result: percent(last.result),
    margin: percent(last.margin),
    truth: percent(setup.share),
  });
  const hits = fill(S.hits, { hits: String(gather(setup, 0, polls)), polls: String(polls) });
  return `${latest} ${last.hit ? S.hit : S.miss} ${hits}`;
}

beforeEach(() => {
  mockExperiments();
});

describe("the poll of a thousand", () => {
  it("draws the first sixteen polls, fourteen of them hits, every equation explained", async () => {
    renderWithProviders(<PollingPage />);
    expect(await drawn()).toBeInTheDocument();
    await says(lineOf(START));
    expect(lineOf(START)).toContain(fill(S.hits, { hits: "14", polls: "16" }));
    expect(screen.getByRole("img", { name: X.size.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.more.view })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("adds a poll", async () => {
    renderWithProviders(<PollingPage />);
    await drawn();
    press(P.next);
    await says(lineOf(START, 17));
    press(P.next);
    await says(lineOf(START, 18));
  });

  it("asks a village whole, where chance has nothing left to do", async () => {
    renderWithProviders(<PollingPage />);
    await drawn();
    type(P.people, "20000");
    await says(lineOf({ ...START, people: 20_000 }));
    type(P.people, "1000");
    await says(fill(S.everyone, { result: "55.0" }));
  });

  it("goes astray once one side answers more readily", async () => {
    renderWithProviders(<PollingPage />);
    await drawn();
    setSlider(P.eager, 2);
    const lopsided = { ...START, eager: 2 };
    await says(lineOf(lopsided));
    expect(gather(lopsided, 0, 16)).toBe(0);
  });

  it("asks as the Literary Digest did in 1936, and no poll hits", async () => {
    renderWithProviders(<PollingPage />);
    await drawn();
    expect(screen.queryByText(P.digest_note)).not.toBeInTheDocument();
    press(P.digest);
    await says(lineOf(DIGEST));
    // Who yes and no stand for.
    expect(screen.getByText(P.digest_note)).toBeInTheDocument();
    expect(gather(DIGEST, 0, 16)).toBe(0);
  });

  it("sets up a check case", async () => {
    renderWithProviders(<PollingPage />);
    await drawn();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.share)).toMatch(/50/));
    const asked = screen.getByRole<HTMLInputElement>("textbox", { name: P.asked });
    expect(asked.value.replaceAll(/\D/g, "")).toBe("72000");
    act(() => fireEvent.click(buttons[5]));
    await says(lineOf(DIGEST));
  });

  it("previews the polls, no controls", async () => {
    renderWithProviders(<PollingPreview paused />);
    expect(await drawn()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
