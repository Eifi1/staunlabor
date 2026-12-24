"""Write what the API answers for every exhibit's defaults, so the pages' tests
can stand in for the server: `frontend/src/features/experiments/test-fixtures.json`.

`experiments.test.tsx` renders the pages against a fake API that answers from
this file, and reads its figures to check what a page prints. Hand-copied, the
file would go on answering an old model after the engine moved: every page test
green, drawing numbers the server no longer says. So it is written here, through
the app itself — `create_app()`, the routes and their wire models, exactly what
a browser receives — and `tests/unit/test_page_fixtures.py` fails the backend
suite when the app no longer answers what the file holds.

One request per route, each with the body `GET /experiments/defaults` answers
for it, which is what a page sends before anybody touches a slider. Not the
cases the simulations are held to (that is `write-experiments-cases.py`), and
no other input: a test that needs another answer builds it in the test.

Run from `backend/`:

    uv run python ../scripts/write-test-fixtures.py

In-process, over httpx: no server, no network, nothing random.
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path
from typing import Any

from httpx import ASGITransport, AsyncClient, Response

ROOT = Path(__file__).resolve().parents[1]
# `backend/` is not an installed package; the tests find it as their rootdir.
sys.path.insert(0, str(ROOT / "backend"))

from staunlabor.main import create_app  # noqa: E402
from staunlabor.security import EXPERIMENT_RUNS  # noqa: E402

TARGET = ROOT / "frontend/src/features/experiments/test-fixtures.json"
API = "/api/v1/experiments"

#: The file's keys, in the file's order: the defaults, then one exhibit's answer
#: each — sent its own part of the defaults, or nothing for the chair and the
#: Chladni plate, whose routes take no input.
POSTED = ("coil", "sphere", "platform", "race", "elephant", "smoke", "cannon", "wave", "pi")

#: Exhibits whose build comes with the defaults and whose page fetches the rest
#: with a GET, sending nothing: the Chladni plate's modes are the same for every
#: plate, its size and steel only scaling the tones.
FETCHED = ("chladni",)

#: Exhibits whose build comes with the defaults but which have no route of their
#: own: the page computes everything it shows in the browser, from the port.
UNROUTED = (
    "harmonograph",
    "cone",
    "parabola",
    "coupled",
    "peg",
    "maxwell",
    "chaos",
    "kapitza",
    "waterwheel",
    "foucault",
    "coriolis",
    "cradle",
    "well",
    "resonance",
    "rollers",
    "gyroscope",
    "arch",
    "levitation",
    "circuit",
    "plates",
    "vessel",
    "leidenfrost",
    "bounce",
    "overhang",
    "galton",
    "needle",
    "brownian",
    "decay",
    "dice",
    "film",
    "diver",
    "ship",
    "rainbow",
    "sky",
    "slits",
    "polarizer",
    "contact",
    "coffee",
    "jet",
    "beats",
    "spring",
    "string",
    "metronomes",
    "doppler",
    "buckling",
    "cage",
    "strobe",
    "pulfrich",
    "moire",
    "stirling",
    "unstir",
    "convection",
    "mirage",
    "wheels",
    "kelvin",
    "rubens",
    "glass",
    "whisper",
    "shepard",
    "rijke",
    "slinky",
    "caustic",
    "kaleidoscope",
    "orbit",
    "reaction",
    "ring",
    "beam",
    "snake",
    "inductor",
    "slot",
    "rocket",
    "lasso",
    "oloid",
    "bell",
    "window",
    "siren",
    "theremin",
    "mozart",
    "disk",
    "swivel",
    "dance",
    "mill",
    "leonardo",
    "pluck",
    "trapezoid",
    "room",
    "pipes",
    "forks",
    "moon",
    "thermal",
    "bicycle",
    "doors",
    "album",
    "egg",
    "forest",
    "wander",
    "blindspot",
    "guess",
    "ice",
    "hose",
    "ferrofluid",
    "mask",
    "billiards",
    "ramp",
    "front",
    "tiles",
    "compass",
    "launcher",
    "chill",
    "shadows",
    "drum",
    "cartpole",
    "teacup",
    "birthday",
    "rattleback",
    "cloud",
    "couette",
    "vowels",
    "penrose",
    "tuningfork",
    "xylophone",
    "graphite",
    "caesar",
    "vortex",
    "magdeburg",
    "hover",
    "pedal",
    "tablecloth",
    "pupil",
    "hotspot",
    "solar",
    "conics",
    "triangles",
    "chain",
    "drain",
    "wire",
    "whirl",
    "terrella",
    "hermann",
    "sundial",
    "ink",
    "echo",
    "superconductor",
    "coins",
    "bird",
    "sinking",
    "depth",
    "tornado",
    "feel",
    "stack",
    "shares",
    "arcs",
    "piston",
    "ballistic",
    "dilemma",
    "bucket",
    "bottles",
    "rupert",
    "bubbles",
    "jump",
    "rings",
    "cylinder",
    "faraday",
    "goggles",
    "spark",
    "pumping",
    "loop",
    "racket",
    "tippe",
    "blocks",
    "capstan",
    "girder",
    "runs",
    "parrondo",
    "bimetal",
    "heatpack",
    "vacuum",
    "acoustic",
    "catseye",
    "stairs",
    "benford",
    "secretary",
    "table",
    "spar",
    "curie",
    "escapement",
    "stone",
    "ram",
    "bone",
    "tensegrity",
    "photometer",
    "homopolar",
    "bungee",
    "scale",
    "clutch",
    "cat",
    "tension",
    "cloak",
    "rubber",
    "predator",
    "epidemic",
    "compost",
    "heart",
    "nerve",
    "ants",
    "scaling",
    "zebra",
    "tides",
    "phases",
    "greenhouse",
    "seasons",
    "quake",
    "sorting",
    "mountain",
    "hanoi",
    "conway",
    "lights",
    "hamming",
    "entropy",
    "keys",
    "eratosthenes",
    "yeast",
    "dose",
    "sunflower",
    "surfer",
    "salesman",
    "perceptron",
    "parallax",
    "tsunami",
    "glacier",
    "iceberg",
    "carbon",
    "drift",
    "oxygen",
    "adder",
    "turing",
    "enzyme",
    "copies",
    "peas",
    "moth",
    "raindrop",
    "geyser",
    "cellar",
    "avalanche",
    "lows",
    "thunder",
    "core",
    "fourcolours",
    "primes",
    "queue",
    "jam",
    "queens",
    "halving",
    "bridges",
    "barcode",
    "pixels",
    "babble",
    "flock",
    "waggle",
    "tree",
    "bat",
    "sleep",
    "transit",
    "eye",
    "hawaii",
    "retrograde",
    "hubble",
    "matching",
    "seats",
    "tunnel",
    "electrons",
    "bragg",
    "entangled",
    "voltaic",
    "rust",
    "electrolysis",
    "balmer",
    "photoeffect",
    "ammonia",
    "photonkey",
    "packing",
    "laser",
    "glowstick",
    "sugarlight",
    "goldfoil",
    "titration",
    "soap",
    "saltice",
    "candle",
    "chromatography",
    "quantumdot",
    "spin",
    "osmosis",
    "radon",
    "still",
    "shielding",
    "reactor",
    "binding",
    "iontrap",
    "polymer",
    "molecules",
    "orbitals",
    "periodic",
    "lock",
    "microwave",
    "lung",
    "mri",
    "touch",
    "gears",
    "damper",
    "planetary",
    "differential",
    "buffer",
    "press",
    "silence",
    "waterfall",
    "samegrey",
    "phi",
    "lensing",
    "transistor",
    "hologram",
    "masking",
    "decibel",
    "hourglass",
    "weber",
    "maze",
    "mobius",
    "nim",
    "siphon",
    "regression",
    "thermos",
    "pulleys",
    "heatpump",
    "telescope",
    "boom",
    "golfball",
    "timbre",
    "lightsail",
    "oximeter",
    "fusion",
    "bow",
    "muscle",
    "cruising",
    "boomerang",
    "dominoes",
    "slingshot",
    "areas",
    "stroop",
    "choice",
    "temperament",
    "moonbrake",
    "descent",
    "roche",
    "precession",
    "iceage",
    "pulsar",
    "positron",
    "snowflake",
    "quartz",
    "massspec",
    "sweetspot",
    "lithium",
    "sail",
    "locate",
    "hulahoop",
    "afterimage",
    "trebuchet",
    "staging",
    "brakes",
    "linkage",
    "engine",
    "gomboc",
    "governor",
    "flywheel",
    "uncertainty",
    "codon",
    "transformer",
    "mains",
    "rotor",
    "gyrocompass",
    "worldmap",
    "sewing",
    "airbag",
    "strider",
    "shower",
    "powerline",
    "gps",
    "eclipse",
    "zip",
    "impossible",
    "sandpile",
    "breath",
    "ozone",
    "soda",
    "limescale",
    "oilfilm",
    "glow",
    "washboard",
    "reservoir",
    "resistance",
    "reverb",
    "isomers",
    "sodium",
    "atomclock",
    "truss",
    "windturbine",
    "wing",
    "honeycomb",
    "camera",
)


#: The requests :func:`_ask` sends that spend the calculation budget: every one
#: but the defaults.
CHARGED = len(POSTED) + 1 + len(FETCHED)


def _answer(response: Response) -> Any:
    # A refusal written into the file would be a page test's "engine answer".
    # A 429 cannot happen (CHARGED requests, well inside EXPERIMENT_RUNS, which
    # _ask asserts), so any status but 200 is the app's fault and stops the write.
    if response.status_code != 200:
        raise SystemExit(
            f"{response.request.method} {response.request.url.path}: {response.status_code} {response.text}"
        )
    return response.json()


async def _ask() -> tuple[Any, dict[str, Any], Any, dict[str, Any]]:
    # The suite's own client (tests/conftest.py): starlette's TestClient warns
    # that its httpx is deprecated.
    assert EXPERIMENT_RUNS.max_hits > CHARGED, "the writer would run into its own budget"
    async with AsyncClient(transport=ASGITransport(app=create_app()), base_url="http://test") as client:
        defaults = _answer(await client.get(f"{API}/defaults"))
        answers = {name: _answer(await client.post(f"{API}/{name}", json=defaults[name])) for name in POSTED}
        chair = _answer(await client.get(f"{API}/chair"))
        fetched = {name: _answer(await client.get(f"{API}/{name}")) for name in FETCHED}
    return defaults, answers, chair, fetched


def fixtures() -> dict[str, Any]:
    defaults, answers, chair, fetched = asyncio.run(_ask())
    return {
        "_note": (
            "Written by `cd backend && uv run python ../scripts/write-test-fixtures.py`: what the API answers "
            "for each exhibit's defaults; the pages' tests read it as the engine's answers. Do not edit by hand."
        ),
        "defaults": defaults,
        "coil": answers["coil"],
        "chair": chair,
        **fetched,
        **{name: answers[name] for name in POSTED if name != "coil"},
    }


def serialised() -> str:
    return json.dumps(fixtures(), indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    TARGET.write_text(serialised(), encoding="utf-8")
    sys.stdout.write(f"wrote {TARGET}\n")
