/**
 * Writes `backend/staunlabor/domain/exhibits.json`: every exhibit with the day it
 * ships and its topics, and where the experiment of the day starts, as
 * `exhibits.ts` and `daily-start.ts` say. The server plans the days from it
 * (`staunlabor/domain/daily_pick.py`); nobody edits it by hand, and
 * `daily.test.ts` fails when it is stale. After a new exhibit, a new topic or a
 * moved start day:
 *
 *     node scripts/write-catalogue.mjs
 *
 * Node loads the two files as they are (type stripping, node 22.18 and later).
 */
import { writeFileSync } from "node:fs";
import { EXHIBITS } from "../frontend/src/features/experiments/exhibits.ts";
import {
  DAILY_FROM,
  SHOWN_WEEKS,
} from "../frontend/src/features/experiments/daily-start.ts";

const line = ({ exhibit, since, topics }) =>
  `    ${JSON.stringify({ exhibit, since, topics })}`;
const text = `{
  "from": ${JSON.stringify(DAILY_FROM)},
  "weeks": ${JSON.stringify(SHOWN_WEEKS)},
  "exhibits": [
${EXHIBITS.map(line).join(",\n")}
  ]
}
`;
const target = new URL(
  "../backend/staunlabor/domain/exhibits.json",
  import.meta.url,
);
writeFileSync(target, text);
console.log(`${EXHIBITS.length} exhibits`);
