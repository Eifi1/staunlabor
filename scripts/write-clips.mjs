#!/usr/bin/env node
/**
 * Short clips for posts, `clips/<card>.mp4`: the link-preview card of
 * `frontend/src/features/experiments/preview-card.tsx`, but moving, a few
 * seconds of each exhibit's own preview at 1920 × 1008 (the card's 1200 × 630
 * at 1.6). A shared link shows only the card's still picture: LinkedIn reads
 * `og:image`, not `og:video`, and an animated GIF there stays on its first
 * frame. A clip uploaded into the post itself plays, with the link in the
 * text (Marcel, 2026-11-20).
 *
 *     node scripts/write-clips.mjs                     # every card
 *     node scripts/write-clips.mjs cone race           # these only
 *     node scripts/write-clips.mjs --lang en --seconds 12 cone
 *     node scripts/write-clips.mjs --pace 0.25 waterwheel   # the exhibit's own pace
 *
 * The clips are not committed (`clips/` is in .gitignore): a few MB each, and
 * nothing on the site uses them.
 *
 * How, and why so:
 * - **The page's clock is Playwright's** (`page.clock`), paused: every frame
 *   advances the time by exactly 1/FPS and is then photographed, so a slow
 *   machine makes a slow run, never a stuttering or hurried clip. The previews
 *   draw from `requestAnimationFrame` and `performance.now`, which the clock
 *   drives. The run checks that the page's time over the frames is the
 *   clip's length. A clip still shows the preview's own pace: the
 *   waterwheel's preview runs at four times the exhibit's time, Foucault's at
 *   3600 times (`PREVIEW_SPEED` and `preview ? n` in the pages). `--pace`
 *   scales the page's time per second of clip: 0.25 films the waterwheel's
 *   preview at the exhibit's own pace, where a post's clip should show it
 *   so (Marcel, 2026-12-08, of the pendulum wave's, then at twice).
 * - **ffmpeg encodes the frames themselves** (since 2026-12-20), as MP4
 *   (H.264), the one format every guide to LinkedIn's uploads agrees on: each
 *   frame is one 1/FPS step, so the clip has exactly seconds × FPS of them.
 *   Until then Chromium's MediaRecorder recorded them played into a canvas,
 *   and its timestamps wobbled with the machine's load: the coriolis clip of
 *   2026-12-15 held 11 frames for 50–239 ms and lost 11, which Marcel saw.
 * - **Constant bitrate with a silent sound track**: a near-still preview came
 *   out of the recorder at 230–295 kbit/s, near LinkedIn's floor of 192, and
 *   its processing hung ("In Bearbeitung …", coriolis, 2026-12-15); the same
 *   clip at a constant 4 Mbit/s with a silent AAC track went through. Here
 *   6 Mbit/s, room for the dense drawings (Newton's rings).
 * - **Checked**: ffprobe counts the frames, and a clip with one missing or
 *   one too many is an error, not a file.
 *
 * Needs ffmpeg and ffprobe on the PATH (`sudo apt install ffmpeg`).
 *
 * Like `write-previews.mjs` it starts its own Vite dev server
 * (`preview-server.mjs`), whose `/api` goes to STAUNLABOR_PREVIEW_API
 * (default: the dev API, http://localhost:8002).
 */
import { spawn } from "node:child_process";
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { PORTS, ROOT, withPreviewServer } from "./preview-server.mjs";

const OUT = path.join(ROOT, "clips");
const FPS = 30;
/** The card's size, and the scale it is photographed at: 1920 × 1008, even
 *  on both sides as H.264 wants, and sharp in a feed's full width. */
const CARD = { width: 1200, height: 630 };
const SCALE = 1.6;
/** H.264 at this constant rate, kbit/s: drawings on a plain ground stay
 *  clean, and no clip comes near LinkedIn's floor (see above). */
const KBITS = 6000;
/** Played before the first frame: past the very first instant, where some
 *  previews have not drawn their motion yet. The smoke ring needs its push. */
const PREROLL_DEFAULT_MS = 500;
/** The fake clock's `requestAnimationFrame` comes every 16 ms. */
const ANIMATION_FRAME_MS = 16;
const PREROLL_MS = { smoke: 2500 };

function options(argv) {
  const out = { lang: "de-CH", seconds: 10, pace: 1, cards: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--lang") out.lang = argv[++i];
    else if (argv[i] === "--seconds") out.seconds = Number(argv[++i]);
    else if (argv[i] === "--pace") out.pace = Number(argv[++i]);
    else out.cards.push(argv[i]);
  }
  if (!(out.seconds > 0 && out.seconds <= 60)) throw new Error("--seconds: 1 to 60");
  if (!(out.pace > 0 && out.pace <= 10)) throw new Error("--pace: above 0, up to 10");
  return out;
}

/** Lets the page's pending React work run: a message, which the fake clock
 *  does not hold back as it holds timeouts. */
const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = () => resolve();
        channel.port2.postMessage(0);
      }),
  );

