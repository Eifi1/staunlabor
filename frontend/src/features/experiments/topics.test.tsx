/**
 * The topics' page (`topics-page.tsx`) and its list (`topics.ts`): a card per
 * topic an exhibit is about, with the drawing of one of its exhibits, its
 * count, its text and the three exhibits the text names; the whole card leads
 * to the page of every exhibit filtered by the topic.
 */
import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { E, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EXHIBITS, TOPICS, TOPICS_SHOWN } from "./exhibits";
import { TOPIC_ENTRIES, exhibitsAbout, topicHref } from "./topics";
import { TopicsPage } from "./topics-page";

describe("the topics' list", () => {
  it("has an entry for every topic, its three examples and its picture about it", () => {
    for (const topic of TOPICS) {
      const { picture, examples } = TOPIC_ENTRIES[topic];
      const about = exhibitsAbout(topic).map((entry) => entry.exhibit);
      if (!TOPICS_SHOWN.includes(topic)) continue;
      expect(new Set(examples).size, topic).toBe(3);
      for (const exhibit of examples) expect(about, `${topic}: ${exhibit}`).toContain(exhibit);
      expect(examples, topic).toContain(picture);
    }
  });

  it("gives every topic its own picture and its own icon", () => {
    const pictures = TOPICS_SHOWN.map((topic) => TOPIC_ENTRIES[topic].picture);
    const icons = TOPICS_SHOWN.map((topic) => TOPIC_ENTRIES[topic].icon);
    expect(new Set(pictures).size).toBe(TOPICS_SHOWN.length);
    expect(new Set(icons).size).toBe(TOPICS_SHOWN.length);
  }, 180_000);
});

describe("the topics' page", () => {
  const renderTopics = async () => {
    mockExperiments();
    const view = renderWithProviders(<TopicsPage />, { initialEntries: ["/topics"] });
    // Every card's picture loads its exhibit's module.
    await waitFor(() => expect(view.container.querySelector("[aria-busy='true']")).toBeNull(), { timeout: 60_000 });
    return view;
  };

  it("shows a card per topic, each leading to the exhibits about it", async () => {
    await renderTopics();
    expect(screen.getByRole("heading", { level: 1, name: E.topic_page.title })).toBeInTheDocument();
    const titles = screen.getAllByRole("heading", { level: 2 });
    expect(titles.map((title) => title.textContent)).toEqual(TOPICS_SHOWN.map((topic) => E.topics[topic]));
    for (const [i, topic] of TOPICS_SHOWN.entries()) {
      expect(within(titles[i]).getByRole("link")).toHaveAttribute("href", topicHref(topic));
    }
  }, 60_000);

  it("gives each card its picture, its count, its text and its three exhibits", async () => {
    await renderTopics();
    for (const topic of TOPICS_SHOWN) {
      const { picture, examples } = TOPIC_ENTRIES[topic];
      // A plain string: the names of 470 exhibits twice in one template are a union too large for tsc.
      const still: string = `[data-still="${picture}"]`;
      const title = screen.getByRole("heading", { level: 2, name: E.topics[topic] });
      let card = title.parentElement;
      while (card && !card.querySelector(still)) card = card.parentElement;
      expect(card, topic).not.toBeNull();
      const inCard = within(card as HTMLElement);
      expect(card?.querySelector(`${still} svg, ${still} canvas`), topic).not.toBeNull();
      const count = exhibitsAbout(topic).length;
      expect(inCard.getByText(count === 1 ? `${count} exhibit` : `${count} exhibits`)).toBeInTheDocument();
      expect(inCard.getByText(E.topic_page.about[topic])).toBeInTheDocument();
      for (const exhibit of examples) {
        const path = EXHIBITS.find((entry) => entry.exhibit === exhibit)?.path;
        expect(inCard.getByRole("link", { name: E.exhibits[exhibit].title }), `${topic}: ${exhibit}`).toHaveAttribute(
          "href",
          path,
        );
      }
    }
  }, 60_000);
});