/** The card, loaded under the fake clock, and its frames as JPEG. */
async function frames(page, origin, card, lang, seconds, pace) {
  // Paused at once: an installed clock otherwise also runs in real time, and
  // every screenshot's own time went into the clip on top of its 1/FPS.
  const start = Date.now();
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 1000);
  await page.goto(`${origin}/preview-card.html?card=${card}&lang=${lang}`);
  // Loading needs the network (real) and the page's timers (the clock's):
  // both, a little at a time.
  const deadline = Date.now() + 60_000;
  while (!(await page.evaluate(() => document.documentElement.dataset.loaded === "true"))) {
    if (Date.now() > deadline) throw new Error(`${card}: not loaded after 60 s`);
    await page.clock.runFor(50);
    await page.waitForTimeout(50);
  }
  await page.clock.runFor(PREROLL_MS[card] ?? PREROLL_DEFAULT_MS);
  const shots = [];
  const before = await page.evaluate(() => performance.now());
  for (let i = 0; i < seconds * FPS; i++) {
    // Whole milliseconds, 33, 33, 34, …: the clock rounds a step of 33.3 up,
    // which made each second 1.02.
    let left = Math.round(((i + 1) * 1000 * pace) / FPS) - Math.round((i * 1000 * pace) / FPS);
    // One animation frame at a time, React's render after each, as a browser has it:
    // two in one step both counted from the same state, and a preview that keeps its
    // time in state ran at half its pace (parallax, 2026-12-27).
    for (; left > 0; left -= ANIMATION_FRAME_MS) {
      await page.clock.runFor(Math.min(left, ANIMATION_FRAME_MS));
      await settle(page);
    }
    shots.push(await page.screenshot({ type: "jpeg", quality: 92 }));
  }
  // The page's time over the frames is the clip's, or the clip plays at the
  // wrong speed: a clock left running added each screenshot's own time, and
  // the first clips ran several times too fast (Marcel, 2026-11-20).
  const filmed = (await page.evaluate(() => performance.now())) - before;
  if (Math.abs(filmed - seconds * 1000 * pace) > 1) {
    throw new Error(`${card}: ${(filmed / 1000).toFixed(2)} s of the page in ${seconds} s of clip at pace ${pace}`);
  }
  return shots;
}

/** Runs a program to its end; its standard output, or an error with its
 *  standard error. `input`, a list of buffers, goes to its standard input. */
function run(program, args, input = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (err += chunk));
    child.on("error", (error) =>
      reject(error.code === "ENOENT" ? new Error(`${program} not found: sudo apt install ffmpeg`) : error),
    );
    child.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`${program}: ${err.trim()}`))));
    // One frame after the other, each written once the pipe has room.
    (async () => {
      for (const buffer of input) {
        if (!child.stdin.write(buffer)) await new Promise((go) => child.stdin.once("drain", go));
      }
      child.stdin.end();
    })().catch(reject);
  });
}

/** The frames as MP4 at FPS: H.264 at a constant KBITS, yuv420p in TV range
 *  with BT.709 (the screenshots are full-range JPEG), a silent AAC track, the
 *  index in front. Then the frames counted back. */
async function encode(shots, file) {
  const rate = `${KBITS}k`;
  await run(
    "ffmpeg",
    [
      ["-y", "-hide_banner", "-loglevel", "error"],
      ["-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-"],
      ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000"],
      ["-map", "0:v", "-map", "1:a", "-shortest"],
      ["-vf", "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p"],
      ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"],
      ["-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-r", String(FPS)],
      ["-b:v", rate, "-minrate", rate, "-maxrate", rate, "-bufsize", rate],
      ["-x264-params", "nal-hrd=cbr:force-cfr=1"],
      ["-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", file],
    ].flat(),
    shots,
  );
  const probe = JSON.parse(
    await run("ffprobe", [
      ...["-v", "error", "-select_streams", "v:0", "-count_frames"],
      ...["-show_entries", "stream=nb_read_frames", "-of", "json", file],
    ]),
  );
  const counted = Number(probe.streams?.[0]?.nb_read_frames);
  if (counted !== shots.length) throw new Error(`${file}: ${counted} frames, ${shots.length} filmed`);
}

const { lang, seconds, pace, cards: asked } = options(process.argv.slice(2));
await withPreviewServer(PORTS.clips, asked, async ({ cards, origin }) => {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const card of cards) {
      // A fresh page for each card: the fake clock is installed once a page.
      const page = await browser.newPage({
        viewport: CARD,
        deviceScaleFactor: SCALE,
        colorScheme: "light",
        reducedMotion: "no-preference",
        locale: lang,
      });
      page.on("pageerror", (error) => console.error(`  page error: ${error.message}`));
      try {
        const shots = await frames(page, origin, card, lang, seconds, pace);
        const file = path.join(OUT, lang === "de-CH" ? `${card}.mp4` : `${card}.${lang}.mp4`);
        await encode(shots, file);
        const { size } = await stat(file);
        console.log(
          `${card} → ${path.relative(process.cwd(), file)} (${(size / 1e6).toFixed(1)} MB, ${shots.length} frames)`,
        );
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});
