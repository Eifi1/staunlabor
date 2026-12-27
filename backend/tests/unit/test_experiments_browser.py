"""The engine still answers what the experiments' browser simulations are held to.

The exhibits' time loops run in the browser
(`frontend/src/features/experiments/simulate/`), ported from
`domain/experiments/`. `simulate.test.ts` holds the ports to `simulate/cases/`;
this file holds those cases to the engine. Without it a change to the
physics here would leave the browser drawing the old model with every test
green — the port's test would still pass against a file nobody rewrote. So a
change to an exhibit's module fails here until the file is written again
(`scripts/write-experiments-cases.py`), and then fails in the frontend until
the port follows.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import pytest

from tests.unit.written_files import differences, load_script

pytestmark = pytest.mark.unit


@pytest.fixture(scope="module")
def writer() -> Any:
    return load_script("write-experiments-cases.py")


@pytest.fixture(scope="module")
def stored(writer: Any) -> Any:
    return writer.stored()


#: The parts the cases are worked out in, one a writer, the first exhibits' cases
#: with the first: eight parts of a hundred writers each took up to three minutes,
#: and the whole suite waited for the last of them.
WRITERS = [
    name.removeprefix("_").removesuffix("_cases") for name in load_script("write-experiments-cases.py").writers()
]


@pytest.mark.parametrize("number", range(len(WRITERS)), ids=WRITERS)
def test_the_browser_s_cases_are_what_the_engine_answers(writer: Any, stored: Any, number: int):
    """Held as `simulate.test.ts` holds the ports: within 1e-9, a curve's points
    within 1e-9 of the curve's largest value. Point by point to 1e-12, CI's
    Ubuntu 26.04 (CPython 3.14.4) failed what this machine wrote: the lasso's
    long run, where a last bit rounded the other way grows to 5e-11, and the
    slot's 1.4e-17, a hyperbola's crossing of zero, as 2.8e-17. A changed model
    moves its numbers by far more."""
    # Through JSON, as the files went.
    fresh = json.loads(json.dumps(writer.share(number, len(WRITERS))))
    held = {name: stored.get(name) for name in fresh}
    held["constants"] = {name: stored["constants"].get(name) for name in fresh["constants"]}
    found = differences(held, fresh, rel_tol=1e-9, curves=True)
    assert not found, (
        "simulate/cases/*.json are not what the engine answers; run "
        "`cd backend && uv run python ../scripts/write-experiments-cases.py`, then make the port agree:\n"
        + "\n".join(found[:20])
    )


def test_no_case_is_left_from_an_exhibit_nobody_writes_any_more(writer: Any, stored: Any):
    """The parts above compare what they write; a file or a constant whose writer has
    gone would answer to nobody."""
    source = Path(writer.__file__).read_text(encoding="utf-8")
    named = set(re.findall(r'"(\w+)"', source))
    assert set(stored) | set(stored["constants"]) <= named


def test_the_cases_cross_every_branch_a_page_can_reach(stored: Any):
    """What the cases are for: a ball captured by a sweep and one left behind
    by a jump, a hollow ball, a swing along a line, a ball that leaves the wall;
    a car that reaches a top on the default build, the buttons both ways, a
    late and an early hand, an open coil, nobody, a recording; and the timing
    curve, braking at its late end."""
    verdicts = {c["name"]: c["ring"]["verdict"] for c in stored["smoke"]}
    assert {"ring", "too_fast", "too_slow"} <= set(verdicts.values()), "a ring, a smear and a drift"
    assert any(c["ring"]["trailing"] for c in stored["smoke"]), "a slug past the formation number"
    elephants = {c["name"]: c["run"] for c in stored["elephant"]}
    assert elephants["a tilt it cannot hold"]["fell_at_s"] is not None, "a ball that falls out"
    assert all(r["fell_at_s"] is None for name, r in elephants.items() if name != "a tilt it cannot hold")
    rested = elephants["too little air"]["y_m"]["values"]
    assert max(rested) == min(rested), "a ball the air cannot lift sits on the rim"
    assert any(p["s_m"] < 0 for p in stored["elephant_points"]), "a point behind the opening, where no air blows"
    cannons = {c["name"]: c for c in stored["cannon"]}
    exhibit = cannons["the exhibit"]["drop"]["contacts"]
    floor = next(c for c in exhibit if c["contact"] == 0)
    assert any(c["contact"] == 1 and c["start_s"] < floor["end_s"] for c in exhibit), "contacts that overlap"
    assert any(c["end_s"] is None for case in cannons.values() for c in case["drop"]["contacts"]), "one still closed"
    high = cannons["upside down from high up"]["drop"]["contacts"]
    floor = next(c for c in high if c["contact"] == 0)
    assert any(c["contact"] > 0 and c["start_s"] < floor["start_s"] for c in high), "a contact resting in the fall"
    lossless = [c for c in cannons["one ball, lossless"]["drop"]["contacts"] if c["end_s"] is not None]
    assert lossless and abs(lossless[0]["parting_m_s"] - lossless[0]["closing_m_s"]) < 0.01, "a ball that loses nothing"
    pits = stored["pit"]
    assert all(c["run"]["still"] for c in pits), "every pit case runs until the balls lie still"
    assert any(c["inertia"] == 0 for c in pits), "a block that slides, which does not turn"
    assert any(c["inertia"] > 0.5 for c in pits), "a hollow ball"
    regimes = {c["regime"] for c in stored["circuit"]}
    assert regimes == {"swings", "critical", "creeps"}, "a circuit that swings, one at the edge, one that creeps back"
    falls = stored["plates"]
    assert any(c["figures"]["terminal_m_s"] is None for c in falls), "a plate that falls freely"
    assert any(c["teeth"] == [12, 0.008] and c["plate"]["height_m"] == 0.118 for c in falls), "teeth that fit exactly"
    assert any(c["figures"]["ripple"] is not None and c["figures"]["ripple"] > 0.01 for c in falls), (
        "a brake that ripples"
    )
    balls = stored["bounce"]
    strikes = [c["run"]["impacts_s"] for c in balls]
    counts = [s["length"] if isinstance(s, dict) else len(s) for s in strikes]
    assert max(counts) > 500 and min(counts) < 20, "a ball that bounces nearly forever, and a dull one"
    assert any(c["terminal_m_s"] < 5 for c in balls) and any(c["terminal_m_s"] > 1000 for c in balls), "air and none"
    assert any(c["states"][-1] == [0.0, 0.0] for c in balls), "a ball that lies still"
    stacks = stored["overhang"]["stacks"]
    assert any(s["holds"] for s in stacks) and any(not s["holds"] for s in stacks), "a stack that holds, one that tips"
    assert any(any(layer["margin"] == -1.0 for layer in s["layers"]) for s in stacks), "a block off its footing"
    boards = stored["galton"]["boards"]
    assert any(b["p"] == 0.0 for b in boards) and any(b["p"] == 1.0 for b in boards), "all to one side, both ways"
    assert any(b["rows"] == 24 for b in boards) and any(b["normal"] is None for b in boards), "the widest, no curve"
    seeds = {r["seed"] for r in stored["galton"]["runs"]}
    assert 0 in seeds and 2**32 - 1 in seeds, "seeds at both ends of the 32 bits"
    dropped = stored["needle"]["drops"]
    assert any(d["total"] > d["hits"] for d in dropped), "a long needle crossing two lines and more"
    assert any(d["total"] == d["hits"] for d in dropped), "short needles, one crossing at most"
    assert {u["seed"] for u in stored["needle"]["uniforms"]} >= {0, 2**32 - 1}, "seeds at both ends"
    walks = stored["brownian"]["runs"]
    assert {r["seed"] for r in walks} >= {0, 2**32 - 1}, "walks from seeds at both ends of the 32 bits"
    assert any(r["droplets"] == 1 and r["steps"] == 1 for r in walks), "one droplet, one step"
    assert any(r["droplets"] == 500 and r["steps"] == 400 for r in walks), "the exhibit's run"
    builds = {(b["radius_um"], b["celsius"]) for b in stored["brownian"]["builds"]}
    assert {(0.2, 10.0), (2.0, 90.0)} <= builds, "the smallest droplet in the coldest water, the largest in the warmest"
    boxes = stored["decay"]["boxes"]
    assert {b["sides"] for b in boxes} == {4, 6, 8, 10, 12, 20}, "every die the page offers"
    assert {b["dice"] for b in boxes} >= {1, 1000}, "the smallest box and the largest"
    assert any(b["marked"] == b["sides"] - 1 for b in boxes), "a die with one face left in"
    dice_runs = stored["decay"]["runs"]
    assert {r["seed"] for r in dice_runs} >= {0, 2**32 - 1}, "runs from seeds at both ends of the 32 bits"
    assert any(r["dice"] == 1 for r in dice_runs) and any(r["dice"] == 1000 for r in dice_runs), "one die, a thousand"
    efron_odds = stored["dice"]["odds"]
    assert {o["dice"] for o in efron_odds} == {1, 2}, "Efron's dice one each and two each"
    assert any(o["odds"]["draws"] > 0 for o in efron_odds), "dice that end level, two each"
    duels = stored["dice"]["runs"]
    assert {r["seed"] for r in duels} >= {0, 2**32 - 1}, "games from seeds at both ends of the 32 bits"
    assert {r["games"] for r in duels} >= {1, 1000}, "one game, and the most"
    snakes = stored["snake"]
    assert {c["sides"] for c in snakes["curves"]} == {4, 6, 8, 10, 12}, "every die the page offers"
    assert any(len(c["starts"]) == 1 for c in snakes["curves"]), "one path, never apart"
    rows = snakes["rows"]
    assert {r["seed"] for r in rows} >= {0, 2**32 - 1}, "rows from seeds at both ends of the 32 bits"
    meetings = [m["die"] for r in rows for m in r["meetings"]]
    assert None in meetings and any(m is not None for m in meetings), "paths that meet, and paths that stay apart"
    tallies = snakes["tallies"]
    assert any(t["seed"] + t["rows"] > 2**32 for t in tallies), "a run of rows past 2³² − 1"
    assert any(t["rows"] == 10_000 for t in tallies), "the most rows a run throws"
    films = stored["film"]["cases"]
    assert {c["tears"] for c in films} == {True, False}, "a film between the rings, and one torn"
    assert {c["figures"]["least"] for c in films if not c["tears"]} == {True, False}, "the least area, and not"
    dives = stored["diver"]
    ends = {
        (c["run"]["depth_m"]["values"][-1], c["bottle"]["depth_m"])
        for c in dives
        if isinstance(c["run"]["depth_m"], dict)
    }
    assert any(end == 0.0 for end, _ in ends) and any(end == depth for end, depth in ends), "up to the top and down"
    hulls = stored["ship"]
    assert {c["figures"]["loll_deg"] is None for c in hulls} == {True, False}, "a hull that lolls, and upright ones"
    assert any(c["figures"]["vanishing_deg"] is None for c in hulls), "a hull that comes back from any heel"
    assert any(abs(c["run"]["phi"]["values"][-1]) > 2.5 for c in hulls), "a hull that goes keel up"
    beads = stored["rainbow"]
    assert any(c["exit"][-1] < 0 for c in beads) and any(c["exit"][-1] > 0 for c in beads), "rays out on both sides"
    shown = stored["colour"]["screen"]
    assert any(min(c["rgb"]) < 0 for c in shown) and any(max(c["rgb"]) > 1 for c in shown), "below and above"
    downs = stored["sky"]["down"]
    assert any(c["m"] == 1 for c in downs) and any(c["m"] != 1 for c in downs), "one air exactly, and more"
    assert {c["ozone"] for c in stored["sky"]["sun"]} == {True, False}, "the sky with its ozone and without"
    pairs = stored["slits"]
    assert len({f["stripes"] for c in pairs for f in c["figures"]}) >= 3, "middle bands of several widths"
    cages = stored["cage"]["cages"]
    assert {c["figures"]["spacing_m"] is None for c in cages} == {True, False}, "cages of bars and the closed shell"
    assert any(abs(x) + abs(y) < 0.05 for x, y in stored["cage"]["points"]), "a point inside the innermost row"
    jets = [x for c in stored["jet"] for x in c["beams"]]
    arrived = {b["beam"]["arrives"] for b in jets}
    assert 1.0 in arrived and 0.0 in arrived and any(0 < a < 1 for a in arrived), "all in, all out, some out"
    ends = {r["end"] for b in jets for r in b["beam"]["rays"]}
    assert {"basin", "faded"} <= ends, "rays to the basin and rays whose light all got out"
    assert any(b["figures"]["steepest_deg"] < 20 for b in jets), "a ray steeply into the edge"
    sheets = stored["polarizer"]
    assert {c["sheet"]["extinction"] == 0 for c in sheets} == {True, False}, "an ideal sheet and real ones"
    assert len({c["figures"]["best_between"] for c in sheets}) >= 2, "more is better, and a best count of filters"
    shares = {s for c in stored["contact"]["tables"] for b in c["blocks"] for s in b["melted_share"]}
    assert {0.0, 1.0} <= shares and any(0 < s < 1 for s in shares), "no ice melted, some, and the whole cube"
    mugs = stored["coffee"]
    assert {k["cups"]["milk"] for k in mugs} == {"fridge", "table", "room"}, "every place the milk waits"
    assert {k["figures"]["turning_half_s"] is None for k in mugs} == {True, False}, "a turn, and none"
    assert any(k["figures"]["warmer_k"] < 0 for k in mugs), "milk later warmer"
    layers = stored["convection"]["layers"]
    assert {k["figures"]["rise_s"] is None for k in layers} == {True, False}, "rolls that come, and a still layer"
    assert {k["layer"]["top"] for k in layers} == {"lid", "open"}, "the oil under a lid, and open"
    assert {k["layer"]["oil"] for k in layers} == {"thin", "medium", "thick"}, "every oil"
    drops = stored["leidenfrost"]
    assert {f for h in drops["hotplates"] for f in h["floats"]} == {True, False}, "a drop floating, and touching"
    assert {r["run"]["gone_s"] is None for r in drops["runs"]} == {True, False}, "a drop gone, and one outliving it"
    held = [e for r in stored["buckling"]["rulers"] for e in r["ends"]]
    assert {e["ends"] for e in held} == {"clamped_free", "pinned_pinned", "clamped_clamped"}, "every way of holding"
    bows = [p for e in held for p in e["postures"]]
    assert {p["posture"]["bowed"] for p in bows} == {True, False}, "a ruler straight, and bowed"
    assert {p["side"] for p in bows if p["posture"]["bowed"]} == {1, -1}, "bowed to either side"
    tuned = [r["figures"]["beat_s"] for f in stored["beats"]["forks"] for r in f["riders"]]
    assert None in tuned and any(b is not None for b in tuned), "a fork in tune, and beating ones"
    moires = [s["figures"] for s in stored["moire"]["sheets"]]
    assert {f["spacing_m"] is None for f in moires} == {True, False}, "sheets alike and parallel, and banded ones"
    assert {f["broad"] for f in moires if f["spacing_m"]} == {True, False}, "broad bands, and bands as fine as lines"
    passes = stored["doppler"]["passes"]
    counts = {len(bits) for k in passes for bits in k["heard"]}
    assert counts == {0, 1, 2}, "silence before a cone, one note, and two after it"
    assert any(bit["reversed"] for k in passes for bits in k["heard"] for bit in bits), "a note heard backwards"
    assert {k["figures"]["cone_deg"] is None for k in passes} == {True, False}, "below the speed of sound and above"
    wheels = [w["figures"] for w in stored["strobe"]["wheels"]]
    every = {"still", "forwards", "backwards", "undecided"}
    assert {w["motion"] for w in wheels} == every, "spokes standing, forwards, backwards, undecided"
    assert {w["mark_motion"] for w in wheels} == every, "the mark standing, forwards, backwards, undecided"
    assert {len(w["still_hz"]) for w in wheels} >= {0, 4}, "a wheel standing at no rate of the dial, and at four"
    pendulums = stored["pulfrich"]["pendulums"]
    assert {k["figures"]["sense"] for k in pendulums} == {"clockwise", "anticlockwise", "none"}, "either eye, none"
    depths = [d for k in pendulums for d in k["depth"]]
    assert min(depths) < 0 < max(depths) and 0.0 in depths, "seen in front, behind, and in the plane"
    crossed = [c["crossing"][1] - c["at"][2] for c in stored["pulfrich"]["crossings"]]
    assert min(crossed) < 0 < max(crossed), "pictures crossed and uncrossed"
    polygons = stored["wheels"]["wheels"]
    assert {p["cut"]["at_m"] is None for p in polygons} == {True, False}, "a triangle that cuts in, wheels that fit"
    cuts = [g for p in polygons for g in p["roads"]["catenary"]["cut"]["values"]]
    assert max(cuts) > 1e-3 and 0.0 in cuts, "a corner in a bump, and a wheel only touching"
    places = [x for p in polygons for road in p["roads"].values() for x in road["places"]]
    assert min(places) < 0 < max(places), "places behind the start and ahead of it"
    laid = stored["rollers"]["rollers"]
    assert {k["roller"]["shape"] for k in laid} == {"circle", "triangle", "pentagon", "oval"}, "every roller offered"
    assert {k["figures"]["constant"] for k in laid} == {True, False}, "rollers of constant width, and the oval"
    pushes = [x for k in laid for s in k["starts"] for x in s["pushes"]]
    assert min(pushes) < 0 < max(pushes), "the board pushed back and on"
    slotted = stored["slot"]["rods"]
    rooms = [k["figures"]["arc_room_m"] for k in slotted]
    assert min(rooms) < 0 < max(rooms), "a rod that would cut into the arc, and one the arc lets through"
    turned = [t for k in slotted for t in k["turns"]]
    assert {t["crossing"] is None for t in turned} == {True, False}, "the rod behind the axle, and through the pane"
    assert {t["in_pane"] for t in turned if t["crossing"]} == {True, False}, "through the pane, and past its edge"
    assert {p for k in slotted for p in k["about"]["on_pane"]} == {True, False}, "points on the pane, and off it"
    bounced = {(r < inner, r > outer) for r, inner, outer, _ in stored["unstir"]["reflects"]}
    assert {(True, False), (False, True), (False, False)} <= bounced, "kicked through either wall, and inside"
    moves = stored["unstir"]["moves"]
    assert {turn > 0 for turn, _ in moves} == {True, False} and any(dt == 0 for _, dt in moves), "both ways, timeless"
    assert {c["figures"]["reynolds"] > 1 for c in stored["unstir"]["couettes"]} == {True, False}, "slow and not"
    mirage_coins = [c for m in stored["mirage"]["mirages"] for c in m["coins"]]
    ends = {r["end"] for c in mirage_coins for r in c["fan"]}
    assert ends == {"hole", "side", "trapped"}, "out through the hole, out between the rims, trapped"
    above = [c["figures"]["above_hole_m"] for c in mirage_coins]
    assert None in above and any(a > 0 for a in above if a) and any(a < 0 for a in above if a), "none, up, down"
    assert any(c["figures"]["second_above_hole_m"] is not None for c in mirage_coins), "a second image"
    cups = stored["caustic"]["setups"]
    assert {(c["setup"]["light"], c["setup"]["reflections"]) for c in cups} == {
        ("sun", 1),
        ("sun", 2),
        ("lamp", 1),
        ("lamp", 2),
    }, "the sun and a lamp, once and twice reflected"
    assert {c["setup"]["distance"] for c in cups if c["setup"]["light"] == "lamp"} >= {1.0, 1000.0}, "rim and far"
    assert 0.0 in stored["caustic"]["incidences"], "the middle ray, along the line to the light"
    hinges = stored["kaleidoscope"]["hinges"]
    assert {h["figures"]["seen"] < h["figures"]["images"] for h in hinges} == {True, False}, "all seen, and not"
    assert any(len(i["ways_deg"]) == 2 for h in hinges for i in h["images"]), "an image seen through both mirrors"
    assert any(all(abs(x) < 1e-12 for x in s["xs_m"][1:-1]) for h in hinges for s in h["sights"]), "one in the seam"
    wholes = {"none" if a["whole"] is None else a["whole"] % 2 for a in stored["kaleidoscope"]["angles"]}
    assert wholes == {"none", 0, 1}, "even and odd whole parts of a turn, and an angle that goes into none"
    shots = stored["orbit"]["shots"]
    assert {s["run"]["outcome"] for s in shots} == {"landed", "flying", "away"}, "down, round and out of the picture"
    assert any(s["run"]["outcome"] == "landed" and s["run"]["ground_m"] == 0.0 for s in shots), "let fall at the foot"
    assert any(s["c"]["height_m"] == 0.0 and s["run"]["outcome"] == "flying" for s in shots), "skimming the ground"
    gone = [s["far_side_m"] for s in shots if s["run"]["outcome"] == "away"]
    assert None in gone and any(g is not None for g in gone), "out of the picture for good, and to come back"
    beakers = stored["reaction"]["builds"]
    assert {b["behaviour"] for b in beakers} == {"flashing", "resting", "starting", None}, "every verdict, one unrun"
    assert any(b["eigenvalues"][0][1] == 0 for b in beakers), "a node"
    assert any(b["eigenvalues"][0][1] > 0 for b in beakers), "a focus, turning"
    assert len({s["h"] for s in stored["reaction"]["steps"]}) == 3, "the page's step and one either side"
    engines = stored["stirling"]["engines"]
    works = [k["cycle"]["work_j"] for k in engines]
    assert any(w > 0 for w in works) and any(w < 0 for w in works), "a plate warmer than the room, and colder"
    assert any(k["figures"]["start_above_c"] is None for k in engines), "a loop too thin to start anywhere"
    ends = [r["run"]["speed_rad_s"]["values"][-1] for k in engines for r in k["runs"]]
    assert 0.0 in ends and any(v > 0 for v in ends) and any(v < 0 for v in ends), "held, forwards, backwards"
    turned = [k["runs"][1]["run"]["speed_rad_s"]["values"][-1] for k in engines if k["cycle"]["work_j"] < -1e-3]
    assert turned and all(v < 0 for v in turned), "pushed forwards on a cold plate, it turns round"
    droppers = stored["kelvin"]["droppers"]
    sparked = {len(s["sparks"]) for d in droppers for row in d["steps"] for s in row}
    assert {0, 1} <= sparked and max(sparked) > 3, "no spark in a step, one, and several"
    waits = [w for d in droppers for w in d["to_spark_s"]]
    assert None in waits and 0.0 in waits and any(w and w > 0 for w in waits), "even cans, a gap past, a wait"
    assert any(s["sparks"] and s["sparks"][0]["at_s"] == 0.0 for d in droppers for row in d["steps"] for s in row), (
        "a spark at once, the gap narrowed under the voltage"
    )
    rings = [k for b in stored["ring"]["builds"] for k in b["rings"]]
    assert any(k["figures"]["float_height_m"] is None and k["figures"]["lag_deg"] for k in rings), "too heavy to lift"
    assert any(k["figures"]["lag_deg"] is None and k["press"]["peak_m"] == 0.0 for k in rings), "a slit ring"
    assert any(k["press"]["energy"]["landed_j"] > 0 for k in rings), "a ring back down on the coil"
    assert any(k["press"]["energy"]["landed_j"] == 0 < k["press"]["peak_m"] for k in rings), "one still flying"
    assert all(k["press"]["energy"]["switched_j"] > 0 for k in rings), "every press let go at a zero"
    beams = stored["beam"]
    ends = {k["trace"]["end"] for k in beams["tubes"] + beams["magnets"]}
    assert ends == {"glass", "gun", "steps"}, "a beam to the glass, one into the gun, one caught by a magnet"
    assert {k["figures"]["closes"] for k in beams["tubes"]} == {True, False}, "a circle that closes, and not"
    assert any(k["figures"]["radius_m"] is None for k in beams["tubes"]), "the coils off"
    assert {k["magnet"]["north_in"] for k in beams["magnets"]} == {True, False}, "north and south to the glass"
    cranks = stored["inductor"]
    assert {r["backwards"] for r in cranks["runs"]} == {True, False}, "turned both ways"
    steps = [s for b in cranks["builds"] for s in b["steps"]]
    assert any(s["dt_s"] == 0.0 for s in steps), "a frame of no time"
    assert any(s["theta_from"] == s["theta_to"] and s["dt_s"] > 0 for s in steps), "the crank held still"
    assert any(s["theta_to"] < s["theta_from"] for s in steps), "the crank turned back"
    assert cranks["along_field"]["across_t"] < 1e-19, "the axle along the field cuts nothing"
    tones = [t for k in stored["rubens"]["tubes"] for t in k["tones"]]
    assert {t["figures"]["tall_at_nodes"] for t in tones} == {True, False, None}, "at the nodes, turned over, air"
    assert {t["figures"]["gulping"] for t in tones} == {True, False, None}, "gas drawn back in, and not"
    flows = stored["rubens"]["flows"]
    assert min(flows) < 1 < max(flows) and 1.0 in stored["rubens"]["ratios"], "a dip, a turn, the root's corner"
    organ = stored["rijke"]["tubes"]
    zones = [z for k in organ for z in k["zone_m"]]
    assert None in zones and any(z and z[0] == 0.0 for z in zones), "nowhere, and from the lower end"
    assert any(z and z[0] > 0 for z in zones), "a zone with a silent stretch below it"
    onsets = [a["onset_k"] for k in organ for a in k["at"]]
    assert None in onsets and 20.0 in onsets and any(o and o > 20 for o in onsets), "never, at once, warmed"
    grown = [s["swell"] for s in stored["rijke"]["swells"]]
    assert 1.0 in grown and 0.001 in grown, "held full, and died to the hush"
    scale = stored["shepard"]
    heard = {d for row in scale["directions"] for d in row}
    assert heard == {"up", "down", "same", "either"}, "up, down, the same key, half a round"
    bars = [p["weight"] for e in scale["envelopes"] for tone in e["partials"] for p in tone]
    assert 0.0 in bars and max(bars) == pytest.approx(1.0), "a partial on the envelope's edge, one on its peak"
    read = [w for e in scale["envelopes"] for w in e["weights"]]
    assert 0.0 in read and any(0 < w < 1 for w in read), "the envelope read outside it and inside"
    dishes = stored["whisper"]["builds"]
    voices = [f for b in dishes for m in b["mouths"] for f in m["figures"].values()]
    assert {f["capped"] for f in voices} == {True, False}, "a beam the cap holds, and one Friis's formula sets"
    assert {f["real_capped"] for f in voices} == {True, False}, "the realistic estimate capped, and not"
    assert any(f["real_lift_db"] == 0.0 < f["lift_db"] for f in voices), "realistically nothing, ideally a little"
    whispered = [r["end"] for b in dishes for m in b["mouths"] for r in m["fan"]] + [
        r["end"] for b in dishes for r in b["traced"]
    ]
    assert set(whispered) == {"ear", "past"}, "rays the far dish gathers, and rays past it"
    assert {m["image"] is None for b in dishes for m in b["mouths"]} == {True, False}, "an image, and too few rays"
    assert any(h["gain"] < 1 for b in dishes for h in b["by_hz"]), "a dish that does nothing"
    weak = [a * h["gain"] for b in dishes for m in b["mouths"] for a, h in zip(m["aims"], b["by_hz"], strict=True)]
    strong = [h["gain"] for b in dishes for m in b["mouths"] for h in b["by_hz"]]
    assert any(w < 1 < g for w, g in zip(weak, strong, strict=True)), (
        "a mouth so far off that the near dish does nothing, the far one still gathering"
    )
    sirens = stored["siren"]["discs"]
    widths = {(k["disc"]["hole"] > k["disc"]["nozzle"], k["disc"]["nozzle"] == 0) for k in sirens}
    assert widths >= {(True, True), (True, False), (False, False)}, "rectangles, trapezoids, the nozzle wider"
    assert any(k["disc"]["hole"] == k["disc"]["nozzle"] for k in sirens), "triangles"
    shifted = [r for k in sirens for r in k["rings"] if r["figures"][0]["lower_share"] is not None]
    assert shifted and any(r["figures"][0]["lower_share"] is None for k in sirens for r in k["rings"]), "both rings"
    assert any(line["amplitude"] < 1e-12 for k in sirens for r in k["rings"] for line in r["lines"]), "a missing line"
    opens = [s for k in sirens for r in k["rings"] for s in r["open"]]
    assert 0.0 in opens and 1.0 in opens and any(0 < s < 1 for s in opens), "shut, open, and between"
    blown = [f for k in stored["pipes"]["pipes"] for f in k["figures"]]
    assert {k["pipe"]["stopped"] for k in stored["pipes"]["pipes"]} == {True, False}, "open and capped pipes"
    assert any(f["mode"] is None and f["too_little"] for f in blown), "too little wind"
    assert any(f["mode"] is None and not f["too_little"] for f in blown), "too much wind for every resonance"
    assert {f["mode"] for f in blown} >= {1, 2, 3}, "the lowest tone and two jumps"
    assert {f["partial"] for f in blown} >= {1, 2, 3, 5}, "the octave and the twelfth"
    bells = [c["sheet"] for c in stored["bell"]["bells"]]
    assert {s["ends"] for s in bells} == {"closed", "above", "basin", "rim", "none"}, "every end a sheet takes"
    assert any(s["ends"] == "above" and s["end_r_m"] > 0 for s in bells), "a sheet back onto the disc's top"
    assert any(s["ends"] == "closed" and s["top_m"] > 0 for s in bells), "over its top and down past the disc"
    oloids = stored["oloid"]
    assert {k["body"]["shape"] for k in oloids["bodies"]} == {"oloid", "two_circle"}, "both bodies the page offers"
    quarters = {int(s // oloids["constants"]["QUARTER"]) for s in oloids["progress"]}
    assert quarters == {0, 1, 2, 3, 4}, "the body set down in every quarter, and at the round's end"
    halves = {round(s / (oloids["constants"]["QUARTER"] / 2), 9) % 2 for s in oloids["progress"]}
    assert halves >= {0.0, 1.0}, "at quarters' ends and at their middles, where the leading contact changes"
    pools = stored["window"]["pools"]
    sights = {s["kind"] for k in pools for s in k["looking"]}
    assert sights == {"sky", "mirror"}, "the window and the mirror round it"
    between = [k["through"] for k in pools if k["pool"]["dispersion_nm2"] > 0]
    assert any(t[1][5] == 0 and t[3][5] > 0 for t in between), "between the rims, blue mirrored and red let in"
    assert 0.0 in stored["window"]["elevations"], "the horizon, where no light gets in"
    spun = [s for k in stored["disk"]["discs"] for s in k["states"]]
    assert {s["still"] for s in spun} == {True, False}, "a disc rolling, and one lying flat past its lift-off"
    assert any(0 in k["tilts"] for k in stored["disk"]["discs"]), "the model's tilt at t₀ itself, where it is naught"
    dances = stored["dance"]["boxes"]
    assert {k["box"]["held"] for k in dances} == {True, False} and {k["box"]["air"] for k in dances} == {True, False}
    assert any(k["last"]["plate_c"] < k["box"]["plate_charge_c"] and all(k["last"]["resting"]) for k in dances), (
        "a rubbed plate whose dance has stopped"
    )
    assert any(k["run"]["dancing"]["values"][-1] == k["box"]["beads"] for k in dances if k["box"]["held"]), (
        "held, all hopping"
    )
    assert any(k["figures"]["across_s"] is None for k in dances), "a plate too weak to lift the middle bead"
    assert any(k["last"]["hops"] == 0 for k in dances), "a bead that never leaves the copper"
    rounds = [s for k in dances for s in k["steady"]]
    assert None in rounds and any(s is not None for s in rounds), "a bead that stops hopping, and one that goes on"
    assert any(k["box"]["restitution"] == 0.0 for k in dances), "beads that keep none of their speed"
    chairs = stored["swivel"]["builds"]
    backs = [k["figures"]["back_turns_per_s"] for k in chairs]
    assert any(b < 0 for b in backs) and 0.0 in backs, "a chair the bearing turns back, and one that stops exactly"
    assert any(k["figures"]["stops_after_s"] is None for k in chairs), "a bearing without friction, or a wheel at rest"
    assert any(f[0] == 1.0 for f in stored["swivel"]["frames"]), "a frame as long as the engine allows"
    fork_builds = stored["forks"]["builds"]
    balances = [k["figures"] for k in fork_builds]
    assert {f["hangs"] for f in balances} == {True, False}, "forks that hang from the rim, and forks that cannot"
    assert {k["build"]["burnt"] for k in fork_builds} == {True, False}, "a toothpick whole, and burnt to the rim"
    assert {f["tilt_deg"] > 0 for f in balances if f["hangs"]} == {True, False}, "outer end down, and up"
    assert any(f["inside_m"] == 0.0 and not k["build"]["burnt"] for f, k in zip(balances, fork_builds, strict=True))
    assert any(f["friction"] is not None and f["friction"] > 1 for f in balances), "a rest steeper than 45°"
    assert any(f["centre_z_m"] == 0.0 for f in balances), "the centre on the toothpick's line, where it cannot hang"
    mills = stored["mill"]["builds"]
    assert {k["mill"]["shape"] for k in mills} == {"disc", "ring"}, "a disc and a ring"
    assert {k["mill"]["rpm"] > 0 for k in mills if k["mill"]["rpm"] != 0} == {True, False}, "both ways round"
    assert any(k["figures"]["extra_n"] == 0.0 for k in mills), "a mill at rest, its weight alone"
    assert any(k["figures"]["press_ratio"] > 2 for k in mills), "a wheel pressing more than twice its weight"
    bridges = stored["leonardo"]["bridges"]
    assert {k["bridge"]["crossbars"] % 2 for k in bridges} == {0, 1}, "odd and even crossbars"
    assert {"smooth", "rough", "slips"} <= {k["forces"]["verdict"] for k in bridges}, "every grip wood can give"
    assert any(k["forces"]["needed_grip"] == 0 for k in bridges), "a bridge carrying nothing"
    assert {k["bridge"]["walker_at"] for k in bridges} >= {-1.0, 0.0, 1.0}, "the walker on both banks and between"
    plucks = stored["pluck"]["shapes"]
    assert {len(k["missing"]) > 0 for k in plucks} == {True, False}, "harmonics missing, and none"
    assert {k["pluck"]["height_m"] > 0 for k in plucks} == {True, False}, "pulled up and pulled down"
    kinks = {len(c) - 2 for k in plucks for c in k["corners"]}
    assert {1, 2} <= kinks, "the kinks together at the pluck point, and run apart"
    assert {0.0, 1.0} <= set(stored["pluck"]["xi"]), "the held ends, read where the waves cancel"
    windows = [k["figures"] for k in stored["trapezoid"]["windows"]]
    assert {f["swings"] for f in windows} == {True, False}, "windows seen swinging, and seen turning"
    assert any(f["turning_distance_m"] is None for f in windows), "a rectangle, seen as it turns"
    assert min(t for t in stored["trapezoid"]["turns_deg"]) < 0 < 360 < max(stored["trapezoid"]["turns_deg"])
    rooms = stored["room"]["rooms"]
    assert {k["room"]["ratio"] == 1.0 for k in rooms} == {True, False}, "a rectangular room, and distorted ones"
    assert any(k["room"]["ratio"] == 4.0 for k in rooms), "the engine's steepest room"
    assert any(p["picture"] is None for k in rooms for p in k["points"]), "the front wall's points, beside the eye"
    assert {0.0, 1.0} <= set(stored["room"]["across"]), "people in both corners"
    tight = min(s["headroom_m"] for k in rooms for row in k["people"] for s in row)
    assert 0 <= tight < 0.1, "a person all but touching the ceiling"
    walkers = stored["moon"]["walkers"]
    assert {k["figures"]["gait"] for k in walkers} == {"walk", "run", "beyond"}, "walking, running, past the limit"
    assert {k["stride"]["gait"] for k in walkers} == {"walk", "run"}, "both strides the page draws"
    assert any(k["figures"]["change_froude"] == 1.0 for k in walkers), "the fit capped at the limit"
    assert {a["push"] < 0 for k in walkers for a in k["arc"]} == {True, False}, "a leg that pushes, one that would pull"
    assert {row[0][0] == 1.0 for row in stored["moon"]["change"]} == {True, False}, "gravities either side of the cap"
    heat = stored["thermal"]
    assert {k["scene"]["band"]["high_m"] for k in heat["scenes"]} >= {5e-6, 14e-6, 30e-6}, "mid-, long-wave, widest"
    assert {k["scene"]["water_c"] > k["scene"]["room_c"] for k in heat["scenes"]} == {True, False}, "hot, cold water"
    assert {None, 0.0} & {v for row in heat["below"] for v in row} == {None}, "past the series' reach, and short of it"
    assert {0.0, 1.0} <= set(heat["emissivities"]), "a perfect mirror and a black body"
    ends = (heat["apparent_k"][0], heat["apparent_k"][-1])
    assert abs(ends[0] - 100.0) < 1e-9 and abs(ends[1] - 1000.0) < 1e-9, "the bracket's both ends"
    hands = stored["theremin"]
    reach = [g for k in hands["instruments"] for g in k["gap_for_tone"]]
    assert None in reach and any(g is not None for g in reach), "tones out of the hand's reach, and within"
    assert {hands["constants"]["NEAREST_GAP_M"], hands["constants"]["FARTHEST_GAP_M"]} <= set(hands["gaps_m"]), "ends"
    assert 0.0 in hands["added_f"], "no hand at all, no tone"
    tracks = stored["ramp"]["tracks"]
    assert {k["ramp"]["groove_m"] > 0 for k in tracks} == {True, False}, "a flat track, and grooves"
    assert {s < 0 for k in tracks for s in k["speeds"][1]} == {True, False}, "pushed, up the track and down"
    assert any(row[-1] == 0.0 for k in tracks for row in k["speeds"]), "the ball at rest at the foot"
    beats = {b["figures"]["unevenness"] < 1e-9 for k in tracks for b in k["bells"]}
    assert beats == {True, False}, "bells ringing an even beat, and not"
    eggs = stored["egg"]
    assert {0.0, 1e-6} <= set(eggs["fouriers"]), "the series at naught and at its floor"
    assert {0.0, 1.0} <= set(eggs["shares"]), "the centre and the shell"
    assert {k["egg"]["altitude_m"] for k in eggs["eggs"]} >= {0.0, 5000.0}, "sea level and the slider's top"
    assert {k["egg"]["mass_g"] for k in eggs["eggs"]} >= {30.0, 100.0}, "the lightest and the heaviest egg"
    fronts = stored["front"]["fronts"]
    assert {k["figures"]["clouds"] for k in fronts} == {True, False}, "a cloud, and none"
    assert any(k["front_m"][-1] == k["figures"]["half_length_m"] for k in fronts), "fronts stopped at the wall"
    assert {k["front"]["depth_m"] for k in fronts} >= {0.1, 5000.0}, "the shallowest and the deepest channel"
    assert 0.0 in stored["front"]["cloud_base_m"], "air saturated at the ground"
    deals = stored["doors"]["games"]
    assert {g["game"]["void"] for g in deals} == {True, False}, "a host who shows the car, and goats"
    assert {g["pick"] for g in deals} >= {None, 0, 9} and {g["index"] for g in deals} >= {0, 9999}, "picks, ends"
    assert any(len(g["game"]["closed"]) > 1 for g in deals), "a switch with closed doors to choose among"
    assert {r["games"] for r in stored["doors"]["runs"]} >= {1, 10_000}, "one game, and the most"
    books = stored["album"]
    most = books["constants"]["MOST_COLLECTORS"]
    fills = [k["collection"]["full"] for k in books["collections"]]
    assert None in fills and any(f is not None for f in fills), "collections full, and one stopped short"
    assert {k["collectors"] for k in books["collections"]} >= {1, most}, "alone, and the largest group"
    assert {t["beyond"] == 1.0 for t in books["tails"]} == {True, False}, "before any packet, and after"
    assert any(s["start"] > 0 for s in books["spreads"]) and any(s["target"] for s in books["spreads"]), "cut"
    last = books["constants"]["MOST_ROUNDS"] * most - 1
    assert {p["index"] for p in books["packets"]} >= {0, last}, "the first packet, and the last"
    bikes = stored["bicycle"]
    verdicts = {f["verdict"] for k in bikes["bicycles"] for f in k["figures"]}
    assert verdicts == {"falls", "steers", "topples"}, "a bicycle that falls, one that steers itself, one that topples"
    assert {len(k["band"]) for k in bikes["bicycles"]} == {0, 1}, "bicycles with a band, and without"
    assert any(b[1] == bikes["constants"]["SPEED_MAX_M_S"] for k in bikes["bicycles"] for b in k["band"]), "open"
    weaves = [m for k in bikes["bicycles"] for m in k["modes"]]
    assert {m["weave_im"] == 0 for m in weaves} == {True, False}, "four real roots, and a weave that oscillates"
    assert {r["run"]["fallen_s"] is None for r in bikes["runs"]} == {True, False}, "runs that fall, and that do not"
    assert {r["push_rad_s"] > 0 for r in bikes["runs"]} == {True, False}, "pushes both ways"
    woods = stored["forest"]
    assert {f["fire"]["crossed"] for f in woods["fires"]} == {True, False}, "fires that cross, and that die"
    assert {f["fire"]["trees"] == 0 for f in woods["fires"]} == {True, False}, "a bare forest, and planted ones"
    assert {f["lattice"] for f in woods["fires"]} == {"square", "triangular"}, "both grids"
    assert max(f["size"] for f in woods["fires"]) == woods["constants"]["MOST_SIZE"], "the largest forest"
    assert any(r["seed"] + r["forests"] > 2**32 for r in woods["runs"]), "a run past 2³² − 1"
    assert {e["size"] for e in woods["exact"]} == set(range(1, woods["constants"]["MOST_EXACT"] + 1)), "every count"
    walks = stored["wander"]
    assert {w["walk"]["first_return"] < 0 for w in walks["walks"]} == {True, False}, "walkers home again, and not"
    assert {w["dimension"] for w in walks["walks"]} == {1, 2, 3}, "the street, the town and space"
    assert max(w["steps"] for w in walks["walks"]) == walks["constants"]["MOST_STEPS"], "the longest walk"
    assert any(k["seed"] + k["walkers"] > 2**32 for k in walks["crowds"]), "a crowd past 2³² − 1"
    sinks = stored["sinking"]["platforms"]
    assert {k["figures"]["noticed"] for k in sinks} == {True, False}, "a start felt, and one under the threshold"
    assert any(k["phases"][1]["duration_s"] < 1e-9 for k in sinks), "a drop too short for its top speed"
    assert {d for k in sinks for d in k["felt"]} == {"down", "still", "up"}, "felt sinking, nothing, and rising"
    assert {k["platform"]["eyes_open"] for k in sinks} == {True, False}, "eyes closed, and open"
    inks = stored["ink"]
    assert {r["sticking"] == 1 for r in inks["runs"]} == {True, False}, "sticking at once, and after tries"
    assert min(r["sticking"] for r in inks["runs"]) == inks["constants"]["LEAST_STICKING"], "the least sticking"
    assert {r["dimension"] is None for r in inks["runs"]} == {True, False}, "runs too small to fit, and fitted"
    assert any(r["counts"]["walkers"] == 0 for r in inks["runs"]), "a lone seed"
    assert all(r["counts"]["killed"] > 0 for r in inks["runs"] if r["particles"] > 1), "walkers removed far away"
    depth = stored["depth"]
    things = [t for k in depth["devices"] for f in (k["figures"], k["edges"]) for t in f["things"]]
    flags = {(t["stands_out"], t["eyes_stand_out"]) for t in things}
    assert flags >= {(True, True), (True, False), (False, False)}, "deep through the mirrors only, both, neither"
    assert {k["device"]["base_m"] for k in depth["devices"]} >= {0.065, 3.0}, "the eyes alone, and the widest mirrors"
    spots = stored["blindspot"]["cards"]
    assert {v for k in spots for v in k["covered"]} == {"gone", "partly", "seen"}, "a dot gone, cut, and seen"
    assert {k["range_mm"] is None for k in spots} == {True, False}, "dots that fit the spot, and too wide"
    assert {k["side"] for k in spots} == {1, -1}, "the right eye open, and the left"
    crowds = stored["guess"]
    assert {r["n"] for r in crowds["runs"]} >= {1, crowds["constants"]["MOST_GUESSES"]}, "one person, and the most"
    assert {r["seed"] for r in crowds["runs"]} >= {0, 2**32 - 1}, "seeds at both ends of the 32 bits"
    assert {p["phi"] for p in crowds["phi"]} >= {0.0, 1.0}, "Φ beyond its reach on both sides"
    assert any(0 < w < 1e-6 for j in crowds["jars"] for row in j["within"] for w in row), "a median that rarely lands"
    lakes = stored["ice"]
    assert {k["lake"]["snow_m"] for k in lakes["lakes"]} >= {0.0, 0.05, 0.2}, "bare ice, the page's snow, the most"
    assert {k["lake"]["wind_w_m2_k"] for k in lakes["lakes"]} >= {10.0, 25.0}, "still air, and a strong wind"
    assert {k["lake"]["air_c"] for k in lakes["lakes"]} >= {-1.0, -30.0}, "the mildest frost and the coldest"
    assert {0.0, 60.0} <= set(lakes["times_d"]) and 0.0 in lakes["thicknesses_m"], "naught, and the longest frost"
    assert lakes["stefans"][-1] > lakes["series"][lakes["lambdas"].index(1.0)], "λ's bracket doubled past 1"
    hoses = stored["hose"]
    verdicts = {f["verdict"] for k in hoses["hoses"] for f in k["figures"]} | {
        f["verdict"] for f in hoses["page_figures"]
    }
    assert verdicts == {"sways", "settles", "whips"}, "without water, calmed, and whipping"
    assert any(k["hose"]["gravity_m_s2"] == 0 for k in hoses["hoses"]), "a hose without gravity"
    assert {k["numbers"][0] for k in hoses["eigenvalues"]} >= {0.0}, "Beck's column, β = 0"
    assert any(max(r[0] for r in row) > 0 for row in hoses["loci"]), "the page's hose followed past its crossing"
    slopes = [r["run"]["slope_rms"] for r in hoses["runs"]]
    caps = [max(s["values"] if isinstance(s, dict) else s) for s in slopes]
    assert max(caps) == hoses["constants"]["CAP_SLOPE"] > min(caps), "a run held at the cap, and one below it"
    assert hoses["stretch"]["side"] == -1.0, "a nudge to the other side"
    spikes = stored["ferrofluid"]
    fields = [f for k in spikes["fluids"] for f in k["fields"]]
    assert {f["band"] is None for f in fields} == {True, False}, "flat fields, and fields that spike"
    for k in spikes["fluids"]:
        below = [f["field_mt"] for f in k["fields"] if f["band"] is None]
        above = [f["field_mt"] for f in k["fields"] if f["band"] is not None]
        assert max(below) < 1000 * k["onset"][0] < min(above), "every fluid both sides of its onset"
    assert {0.0, 40.0} <= {f["field_mt"] for f in fields}, "no field, and the page's most"
    edge = spikes["xs"]
    assert any(x < 0.1 for x in edge) and any(x >= 0.1 for x in edge), "the Langevin series, and the closed form"
    rates = [r for f in fields for r in f["viscous"]]
    assert 0.0 in rates and any(r > 0 for r in rates), "wavelengths outside the band, and in it"
    nexts = [r["next"] for r in spikes["rises"]]
    assert spikes["constants"]["SEED"] in nexts and 1.0 in nexts, "sunk to the seed, and saturated"
    masks = stored["mask"]
    assert {k["mask"]["hollow"] for k in masks["masks"]} == {True, False}, "the hollow mask, and a raised face"
    assert {k["mask"]["light"] for k in masks["masks"]} == {"above", "below"}, "a lamp above, and one below"
    ends = {masks["constants"]["DISTANCE_MIN_M"], masks["constants"]["DISTANCE_MAX_M"]}
    assert ends <= {k["mask"]["distance_m"] for k in masks["masks"]}, "the nearest eye and the farthest"
    arc = masks["constants"]["ARC_DEG"]
    assert {-arc, arc} <= set(masks["views_deg"]), "the arc's both ends"
    assert any(abs(v) < 1 for v in masks["views_deg"]), "all but straight on"
    lit = [b for k in masks["masks"] for v in k["views"] for b in v["brightness"]]
    assert 0.0 in lit and max(lit) > 0.9, "cells turned away from the lamp, and cells facing it"
    shots = stored["billiards"]["shots"]
    assert any(k["figures"]["stopped"] for k in shots), "a full stun hit: the cue ball lies still, no slip"
    assert any(k["figures"]["cue_deg"] > 90 for k in shots), "a drawn cue ball coming back"
    assert any(k["figures"]["bend_deg"] == 0 and not k["figures"]["stopped"] for k in shots), "a full hit followed"
    assert any(k["shot"]["tip"] == 0 and k["shot"]["cut_deg"] > 0 for k in shots), "a stun cut along the tangent"
    assert {k["shot"]["cut_deg"] for k in shots} >= {0.0, stored["billiards"]["constants"]["CUT_MAX_DEG"]}
    throws = stored["launcher"]["throws"]
    assert {k["launcher"]["layout"] for k in throws} == {"side", "stacked"}, "side by side, and one above the other"
    assert {k["figures"]["bend_m"] is None for k in throws} == {True, False}, "bends read, and throws landing first"
    spins = {k["figures"]["spin_factor"] for k in throws}
    assert {0.0, 1.0} <= spins and any(0 < s < 0.1 for s in spins), "no spin, one wheel standing, below the knee"
    assert {k["figures"]["bend_m"] < 0 for k in throws if k["figures"]["bend_m"]} == {True, False}, "both ways"
    assert {k["launcher"]["air_kg_m3"] == 0 for k in throws} == {True, False}, "without air, and with"
    assert all(k["spun"]["landed"] and k["plain"]["landed"] for k in throws), "every throw down on the ground"
    walls = stored["tiles"]["walls"]
    greys = {k["wall"]["grey"] for k in walls}
    assert {0.0, 1.0} <= greys and any(0 < g < 1 for g in greys), "black and white mortar, and grey"
    assert {k["figures"]["tilt_deg"] > 0 for k in walls} == {True, False}, "lines rising, and lines falling"
    mortars = {k["wall"]["mortar"] for k in walls}
    assert {stored["tiles"]["constants"]["MORTAR_MIN"], stored["tiles"]["constants"]["MORTAR_MAX"]} <= mortars
    assert any(k["wall"]["offset"] > 1 for k in walls), "a lower row pushed past a whole tile"
    offsets = stored["tiles"]["offsets"]["tilts"]["values"]
    assert abs(offsets[0]) < 1e-12 and abs(offsets[-1]) < 1e-12 < max(offsets), "stripes and chessboard, between"
    erfs = [x for x, _ in stored["tiles"]["erf"]]
    reach = stored["tiles"]["constants"]["REACH"]
    assert {reach, -reach} <= set(erfs) and any(abs(x) < reach for x in erfs), "the series, and past its reach"
    needles = stored["compass"]
    runs = needles["runs"]
    assert {r["lattice"] for r in runs} == {"square", "triangular"}, "both lattices stirred"
    assert {r["hand"] is None for r in runs} == {True, False}, "the magnet held, and nobody's hand"
    assert any(r["hand"] and r["hand"][2] < r["duration_s"] for r in runs), "a magnet lifted off within the run"
    ends = {needles["constants"]["MIN_SPACING_M"], needles["constants"]["MAX_SPACING_M"]}
    assert {r["spacing_m"] for r in runs} >= ends, "the closest needles and the farthest apart"
    assert {f["dt_s"] for f in needles["frames"]} >= {0.0}, "a frame of no time"
    assert needles["takeovers"]["triangular"]["rows"] is None, "an order the north always beats"
    assert {str(s) for s in (0, 2**32 - 1)} <= set(needles["stir"]), "seeds at both ends of the 32 bits"
    chills = stored["chill"]
    assert set(chills["risks"]) == {"none", "low", "moderate", "high", "very_high", "severe", "extreme"}, "every band"
    assert {f is None for f in chills["freeze"]} == {True, False}, "bands with minutes to freezing, and without"
    assert {e[2] for e in chills["edges"]} == {True, False}, "inside the index's range, and outside it"
    assert 0.0 in chills["face_winds"] and {0, 12} <= set(chills["beaufort"]), "no wind at all, and a hurricane"
    assert {re > 282_000 for re in chills["res"]} == {True, False}, "Reynolds numbers either side of the knee"
    lit = stored["shadows"]
    shares = [b for k in lit["scenes"] for row in k["blocked"] for b in row]
    assert {0.0, 1.0} <= set(shares) and any(0 < b < 1 for b in shares), "lit, in full shadow, in the half-shadow"
    assert {k["scene"]["shape"] for k in lit["scenes"]} == {"hand", "rod"}, "both objects"
    assert {k["scene"]["lamp_m"] for k in lit["scenes"]} >= {0.0, 0.2}, "point lamps, and the largest"
    assert lit["discs"][-2]["area"] > 0 and lit["discs"][1]["area"] == 0.0, "a disc on a corner, and one outside"
    assert None in lit["chromaticities"] and lit["encoded"][2] == 0.0031308 * 12.92, "black, and the curve's knee"
    drum = stored["drum"]
    looks = [k["figures"] for mb in drum["membranes"] for k in mb["looks"]]
    assert {f["still"] for f in looks} == {True, False}, "a mode frozen by the lamp, and modes moving"
    assert {s["rho0"] for s in drum["strikes"]} >= {0.0, drum["constants"]["STRIKE_MOST"]}, "the middle, the farthest"
    assert any(0.0 in s["shares"] for s in drum["strikes"]), "a strike that leaves a mode out"
    assert {0.0, drum["constants"]["MOST_X"]} <= set(drum["xs"]), "the series from naught to its end"
    tea = stored["teacup"]
    inflows = {f["inflow_m_s"] > 0 for k in tea["cups"] for s in k["spins"] for f in s["figures"] if f["inflow_m_s"]}
    assert inflows == {True, False}, "the floor's water flowing in, and out"
    assert any(f["layer_m"] == 0.0 for k in tea["cups"] for s in k["spins"] for f in s["figures"]), "nothing turning"
    wall = tea["constants"]["CUP_RADIUS_M"] - tea["constants"]["FLAKE_HALF_M"]
    kept = [step["tea"]["r_m"] for run in tea["runs"] for step in run["kept"]]
    assert any(wall in r for r in kept) and any(max(r) < 0.01 for r in kept), "flakes at the wall, and gathered"
    assert [0.0, 0.0] in tea["flakes"], "a flake the water is too slow to move"
    stones = stored["rattleback"]
    backs = [r["run"]["last"]["back_s"] for r in stones["runs"]]
    assert {b is None for b in backs} == {True, False}, "spins that turn back, and taps that never do"
    assert any(k["gh"][0]["reversal_s"] is None for k in stones["stones"]), "a stone without skew"
    assert {s["push"] for k in stones["stones"] for s in k["starts"]} == {-1.0, 0.0, 1.0}, "spun both ways, tapped"
    assert 0.0 in stones["frames"]["frames"], "a frame of no time"
    born = stored["birthday"]
    found = [m["match"] for k in born["kinds"] for m in k["matches"]]
    assert None in found and len({f["people"] for f in found if f}) > 10, "nobody of the most sharing yours, matches"
    assert {k["even_odds"] for k in born["kinds"]} == {23, 87, 88, 253}, "even odds for two, three and yours"
    assert [59, 2, 29] in born["dates"] and born["at"][-1] == born["constants"]["MOST_PEOPLE"], "the leap day, the most"
    shifted = stored["caesar"]
    cracked = [k for lang in shifted["cracks"].values() for k in lang]
    assert {k["crack"]["shift"] == k["shift"] for k in cracked} == {True, False}, "texts cracked, and too short"
    assert any(len(k["commonest"]) > 1 for k in cracked), "two letters the commonest"
    assert [len(t["tied"]) for t in shifted["ties"]] == [26, 2], "every shift tied, and two"
    assert {f[2] is None for f in shifted["fewest"]} == {True, False}, "a curve that gets there, and one that does not"
    assert any(r["seed"] + r["texts"] > 2**32 for r in shifted["runs"]), "seeds wrapping round"
    tubes = stored["vowels"]
    shown = [f for k in tubes["presets"] + tubes["own"] for f in k["figures"]]
    assert {k["kind"] for k in tubes["presets"]} == {"straight", "plates", "mri"}, "every kind of tube"
    assert {f["end_m"] == 0.0 for f in shown} == {True, False}, "the open end ideal, and corrected"
    assert len({len(f["formants_hz"]) for f in shown}) > 2, "tubes with few formants below the top, and many"
    assert all(row[0] == 1.0 for k in tubes["presets"] + tubes["own"] for row in k["d"]), "D(0) = 1"
    assert [] in [k["formants"] for k in tubes["levels"]], "the reed alone, no tube"
    assert {sum(a == 0.3 for a in t["areas_cm2"]) for t in tubes["narrowed"]} == {5, 6}, "a narrowing on a joint, off"
    tiling = stored["penrose"]["patches"]
    ratios = [k["figures"]["kites_per_dart"] for k in tiling]
    assert None in ratios and 0.0 in ratios, "a sun without darts, a star without kites"
    assert {k["tally"]["rim_darts"] > 0 for k in tiling} == {True, False}, "halves at the rim, and none"
    assert {k["every"] == 1 for k in tiling} == {True, False}, "patches whole, and thinned"
    assert {v["figure"] for k in tiling for v in k["vertices"]} == set(stored["penrose"]["constants"]["FIGURES"])
    forks = stored["tuningfork"]
    heard = [f for k in forks["forks"] for row in k["figures"] for f in row]
    assert {f["pure_s"] == 0.0 for f in heard} == {True, False}, "a tone pure at once, and one that rings down"
    assert any(forks["constants"]["FLOOR_DB"] in f["levels_db"] for f in heard), "a mode the blow leaves out"
    assert {2 * f * t for f, t, _ in forks["pulses"]} >= {0.0, 1.0, 3.0}, "the half sine at naught, its hole, a naught"
    assert {q < 60 for q in forks["quietest"]} == {True, False}, "quiet near 54.7° close by, near 90° far off"
    assert min(forks["turns"]) < 0 < 360 < max(forks["turns"]), "turned back, and past a whole turn"
    bars = stored["xylophone"]
    assert {k["depth"] == 0 for k in bars["cuts"]} == {True, False}, "a bar not cut, and cut"
    assert {k["width"] for k in bars["cuts"]} >= {0.1, 1.0}, "the narrowest cut and the widest"
    assert {k["depth"] for k in bars["cuts"]} >= {0.0, 0.9}, "no cut, and the deepest"
    evens = [s for k in bars["cuts"] for row in k["shapes"][1::2] for s in row]
    assert 0.0 in evens, "an even mode naught in the middle"
    struck = [f["shares"][1] == 0.0 for b in bars["bars"] for f in b["figures"]]
    assert set(struck) == {True, False}, "struck in the middle, and at the end"
    assert set(bars["tuned"]) == {"xylophone", "marimba"}, "both tunings"
    assert {r["run"]["angle_deg"] for r in bars["runs"]} >= {1.0, 30.0}, "the gentlest slope and the steepest"
    cubes = stored["graphite"]["levitators"]
    rested = [r for k in cubes for r in k["rings"]]
    assert {r["figures"]["state"] for r in rested} == {"lies", "floats", "sticks"}, "lying, floating, stuck"
    assert ("floats", "sticks") in {(r["figures"]["state"], r["stuck"]["state"]) for r in rested}, "held up there"
    assert {r["hump_m"] is None for r in rested} == {True, False}, "a hump in the box, and none"
    assert {r["turning_m"] is None for r in rested} == {True, False}, "the net force turning, and not"
    assert {k["window"]["width_m"] == 0 for k in cubes} == {True, False}, "a window, and Earnshaw's none"
    assert None in [b[2] for b in stored["graphite"]["below"]], "a pull the ring cannot give"
    gap = stored["couette"]
    looks = [k["figures"] for c in gap["cylinders"] for k in c["looks"]]
    assert {f["rings"] for f in looks} == {True, False}, "rings, and none"
    assert {f["rayleigh_stable"] for f in looks} == {True, False}, "Rayleigh's verdict both ways"
    assert None in [f["speed_ratio"] for f in looks], "the inner cylinder still"
    assert any(f["rings"] and f["re_inner"] < f["onset_re"] for f in looks), "at the onset, a rounding short"
    assert {n is None for c in gap["cylinders"] for n in c["flow"]["nodal"]} == {True, False}, "against, and not"
    assert {o["re_outer"] > 0 for o in gap["onsets"]} == {True, False}, "turned along, and not"
    assert {k[3] is None for k in gap["neutral"]} == {True, False}, "a scan from the bound, and from a hint"
    wake = stored["vortex"]
    assert {r[1] for r in wake["res"]} == {"attached", "eddies", "stable", "transition", "irregular"}, "every regime"
    assert any(r[2] and r[0] < 47 for r in wake["res"]), "at the onset, a rounding short"
    assert {r[4] == 0 for r in wake["res"] if r[4] is not None} == {True, False}, "eddies, and the stream closed"
    assert {r[5] is None for r in wake["res"] if r[3] is not None} == {True, False}, "the quoted line, and none"
    assert {k["figures"]["street"] is None for k in wake["rods"]} == {True, False}, "a street, and none"
    assert {k["rod"]["liquid"] for k in wake["rods"]} == {"water", "oil"}, "both liquids"
    assert {len(s["vortices"]) for s in wake["streets"]} >= {0, 1}, "none shed, and only the newest drawn"
    assert {v[2] for s in wake["streets"] for v in s["vortices"]} == {-1, 1}, "both turns"
    assert {tuple(s[2]) for s in wake["shed"]} >= {(0, 0), (0, 1), (1, 0)}, "none, only below, only above"
    lifted = [f for k in stored["press"]["presses"] for _, f in k["figures"]]
    assert {f["lifts"] for f in lifted} == {True, False}, "a load that rises, and air that takes the whole stroke"
    assert any(0 < f["lost_share"] < 1 for f in lifted), "air that takes a part"
    axle = [f for _, f in stored["differential"]["starts"]]
    assert {f["climbs"] for f in axle} == {True, False}, "a slope climbed, and not"
    assert {f["left_rad_s"] == 0 for f in axle} == {True, False}, "a wheel that stands, and one that turns"
    assert {f["radius_m"] is None for _, f in stored["differential"]["bends"]} == {True, False}, "straight, and a bend"
    trusses = stored["truss"]["bridges"]
    assert {b["figures"]["state"] for b in trusses} == {"stands", "buckles", "folds", "loose"}, "every end of a bridge"
    assert {b["fold"]["count"] > 1 for b in trusses} == {True, False}, "folded, and standing"
    assert {b["figures"]["breaks_kn"] is None for b in trusses} == {True, False}, "a load over a support, and not"
    piles = stored["sandpile"]
    leaning = [k["figures"] for k in piles["heaps"]]
    assert {f["upright"] for f in leaning} == {True, False}, "wet sand as a wall, and leaning"
    steps = [s for g in piles["grids"] for s in g["steps"]]
    assert {s["slide"]["size"] > 0 for s in steps} == {True, False}, "a slide, and a grain that moves nothing"
    assert {s["after"]["fitted"] is None for s in steps} == {True, False}, "too few slides to fit, and enough"
    shots = [c["figures"] for c in stored["camera"]["shots"]]
    assert {f["near_m"] is None for f in shots} == {True, False}, "without glass, and with"
    assert any(f["far_m"] is None and f["near_m"] for f in shots), "sharp to all the distance"
    assert {f["best_number"] is None for f in shots} == {True, False}, "the one behind at the focus, and not"
    matches = stored["nim"]["games"]
    assert {len(g["good"]) for g in matches} >= {0, 1, 3}, "no good move, one, and three"
    assert {g["last"] for g in matches} == {"wins", "loses"}, "both ways to play"
    paper = [s["figures"] for s in stored["mobius"]["strips"]]
    assert {f["goal"] for f in paper} == {1, 2} and {f["closed"] for f in paper} == {True, False}
    assert {f["links"] for f in paper} == {0, 1, 3} and any(f["knotted"] for f in paper), "loose, linked, knotted"
    walks = [w for k in stored["maze"]["mazes"] for w in k["walks"].values()]
    assert {w["arrived"] for w in walks} == {True, False}, "ways that arrive, and ways that go round"
    assert {k["facts"]["drunk_mean"] is None for k in stored["maze"]["mazes"]} == {True, False}, "with a loop, and not"
    more = [c["figures"] for c in stored["decibel"]["settings"]]
    assert {f["step_heard"] for f in more} == {True, False}, "one violin more that is noticed, and one that is not"
    assert min(f["loudness"] for f in more) < 1 < max(f["loudness"] for f in more), "softer than one, and louder"
    lots = {t["state"] for c in stored["masking"]["sounds"] for t in c["figures"]["tones"]}
    assert lots == {"heard", "masked", "quiet"}, "a tone heard, one hidden, one too soft even alone"
    greys = [c["figures"] for c in stored["samegrey"]["scenes"]]
    assert {f["shift"] > 0 for f in greys} == {True, False}, "a match lighter, and one the other way"
    assert any(f["match_level"] is None for f in greys) and any(f["weight_for"] is None for f in greys)
    tones = [c["figures"] for c in stored["timbre"]["mixes"]]
    assert {f["repeats_hz"] for f in tones} >= {0, 220, 440}, "silence, the note, and an octave above it"
    combs = stored["honeycomb"]["combs"]
    assert {c["comb"]["kind"] for c in combs} == {"triangle", "square", "round", "walls"}, "every way to cut the plane"
    assert any(c["figures"]["upright_mm"] == 0 for c in combs), "a cell on its point"
    assert {c["figures"]["bottom_saved"] > 0 for c in combs} == {True, False}, "a bottom that saves, and not"
    flown = stored["staging"]["rockets"]
    assert {c["figures"]["over_km_s"] < 0 for c in flown} == {True, False}, "one too slow, and one not"
    assert {c["rocket"]["rocket"] for c in flown} == {"model", "saturn"}, "the page's own rocket and the Saturn V"
    looked = stored["telescope"]["telescopes"]
    assert {c["figures"]["state"] for c in looked} == {"wasted", "eye", "lens", "empty"}, "every state once"
    assert {c["telescope"]["kind"] for c in looked} == {"kepler", "galilei"}, "both eyepieces"
    stars = [c["figures"] for c in stored["wobble"]["pairs"]]
    assert {f["needed"] is None for f in stars} == {True, False}, "a planet no instrument finds, and one it does"
    assert {f["gap"] > 1 for f in stars} == {True, False}, "a reading every night, and one now and then"
    tipped = [c["figures"] for c in stored["explorer"]["setups"]]
    assert {f["fate"] for f in tipped} == {"lies", "stands", "even"}, "lying down, righting itself, neither"
    assert {f["seen_min"] is None for f in tipped} == {True, False}, "a body that comes to 60°, and one that does not"
    spirals = [c["figures"] for c in stored["chirp"]["setups"]]
    assert {f["rough"] for f in spirals} == {True, False}, "before the last stable orbit, and past it"
    assert {f["contact_km"] == 20 for f in spirals} == {True, False}, "neutron stars, and black holes"
    pumps = stored["heatpump"]["machines"]
    assert {c["machine"]["place"] for c in pumps} == {"house", "fridge"}, "a heat pump and a fridge"
    motors = stored["engine"]["motors"]
    assert {c["figures"]["slowest_rpm"] is None for c in motors} == {True, False}, "an engine that stops, and that runs"
    moons = [k["figures"] for k in stored["eclipse"]["setups"]]
    assert {f["passing"]["kind"] is None for f in moons} == {True, False}, "a new moon with an eclipse, and without"
    assert {f["next_moon"] is None for f in moons} == {True, False}, "the century's last, and one more to come"
    kinds = {kind for _, kind in stored["eclipse"]["eclipses"]}
    assert kinds == {"partial", "annular", "hybrid", "total"}, "every kind of eclipse"
    tuned = stored["temperament"]["tunings"]
    assert {c["tuning"]["kind"] for c in tuned} == {"chain", "werckmeister"}, "a chain of fifths, and Werckmeister's"
    assert {(c["figures"]["miss_ct"] > 1) - (c["figures"]["miss_ct"] < -1) for c in tuned} == {-1, 0, 1}, (
        "over, shut, short"
    )
    poles = [k["figures"] for k in stored["precession"]["setups"]]
    assert {f["marks"] for f in poles} == {True, False}, "a star at the pole, and none"
    assert {f["period_years"] is None for f in poles} == {True, False}, "an axis that stands, and one that turns"
    ages = [k["figures"] for k in stored["iceage"]["setups"]]
    assert {f["ice_word"] for f in ages} == {"much", "between", "little", "none"}, "every word for the ice"
    moon = [k["figures"] for k in stored["moonbrake"]["setups"]]
    assert {f["state"] for f in moon} == {"contact", "past", "today", "future", "locked"}, "from meeting to meeting"
    cores = [k["figures"] for k in stored["pulsar"]["setups"]]
    assert {f["state"] for f in cores} == {"core", "shrinking", "hung", "star", "braked"}, "from core to pulsar"
    flashes = [k["setup"] for k in stored["positron"]["setups"]]
    ways = {(s["scene"], s["way"]) for s in flashes if s["pairs"] >= 10}
    assert len(ways) == 9, "every source by every way to a picture"
    plates = [k["figures"] for k in stored["massspec"]["looks"]]
    assert {f["state"] for f in plates} == {"apart", "partly", "merged", "one", "beyond"}, "from lines to a band"
    roche = {k["figures"]["state"] for k in stored["roche"]["setups"]}
    assert roche == {"whole", "torn", "firm", "lifting"}, "the four ends of a moon"
    walked = {(k["figures"]["state"], k["figures"]["bottom"]) for k in stored["descent"]["setups"]}
    assert walked == {("arrived", 0), ("arrived", 1), ("lost", None), ("restless", None)}, "every end of a walk"
    wires = [k["figures"] for k in stored["powerline"]["lines"]]
    assert {f["arrives"] for f in wires} == {True, False}, "a town that gets its power, and one that does not"
    assert {f["hot"] for f in wires} == {True, False}, "a wire hotter than its data sheet allows, and not"
    turned = {m["phase"] for k in stored["reactionwheel"]["setups"] for _, m in k["moments"]}
    ends = {"level", "loading", "lost", "unloading", "empty"}
    assert turned == {"blocked", "still", "turning", "done"} | ends, "every state of telescope and wheel"
    halves = stored["magdeburg"]
    played = [f[2] for b in halves["balls"] for f in b["figures"]]
    assert {f["holds"] for f in played} == {True, False}, "held, and parted"
    assert {f["horses_needed"] for f in played} >= {0, 23}, "nothing holding them, and the question's 23"
    assert {f["tenth_strokes"] is None for f in played} == {True, False}, "a tenth reached, and never"
    reached = [n for b in halves["balls"] for _, n in b["strokes_to"]]
    assert None in reached and 0 in reached and 79 in reached, "never, at once, the page's 79"
    assert {b["end_pa"] == 0 for b in halves["balls"]} == {True, False}, "with a dead space, and without"
    tingle = stored["feel"]
    states = {(t["kind"], g["state"]) for t, f in tingle["touches"] for g in f["groups"]}
    assert states == {(k, s) for k in ("ac", "dc") for s in ("none", "some", "all")}, "nobody, some, all, both currents"
    magnets = [f for k in stored["stack"]["rings"] for *_, f in k["figures"]]
    assert {any(f["closed"]) for f in magnets} == {True, False}, "gaps pressed shut, and all open"
    assert {all(f["closed"]) for f in magnets} == {True, False}, "the whole stack shut, and not"
    assert {f["smallest"] == 0 for f in magnets} == {True, False}, "the bottom gap the smallest, and another"
    assert 0.0 in [g for k in stored["stack"]["rings"] for g, *_ in k["forces"]], "the force at contact"
    split = stored["shares"]
    shown = [f for _, f in split["figures"]]
    assert {f["covered"] == 0 for f in shown} == {True, False}, "beside, and on"
    assert {f["merged"] for f in shown} == {True, False}, "dots, and grey from afar"
    assert {f["first"]["dof"] for f in shown} == {0, 1, 5}, "one pattern, two, six"
    assert {f["second"]["p"] == 0 for f in shown} == {True, False}, "the picture given away, and not"
    assert {s[0] for s, _ in split["figures"]} == set(split["constants"]["PICTURES"]), "every picture"
    assert {s[2] for s, _ in split["figures"]} == set(split["constants"]["SCHEMES"]), "every scheme"
    assert {r["flagged_second"] == 1 for _, r in split["runs"]} == {True, False}, "a run that leaks, and noise"
    assert any(r[1] + r[3] > 2**32 for r, _ in split["runs"]), "seeds past 2³²"
    tunnels = stored["rupert"]["passages"]
    shown = [k["figures"] for k in tunnels]
    assert {k["passage"]["solid"] for k in tunnels} == set(stored["rupert"]["constants"]["SOLIDS"]), "every solid"
    assert {f["passes"] for f in shown} == {True, False}, "a copy that passes, and one that does not"
    assert 0.0 in [f["scale"] for f in shown], "a shift outside the shadow"
    assert any(f["scale"] < 1 < f["best_scale"] for f in shown), "a turn that blocks, the best one passes"
    assert {s is None for k in tunnels for s in k["scene"]["tunnel"]} == {True, False}, "edges through, and missed"
    assert {k["passage"]["shift_x"] == 0 for k in tunnels} == {True, False}, "shifted, and not"
    assert {len(f["outer"]) for f in shown} >= {3, 4, 6, 10}, "shadows of three, four, six and ten sides"
    ice = stored["wire"]
    assert {w["wire"]["material"] for w in ice["wires"]} == {name for name, _ in ice["materials"]}, "every wire"
    assert {w["figures"]["fast"] for w in ice["wires"]} == {True, False}, "above Drake and Shreve's 1 bar, and not"
    deep = [d for w in ice["wires"] for _, d in w["depths"]]
    assert 0.0 in deep and ice["constants"]["BLOCK_M"] in deep, "at the top, and through the block"
    assert {r < 1 for *_, r in ice["ratios"]} == {True, False}, "faster, and slower or as fast"
    strung = stored["whirl"]
    seen = [x for k in strung["builds"] for _, ws in k["whirls"] for x in ws]
    assert {x["figures"]["out"] for x in seen} == {True, False}, "flying out, and nearly still"
    assert {x["figures"]["parts"] for x in seen} == {1, 2, 3}, "one, two and three parts"
    assert {len(ws) for k in strung["builds"] for _, ws in k["whirls"]} >= {1, 3}, "one whirl, and a fold's three"
    assert {x["whirl"]["rho_m"] == 0 for x in seen} == {True, False}, "the straight string, and whirls"
    fountain = stored["chain"]
    runs = [k["run"] for k in fountain["fountains"]]
    assert {r["empty_s"] is None for _, r in fountain["short"]} == {True}, "cut short, the beaker not empty"
    assert all(r["empty_s"] is not None for r in runs), "every chain's beaker emptied"
    assert {k["fountain"]["alpha"] == 0 for k in fountain["fountains"]} == {True, False}, "no push, and a push"
    assert any(abs(k["figures"]["energy_share"] - 1) < 1e-12 for k in fountain["fountains"]), "α + β = ½, all kept"
    assert 0.0 in [s for s, _ in fountain["links"]] and 0.25 in [s for s, _ in fountain["links"]], "both links' ends"
    whirl = stored["drain"]
    shown = [k["figures"] for k in whirl["drains"]]
    assert {f["reaches_drain"] for f in shown} == {True, False}, "a funnel short of the floor, and one through it"
    assert {f["critical_l_min"] is None for f in shown} == {True, False}, "no swirl, no funnel; and a swirl"
    assert {x <= 1 for x, _ in whirl["e1"]} == {True, False}, "E₁ by its series and by its continued fraction"
    assert 0.0 in [x for x, _ in whirl["tail"]], "the tail on the axis"
    jets = stored["arcs"]
    shown = [k["figures"] for k in jets["jets"]]
    assert {f["whole"] for f in shown} == {True, False}, "a jet landing whole, and one breaking into drops"
    assert jets["constants"]["NOZZLE_LOWEST_M"] in [f["whole_from_m"] for f in shown], "whole from the narrowest"
    assert all(k["centres"] for k in jets["jets"]), "every piece's centre once it is all out"
    assert any(t > f["flight_s"] for k, f in zip(jets["jets"], shown, strict=True) for t, _ in k["positions"])
    struck = stored["ballistic"]
    shown = [s["figures"] for k in struck["pendulums"] for s in k["shots"]]
    assert {f["over"] for f in shown} == {True, False}, "a swing, and over the top"
    assert None in [f["period_s"] for f in shown], "at the top's energy, no period"
    assert {f["flown"] > 0 for f in shown} == {True, False}, "a ball that stays in, and one that bounces off"
    assert {f["ball_m_s"] < 0 for f in shown if f["flown"] > 0} == {True, False}, "bouncing back, and following on"
    assert {f["top_deg"] == 0 for f in shown if f["top_deg"] is not None} == {True, False}, "no speed, and a swing"
    pushed = stored["piston"]
    shown = [k["figures"] for k in pushed["pushes"]]
    assert {f["lights"] for f in shown} == {True, False}, "a tinder caught, and one too cold"
    assert {f["least_ratio"] is None for f in shown} == {True, False}, "a least squeeze, and none up to 40"
    slowest = {f["slowest_s"] for f in shown}
    assert None in slowest and pushed["constants"]["SLOWEST_S"] in slowest, "none, the slowest, and between"
    assert {k["piston"]["wall"] for k in pushed["pushes"]} == {"cools", "insulates"}, "both walls"
    assert {k["tinder"] for k in pushed["pushes"]} == {name for name, _ in pushed["tinders"]}, "every tinder"
    assert {k["steps"] > pushed["constants"]["LEAST_STEPS"] for k in pushed["pushes"]} == {True, False}, "both steps"
    played = stored["dilemma"]
    games = [k["game"] for k in played["games"]]
    assert {g["over"] for g in games} == {True, False}, "a game ended by its draw, and one going on"
    assert {k["opponent"] for k in played["games"]} == set(played["constants"]["STRATEGIES"]), "every opponent"
    rounds = [r for g in games for r in g["rounds"]] + [r for k in played["duels"] for r in k["duel"]]
    assert any(r["meant"] != r["mine"] for r in rounds) and any(r["meant"] == r["mine"] for r in rounds), "slips"
    assert any(r["their_meant"] != r["theirs"] for r in rounds), "the other's slips"
    shown = [k["figures"] for k in played["tournaments"]]
    assert {g is None for f in shown for g in f["gone_at"]} == {True, False}, "a strategy dying out, and one staying"
    assert {f["leader"] for f in shown} >= {"alld", "grim", "wsls"}, "the defector, grim and win-stay leading"
    assert {len(k["names"]) for k in played["tournaments"]} >= {1, 7}, "one strategy alone, and all seven"
    radio = stored["bucket"]
    edge = radio["constants"]["SERIES_KA"]
    shown = [f for k in radio["radios"] for _, f in k["figures"]]
    assert {f["ka_bottom"] < edge for f in shown} == {True, False}, "the bottom's series, and Bessel's integral"
    assert {ka < edge for ka, _ in radio["wall"]} == {True, False}, "the resistance's two branches"
    assert {kd < radio["constants"]["SERIES_KD"] for kd, _ in radio["short"]} == {True, False}, "the short's two"
    assert {k["radio"]["lid"] for k in radio["radios"]} == {True, False}, "with a lid, and open"
    opened = [f for k in radio["radios"] if not k["radio"]["lid"] for _, f in k["figures"]]
    assert {f["open_db"] > f["closed_db"] for f in opened} == {True, False}, "open louder, and quieter"
    assert {x < 0 for x, _ in radio["j1"]} == {True, False}, "J₁ of a negative argument, and of a positive"
    organ = stored["bottles"]
    shown = [f for k in organ["cases"] for _, f in k["figures"]]
    assert {f["formula_hz"] is None for f in shown} == {True, False}, "full to the neck, and air left"
    assert {f["octave_share"] is None for f in shown} == {True, False}, "an octave out of reach, and in it"
    assert {f["fails_share"] == 0 for f in shown} == {True, False}, "a formula failing at once, and later"
    found = [s for k in organ["cases"] for _, s in k["shares_for"]]
    assert {s is None for s in found} == {True, False}, "tones out of reach, and in it"
    assert {f["excess"] is not None and f["excess"] > 0.05 for f in shown} == {True, False}, "both sides of 5 %"
    assert {n["key"] for _, n in organ["notes"]} >= {0, 7, 9}, "C, G and A"
    oil = stored["bubbles"]
    shown = [k["figures"] for k in oil["sets"]]
    assert {f["catch_s"] is None for f in shown} == {True, False}, "a catch, and none"
    assert {f["gap_m"] <= 0 for f in shown} == {True, False}, "touching at the nozzle, and apart"
    assert {f["gap_top_m"] is None for f in shown} == {True, False}, "merged, and apart at the top"
    assert {k["bubbles"]["surface"] for k in oil["sets"]} == {"mobile", "rigid"}, "both surfaces"
    moments = [m for k in oil["sets"] for _, m in k["moments"]]
    states = {tuple(m[key] is None for key in ("first_m", "second_m", "merged_m")) for m in moments}
    assert {(False, True, True), (False, False, True), (True, True, False), (True, True, True)} <= states, "every stage"
    steps = {rho for _, rho in oil["densities"]}
    assert steps == {sg * 1000 for _, sg in oil["constants"]["GRADES"]}, "every step of the sheet"
    pads = stored["heatpack"]["sets"]
    assert {k["figures"]["crystallises"] for k in pads} == {True, False}, "a click that sets it off, and a dud"
    states = {(m["temp_c"] == 58.0, m["solid"]) for k in pads for _, m in k["moments"]}
    assert {(False, 0.0), (False, 1.0)} <= states, "liquid cooling, and solid cooling"
    assert any(at and 0 < solid < 1 for at, solid in states), "on the plateau"
    assert any(k["pad"]["start_c"] < k["pad"]["air_c"] for k in pads), "a start colder than the air"
    jar = stored["vacuum"]["pressures"]
    edge = stored["vacuum"]["constants"]["CONTINUUM_R"]
    assert {k["figures"]["foam"]["rarefaction"] >= edge for k in jar} == {True, False}, "a continuum, and none"
    floor = stored["vacuum"]["mounts"]["foam"]["floor_db"]
    assert {k["air_db"] > floor for k in jar} == {True, False}, "the air carrying more than the pad, and less"
    assert any(k["air_db"] < -1000 for k in jar), "the air carrying nothing"
    sound = stored["acoustic"]["sets"]
    shown = [k["figures"] for k in sound]
    assert {(f["fits"], f["floats"]) for f in shown} == {(True, True), (True, False), (False, False)}, "every end"
    assert {f["gorkov"] for f in shown} == {True, False}, "within Gor'kov's tenth, and past it"
    assert {k["levitator"]["material"] for k in sound} == set(stored["acoustic"]["materials"]), "every bead"
    assert any(f["floats"] and len(f["beads_m"]) < len(k["nodes"]) for k, f in zip(sound, shown, strict=True))
    corner = stored["catseye"]
    corners = corner["sets"]
    assert {k["corner"]["kind"] for k in corners} == set(corner["kinds"]), "every corner"
    assert {k["tir"] for k in corners} == {True, False}, "total reflection holding, and failing"
    assert {len(k["beams"]) for k in corners} == {0, 6}, "six beams, and none where the light misses a mirror"
    assert {k["figures"]["needed_arcmin"] is None for k in corners} == {True, False}, "an eye in reach, and out"
    assert {r[2]["back"] for k in corners for r in k["rays"]} == {True, False}, "rays that come back, and lost ones"
    assert {row[2] is None for row in corner["tir_limits"]} == {True, False}, "a limit, and none"
    assert any(row[4] is None for row in corner["refractions"]), "a ray held by total reflection"
    flights = stored["stairs"]["sets"]
    assert {k["elevations"][0][1] < 0 for k in flights} == {True, False}, "the foot below the ear, and not"
    assert {k["figures"]["first_hz"] > k["figures"]["level_hz"] for k in flights} == {True, False}, (
        "above c/2T, and not"
    )
    assert {len(k["arrivals"]) for k in flights} >= {2, 200}, "the fewest steps and the most"
    assert {len(k["glide"]) for k in flights} >= {1, 199}, "a chirp of one tone, and of the most"
    crystals = stored["spar"]["sets"]
    assert {k["crystal"]["above"] for k in crystals} == set(stored["spar"]["constants"]["ABOVE"]), "every top"
    assert {k["crystal"]["cut"] for k in crystals} == set(stored["spar"]["constants"]["CUTS"]), "both cuts"
    assert {k["figures"]["places"] for k in crystals} == {1, 2, 4}, "one image, two and four"
    assert {k["crystal"]["turn_deg"] < 0 for k in crystals} == {True, False}, "turned either way"
    clock = stored["escapement"]
    clocks = clock["sets"]
    assert {k["clock"]["kind"] for k in clocks} == set(clock["constants"]["KINDS"]), "both escapements"
    assert {k["figures"]["stops"] for k in clocks} == {True, False}, "a clock that stops, and running ones"
    assert {k["clock"]["hooked"] for k in clocks} == {True, False}, "the weight on, and off"
    assert {(k["clock"]["place_deg"] > 0) - (k["clock"]["place_deg"] < 0) for k in clocks} == {-1, 0, 1}
    assert {e[1] for k in clocks for e in k["run"]["events"]} == {"beat", "turn"}, "every event"
    assert {bool(events) for _, _, (_, events) in clock["steps"]} == {True, False}, "a push within a step, and none"
    assert {k["figures"]["settle_s"] is None for k in clocks} == {True, False}, "a settling, and none"
    rods = stored["bone"]
    heard = {(path, figures["heard"]) for k in rods["sets"] for path, figures in k["figures"].items()}
    assert heard == {(p, h) for p in rods["constants"]["PATHS"] for h in (True, False)}, "each path heard, and not"
    assert {row[4] == 0 for row in rods["tables"]} == {True, False}, "an occlusion, and none above it"
    tones = set(rods["constants"]["TONES"])
    assert {row[0] in tones for row in rods["tables"]} == {True, False}, "a table's entry, and between two"
    benches = stored["photometer"]["sets"]
    sides = {(k["figures"]["seen_left"], k["figures"]["seen_right"]) for k in benches}
    assert sides >= {(True, True), (False, False)}, "the spot seen, and gone"
    assert {k["figures"]["null_left_m"] is None for k in benches} == {True, False}, "a spot, and none"
    assert {k["figures"]["error_low"] is None for k in benches} == {True, False}, "a stretch's end, and none"
    assert {k["figures"]["error_high"] is None for k in benches} == {True, False}, "a stretch's end, and none"
    signs = {(c > 0) - (c < 0) for k in benches for _, c, _ in k["sweep"]}
    assert signs >= {-1, 1}, "the spot darker, and brighter"
    assert {row[3] == 0 for row in stored["photometer"]["sheets"]} == {False}, "every sheet lets light through"
    assert {row[1] is None for row in stored["photometer"]["nulls"]} == {True, False}, "a null, and none"
    assert {row[3] is None for row in stored["photometer"]["bands"]} == {True, False}, "a bound, and none"
    tanks = [k["figures"]["boro"] for k in stored["cloak"]["sets"]]
    assert {(f["ratio"] > 1) - (f["ratio"] < 1) for f in tanks} == {-1, 0, 1}, "glass above, at and under the liquid"
    assert {f["share"] == 0 for f in tanks} == {True, False}, "a rod gone, and seen"
    assert {f["focal_mm"] is None for f in tanks} == {True, False}, "no step, and a lens"
    assert {f["crossing_nm"] is None for f in tanks} == {True, False}, "the curves crossing, and not"
    rays = [row[2] for row in stored["cloak"]["rays"]]
    assert {r["exit_x"] is None for r in rays} == {True, False}, "thrown back whole, and through"
    assert {r["shift"] is None for r in rays if r["exit_x"] is not None} == {True, False}, "past a right angle, and not"
    assert {row[4] == 0 for row in stored["cloak"]["shares"]} == {True, False}, "unseen, and seen"
    bands = [k["figures"] for k in stored["rubber"]["sets"]]
    assert {(f["warm_k"] > 0) - (f["warm_k"] < 0) for f in bands} == {-1, 0, 1}, "warmed, cooled, and not stretched"
    assert {f["rise_m"] > 0 for f in bands} == {True, False}, "a weight lifted, and one lowered"
    assert {row[2] == 0 for row in stored["rubber"]["pulls"]} == {True, False}, "a slack band, and a taut one"
    assert any(row[1] > row[2] for row in stored["rubber"]["quick"]), "a quick release"
    woods = stored["predator"]["sets"]
    assert {k["figures"]["cycle"] is None for k in woods} == {True, False}, "a closed cycle, and food limited"
    kinds = {k["figures"]["settle"]["kind"] for k in woods if k["figures"]["settle"]}
    assert kinds == {"spiral", "node", "starve"}, "a spiral, a slide, and the lynxes dying out"
    assert {k["still"] for k in woods} == {True, False}, "at rest on the balance, and moving"
    assert {e["kind"] for k in woods for e in k["run"]["events"]} == {"hare_peak", "lynx_peak"}, "both peaks placed"
    assert {k["figures"]["span_yr"] for k in woods} >= {30.0, 300.0}, "the shortest run, and the longest"
    outbreaks = [k["figures"] for k in stored["epidemic"]["sets"]]
    assert {f["wave"] for f in outbreaks} == {True, False}, "a wave, and none"
    assert {f["over_d"] is None for f in outbreaks} == {True, False}, "over, and still growing after a year"
    assert {f["doubled_d"] is None for f in outbreaks} == {True, False}, "the ill doubling, and never"
    assert {f["peak"]["day"] == 0 for f in outbreaks} == {True, False}, "a top on its way, and at the start"
    hearts = stored["heart"]["sets"]
    assert {k["extremes"]["low_s"] == 0 for k in hearts} == {True, False}, "rising at once, and falling first"
    assert {k["heart"]["three"] for k in hearts} == {True, False}, "two elements, and three"
    assert {k["figures"]["settle_beats"] for k in hearts} >= {1, 7}, "settled at once, and over beats"
    nerves = stored["nerve"]["sets"]
    assert {len(k["run"]["far_ms"]) for k in nerves} == {0, 1, 2}, "nothing, a pulse, and a second one"
    assert {k["myelin"] for k in nerves} == {True, False}, "a cable, and a chain of nodes"
    assert {k["stimulus"]["second_ms"] is None for k in nerves} == {True, False}, "one stimulus, and two"
    assert {row[2] for row in stored["nerve"]["trials"]} == {True, False}, "a trial that fires, and one that dies"
    bridges = stored["ants"]["sets"]
    assert {k["figures"]["short_wins"] for k in bridges} == {True, False}, "the short branch won, and lost"
    assert {k["decided"] is None for k in bridges} == {True, False}, "a colony settled, and one that never did"
    assert {k["bridge"]["late"] for k in bridges} == {True, False}, "both branches from the start, and one late"
    assert {k["bridge"]["exponent"] for k in bridges} >= {1, 2, 3, 4}, "every exponent the engine takes"
    animals = [k["figures"] for k in stored["scaling"]["sets"]]
    assert {f["breaks"] for f in animals} == {True, False}, "bones that break, and bones that hold"
    assert {row[2] is None for row in stored["scaling"]["breaking"]} == {True, False}, "a breaking mass, and none"
    upright = [row[2] for row in stored["scaling"]["breaking"] if row[0] == "upright" and row[2] is not None]
    assert {kg < 300 for kg in upright} == {True, False}, "upright bones breaking below 300 kg, and above"
    zebras = stored["zebra"]
    assert {c["band"] is None for c in zebras["coats"]} == {True, False}, "waves that grow, and none"
    assert {r["pattern"]["kind"] for r in zebras["runs"]} == {"flat", "spots", "stripes"}, "even, spots, stripes"
    assert {row[1]["kind"] for row in zebras["ruled"]} == {"stripes", "spots", "holes", "mixed"}, "every kind drawn"
    assert {r["pattern"]["rings"] > 0 for r in zebras["runs"]} == {True, False}, "a ringed tail, and a plain one"
    assert {r["peaks"] > 0 for r in zebras["rings"]} == {True, False}, "a ring with peaks, and an even one"
    heaps = stored["compost"]["sets"]
    heaped = [(k["heap"], k["run"]["figures"]) for k in heaps]
    assert {f["warm_d"] is None for _, f in heaped} == {True, False}, "a heap at 50 °C, and one never"
    assert {f["steady_c"] == h["air_c"] for h, f in heaped} == {True, False}, "too cold to start, and warming"
    assert {len(k["turns"]) for k in heaps} >= {0, 1, 3, 6}, "never turned, once, thrice and the most"
    assert {row[1] == 0 for row in stored["compost"]["factors"]} == {True, False}, "past the cardinal ones, and within"
    planets = stored["greenhouse"]["sets"]
    assert {k["figures"]["capped"] for k in planets} == {True, False}, "a layer held to its ends, and free"
    assert {k["figures"]["emissivity"] for k in planets if k["figures"]["capped"]} == {0.0, 1.0}, "held at both"
    assert {k["planet"]["vapour"] for k in planets} == {True, False}, "with the water vapour, and without"
    assert {k["span_y"] for k in planets} >= {10.0, 15.0, 50.0}, "the shortest course, the page's, the longest"
    ends = [c["surface_k"]["values"] for k in planets for _, c in k["courses"]]
    assert {(v[-1] > v[0]) - (v[-1] < v[0]) for v in ends} >= {-1, 1}, "warming towards the balance, and cooling"
    assert {row[1] for k in planets for row in k["settled"]} == {True, False}, "at rest, and not yet"
    skies = stored["tides"]["sets"]
    assert {k["sky"]["bodies"] for k in skies} == {"both", "moon", "sun"}, "both pulling, the moon alone, the sun"
    named = {f["name"] for k in skies for _, f in k["figures"]}
    assert named == {"spring", "neap", "between"}, "spring and neap tides, and the days between"
    starts = {w[2][0][0] == w[0] for k in skies for w in k["highs"]}
    assert starts == {True, False}, "a high water at a window's start, and one later"
    assert {row[1] for row in stored["tides"]["names"]} == {"spring", "neap", "between"}, "each name at its border"
    orbits = stored["phases"]["sets"]
    met = {z["kind"] for k in orbits for w in k["syzygies"] for z in w[2]}
    assert met == {None, *stored["phases"]["constants"]["KINDS"]}, "every eclipse, and none"
    assert {s[4] is None for k in orbits for s in k["states"]} == {True, False}, "an eclipse now, and none"
    assert {n[1] is None for k in orbits for n in k["next"]} == {True, False}, "a next eclipse, and none to the end"
    assert {row[1] for row in stored["phases"]["names"]} == set(stored["phases"]["constants"]["PHASES"]), "all eight"
    assert {row[2] == 90.0 for row in stored["phases"]["node_limits"]} == {True, False}, "every syzygy, and limits"
    places = [k["figures"] for k in stored["seasons"]["places"]]
    assert {f["polar"] for f in places} == {"day", "night", "none"}, "a polar day, a polar night, and neither"
    assert {f["spread_m2"] is None for f in places} == {True, False}, "a noon sun up, and down"
    assert {f["year"]["least_share"] is None for f in places} == {True, False}, "a year with light, and none"
    rises = {row[3] for row in stored["seasons"]["rises"]}
    assert {0.0, 180.0} <= rises and len(rises) > 2, "a sun that never rises, one that never sets, and days"
    quakes = stored["quake"]["sets"]
    assert {k["quake"]["reading_s"] > 0 for k in quakes} == {True, False}, "lags read exactly, and to a step"
    found = {k["figures"]["located"]["depth_km"] == 0 for k in quakes}
    assert found == {True, False}, "a quake found at the surface (or the rounding's naught), and one found deep"
    fronts = [f for k in quakes for row in k["fronts"] for f in row[1:]] + [row[3] for row in stored["quake"]["fronts"]]
    assert {f is None for f in fronts} == {True, False}, "a wave still under the ground, and one along it"
    crossed = {len(row[2]) for k in quakes for row in k["crossings"]}
    crossed |= {len(row[4]) for row in stored["quake"]["crossings"]}
    assert crossed == {0, 1, 2}, "two circles apart, touching, and crossing twice"
    near = {row[1] < 1.0 for row in stored["quake"]["swings"]}
    assert near == {True, False}, "a swing taken at the nearest kilometre, and one at its distance"
    assert stored["quake"]["line"] is None, "three stations in a line find nothing"
    decks = stored["sorting"]["decks"]
    assert {k["deck"]["order"] for k in decks} == set(stored["sorting"]["constants"]["ORDERS"]), "every deck"
    assert {k["steps"] is None for k in decks} == {True, False}, "steps written, and decks too long for them"
    kinds = {step[0] for k in decks if k["steps"] for line in k["steps"].values() for step in line.split()}
    assert kinds == {"c", "s", "m"}, "comparisons, swaps and merge sort's moves"
    sizes = {m["cards"] for m in stored["sorting"]["many"]}
    assert {n <= 1000 for n in sizes} == {True, False}, "the sums, and the series past a thousand cards"
    boards = stored["lights"]["boards"]
    assert {k["board"]["shape"] for k in boards} == set(stored["lights"]["constants"]["SHAPES"]), "a ring and a grid"
    assert {len(k["reduction"]["quiet"]) > 0 for k in boards} == {True, False}, "quiet patterns, and none"
    starts = [f for k in boards for s in k["starts"] for f in s["figures"].values()]
    assert {f["solvable"] for f in starts} == {True, False}, "a start that can be solved, and one that cannot"
    assert {f["presses"] == 0 for f in starts if f["solvable"]} == {True, False}, "at the goal already, and not"
    assert {k["alone"][1] is None for k in boards} == {True, False}, "a lamp switched alone, and none"
    assert {"reduced" in k["reduction"] for k in boards} == {True, False}, "rows written out, and too many"
    climbs = stored["mountain"]["climbs"]
    assert {k["figures"]["cloudy"] for k in climbs} == {True, False}, "a cloud below the crest, and none"
    assert any(k["figures"]["cloud_base_m"] == k["climb"]["valley_m"] for k in climbs), "saturated in the valley"
    assert {w[1]["cloudy"] for k in climbs for w in k["ways"]} == {True, False}, "in the cloud, and clear"
    assert any(0 < k["climb"]["crest_m"] - k["figures"]["cloud_base_m"] < 10 for k in climbs), "a cloud just under it"
    towers = [row[4] for row in stored["hanoi"]["places"]]
    assert {f["solved"] for f in towers} == {True, False}, "a tower standing, and one to move"
    assert {f["goal"] for f in towers} == {1, 2}, "the middle peg nearer, and the right"
    assert {f["step"] is None for f in towers} == {True, False}, "on the shortest way, and off it"
    assert {row[3] for row in stored["hanoi"]["moving"]} == {"same", "empty", "larger", None}, "every refusal, and none"
    assert {row[1]["unit"] for row in stored["hanoi"]["spans"]} == {u for u, _ in stored["hanoi"]["constants"]["SPANS"]}
    assert {c["beyond"] for c in stored["hanoi"]["counts"]} == {None, "minute", "hour", "day", "year", "universe"}
    hamming = stored["hamming"]
    assert {row[7] for row in hamming["plays"]} == {"clean", "mended", "unseen", "wrong", "refused"}, "every outcome"
    assert {row[4] for row in hamming["received"]} == {"clean", "mended", "refused"}, "every verdict"
    sent = [row[3] for row in hamming["texts"]]
    assert {bool(t["coded_wrong"]) for t in sent} == {True, False}, "texts mended whole, and some not"
    shown = "".join(ch for t in sent for ch in t["bare"])
    assert "�" in shown and "·" in shown, "broken bytes and control characters shown"
    cut = [t["bytes"] == 48 and len(row[0].encode()) > 48 for row, t in zip(hamming["texts"], sent, strict=True)]
    assert any(cut), "a text cut at 48 bytes"
    entropy = stored["entropy"]["texts"]
    assert {len(k["code"]["symbols"]) == 1 if k["code"] else None for k in entropy} == {True, False, None}, (
        "no text too"
    )
    assert any(len(k["text"]) > 120 == len(k["clean"]) for k in entropy), "a text cut at 120 characters"
    trials = stored["eratosthenes"]["trials"]
    assert {k["figures"]["girth_high_m"] is None for k in trials} == {True, False}, "a most girth, and none"
    assert {k["trial"]["measure"] for k in trials} == {"north", "direct", "stadia"}, "every way to measure the ground"
    assert {k["figures"]["disc_fails"] for k in trials} == {True, False}, "a disc refuted, and one that holds"
    flasks = [k["figures"] for k in stored["yeast"]["sets"]]
    assert {f["settles"] is None for f in flasks} == {True, False}, "a harvest beyond the most, and one below"
    assert {f["empty_h"] is None for f in flasks if f["settles"] is not None} == {True, False}, "begun too early too"
    assert {f["turn_h"] is None for f in flasks} == {True, False}, "at least half sown, and less"
    assert any(f["settles"] == f["watershed"] for f in flasks), "exactly the largest harvest that lasts"
    days = [k["figures"] for k in stored["dose"]["days"]]
    assert {f["last_share"] is None for f in days} == {True, False}, "bedtime before the last cup too"
    assert {f["quiet_h"] is None for f in days} == {True, False}, "a day that never costs sleep, and days that do"
    assert any(f["bed_mg"] == 0 for f in days), "a day without caffeine"
    assert {k["day"]["cups"] == 0 for k in stored["dose"]["days"]} == {True, False}, "no cups at all too"
    weeks = stored["sleep"]["weeks"]
    assert {k["sleeper"]["what"] for k in weeks} == set(stored["sleep"]["constants"]["DISTURBANCES"]), "every week"
    naps = [any(s["start"] == 24 + k["sleeper"]["nap_at"] for s in k["stretches"]) for k in weeks]
    assert {n for n, k in zip(naps, weeks, strict=True) if k["sleeper"]["what"] == "nap"} == {True, False}, "no nap too"
    assert {row[4] > 0 for k in weeks for row in k["hours"] if row[4]} == {True, False}, "a clock behind, and ahead"
    looks = [k["figures"] for k in stored["parallax"]["trials"]]
    assert {f["read_mas"] is None for f in looks} == {True, False}, "a blind day, and days that show the star move"
    assert {f["high_ly"] is None for f in looks if f["low_ly"] is not None} == {True, False}, "no furthest, and one"
    dips = [k["figures"] for k in stored["transit"]["trials"]]
    assert {f["needed"] is None for f in dips} == {True, False}, "planets that miss their star, and that cross it"
    assert {f["ratio"] > 1 for f in dips} == {True, False}, "a planet larger than its star, and smaller ones"
    waves = [k["wave"] for k in stored["tsunami"]["runs"]]
    assert {w["rise_km"] == 0 for w in waves} == {True, False}, "an edge in the sea floor, and a rise"
    assert {w["trough_first"] for w in waves} == {True, False}, "the crest first, and the trough"
    ices = [k["glacier"] for k in stored["glacier"]["sets"]]
    assert {g["valley"] for g in ices} == {True, False}, "a valley, and a wide field"
    assert {g["temperature_c"] < -10 for g in ices if g["temperature_c"] < 0} == {True, False}, "both cold laws"
    assert {k["film"] < 50 for k in stored["glacier"]["sets"]} == {True, False}, "out of the drawing, and still in it"
    broods = [s for k in stored["drift"]["runs"] for s in k["stops"]]
    assert {s["generation"] < s["asked"] for s in broods} == {True, False}, "stopped where all is decided, and going on"
    assert {f for s in broods for bottle in s["flies"] for f in bottle} == {0, 1, 2}, "a fly with none, one and two"
    assert any(s["tally"]["taken"] for s in broods) and any(s["tally"]["lost"] for s in broods), "both ends reached"
    eyes = [k["figures"] for k in stored["eye"]["eyes"]]
    assert {f["near_m"] is None for f in eyes} == {True, False}, "an eye that sees nothing sharply, and others"
    assert {f["far_m"] is None for f in eyes} == {True, False}, "sharp as far as one likes, and only to somewhere"
    assert {f["mountain"]["acuity"] is None for f in eyes} == {True, False}, "a pupil beyond the acuities measured"
    assert {f["used_d"] < f["amplitude_d"] for f in eyes} == {True, False}, "a lens at its end, and one with some left"
    bloods = [k["figures"] for k in stored["oxygen"]["bloods"]]
    assert {f["given_share"] is None for f in bloods} == {True, False}, "no oxygen left in the lung, and some"
    assert {f["rest_at_mmhg"] is None for f in bloods if f["loaded"] > 0} == {True, False}, "a load too small for rest"
    assert any(f["tissue_mmhg"] == f["lung_mmhg"] > 0 for f in bloods), "the tissue held to the lung's pressure"
    lives = stored["conway"]
    verdicts = {k["verdict"]["kind"] if k["verdict"] else None for k in lives["setups"] + lives["rows"]}
    assert verdicts == {"dies", "still", "oscillates", "moves", "settles", "grows", None}, "every verdict, and none"
    assert {k["setup"]["torus"] for k in lives["setups"]} == {True, False}, "the open plane and the torus"
    later = [f["verdict"] for _, shown in lives["late"] for f in shown]
    assert None in later and any(v and v["kind"] == "settles" for v in later), "a verdict gone again, and come"
    rocks = stored["stone"]["sets"]
    assert {k["figures"]["floats"] for k in rocks} == {True, False}, "on water, and stone on stone"
    dry = [s for k in rocks if not k["figures"]["floats"] for s in k["spins"]]
    held = {(s[0] > 0, s[3]["omega_rad_s"] == 0) for s in dry}
    assert held >= {(False, True), (True, False), (True, True)}, "held at rest, slowing, and stopped"
    prisms = stored["tensegrity"]["sets"]
    shapes = [s for k in prisms for s in k["shapes"]]
    assert {s["slack"] for s in shapes} == {True, False}, "strings slack, and taut"
    assert {(s["torque_nm"] > 0) - (s["torque_nm"] < 0) for s in shapes} == {-1, 0, 1}, "pushed back both ways"
    assert {k["free"] is None for k in prisms} == {True, False}, "a free range, and none"
    assert {f == back for k in prisms for f, back in k["let_go"]} == {True, False}, "staying put, and turning back"
    assert {k["figures"]["zero_modes"] for k in prisms} >= {6, 7, 9}, "stiff, just fitting, and loose"
    assert {g > 0 for k in prisms for g in k["gaps"]} == {True, False}, "sticks apart, and crossing"
    rams = stored["ram"]["sets"]
    assert {k["figures"]["beats"] for k in rams} == {True, False}, "a valve that shuts, and one that never does"
    assert {k["figures"]["shut"] for k in rams if k["figures"]["beats"]} == {True, False}, "both valves shut, and not"
    assert any(k["figures"]["beats"] and k["figures"]["surges"] == 0 for k in rams), "a hammer too weak to lift"
    phases = {m[1]["phase"] for k in rams for m in k["moments"]}
    assert phases == {stored["ram"]["constants"][p] for p in ("OPEN", "LIFT", "SHUT", "RUN")}, "every phase"
    wheels = stored["curie"]["sets"]
    assert {k["wheel"]["material"] for k in wheels} == {"nickel", "gadolinium"}, "both metals"
    assert {k["figures"]["omega"] == 0 for k in wheels} == {True, False}, "a wheel that stands, and turning ones"
    assert any(0 < k["figures"]["omega"] < 0.1 for k in wheels), "a wheel that creeps"
    shares = stored["curie"]["shares"]
    assert {row[4] == 0 for row in shares} == {True, False}, "no magnetisation, and some"
    metal = {tuple(row[:3]): row[4] for row in shares if row[3] == 0}
    capped = [row[4] < metal[tuple(row[:3])] for row in shares if row[3] > 0 and row[2] > 0]
    assert set(capped) == {True}, "the rim's domains holding it below the metal's own"
    motors = stored["homopolar"]["sets"]
    assert {k["figures"]["runs"] for k in motors} == {True, False}, "a wire that spins, and one that stands"
    stops = {k["figures"]["stopping_ring_m"] for k in motors}
    assert None in stops and 0.0 in stops and any(s for s in stops if s), "no ring stops it, none needed, and one"
    assert {k["motor"]["ring_m"] > 0 for k in motors} == {True, False}, "a ring round the magnet, and none"
    assert {p[1] for k in motors for p in k["fluxes"]} >= {0.0}, "circles at the magnet's middle"
    jumps = stored["bungee"]["sets"]
    assert {k["jump"]["rope_mass"] for k in jumps} == {True, False}, "the rope's mass counted, and left out"
    assert {k["figures"]["clearance_m"] < 0 for k in jumps} == {True, False}, "into the water, and clear of it"
    assert {e[1] for k in jumps for e in k["run"]["events"]} == {"taut", "low", "high"}, "every event"
    assert {row[1] == 0 for row in stored["bungee"]["states"]} == {True, False}, "a rope that pulls, and none"
    kinds = {e[1] for row in stored["bungee"]["steps"] for e in row[2][1]}
    assert kinds == {"taut", "low"}, "a step split at the rope's end, and a turning point placed"
    chains = stored["scale"]["sets"]
    assert {k["chain"]["gamma"] == 1 for k in chains} == {True, False}, "an ideal chain, and ones whose curl pulls"
    assert {m[1]["landed"] for k in chains for m in k["moments"]} == {True, False}, "a chain falling, and landed"
    assert {k["figures"]["end_weights"] > 3 + 1e-9 for k in chains} == {True, False}, "three times, and beyond it"
    assert {row[0] < 0.5 * k["chain"]["length_m"] for k in chains for row in k["times"]} == {True, False}, (
        "the time integral's two pieces, from the top and towards the pan"
    )
    falls = stored["cat"]["sets"]
    assert {k["fall"]["body"] for k in falls} == {"cat", "astronaut"}, "a cat that falls, and an astronaut"
    assert {k["figures"]["on_feet"] for k in falls} == {True, False, None}, "on its feet, not, and floating"
    assert {k["run"]["round_end_s"] is None for k in falls} == {True, False}, "a round done, and one cut short"
    assert {row[3]["phase"] == 1 for row in stored["cat"]["steps"]} == {True, False}, "a step past the round's end"
    rings = stored["tension"]["rings"]
    assert {k["ring"]["liquid"] for k in rings} == set(stored["tension"]["liquids"]), "every liquid"
    assert {k["figures"]["zw_factor"] is None for k in rings} == {True, False}, "inside the fit, and past it"
    assert {k["figures"]["factor"] > 1 for k in rings} == {True, False}, "pulling more than the rule, and less"
    queues = stored["secretary"]
    assert {a for k in queues["sets"] for a in k["accepted"][:-1]} == {0, 1, 2}, "looking, a best, a second best"
    assert {k["rule"]["look_two"] < k["rule"]["applicants"] for k in queues["sets"]} == {True, False}, "two thresholds"
    ends = {k == s["rule"]["applicants"] for s in queues["sets"] for _, found in s["rounds"] for k, _ in found}
    assert ends == {True, False}, "rounds that wait for the last, and rounds taken before it"
    assert any(seed + len(found) > 2**32 for s in queues["sets"] for seed, found in s["rounds"]), "seeds wrapping round"
    assert {b[2]["look_two"] < b[0] for b in queues["best"] if b[0] > 2} == {True, False}, "a second best, and none"
    tables = stored["table"]["sets"]
    assert {k["ground"]["kind"] for k in tables} == set(stored["table"]["constants"]["KINDS"]), "every ground"
    assert {s["hanging"] for k in tables for s in k["stances"]} == {0, 3, 4}, "four standing, leg 3, and leg 4 hanging"
    assert {k["figures"]["turning"]["everywhere"] for k in tables} == {True, False}, "standing everywhere, and not"
    assert {k["figures"]["next_deg"] is None for k in tables} == {True, False}, "a place to stand, and none"
    assert {bool(k["figures"]["turning"]["jumps_deg"]) for k in tables} == {True, False}, "a jump, and none"
    assert {k["figures"]["within"] for k in tables} == {True, False}, "within the theorem, and not"
    assert {k["table"]["ratio"] < 1 for k in tables} == {True, False}, "a long table, and square ones"
    sink = stored["jump"]["sets"]
    assert {k["figures"]["outcome"] for k in sink} == set(stored["jump"]["constants"]["OUTCOMES"]), "every outcome"
    assert {k["sink"]["liquid"] for k in sink} == set(stored["jump"]["constants"]["LIQUIDS"]), "every liquid"
    assert {k["sink"]["edge"] for k in sink} == {"open", "wall"}, "an open edge, and a wall"
    assert {k["figures"]["radius_m"] is None for k in sink} == {True, False}, "a ring, and none"
    assert {k["figures"]["critical_m"] is None for k in sink} == {True, False}, "Fr = 1 reached, and not"
    assert {k["figures"]["inviscid_m"] is None for k in sink} == {True, False}, "a ring without friction, and none"
    layers = {p["layer_m"] is None for k in sink for _, p in k["film"]}
    assert layers == {True, False}, "the boundary layer, and the similarity film"
    coil = stored["faraday"]["sets"]
    assert {k["setup"]["sample"] for k in coil} == {"water", "flint", "heavy", "garnet"}, "every sample"
    assert {(k["setup"]["light"], k["setup"]["passes"]) for k in coil} >= {("white", 1), ("line", 1), ("white", 2)}
    assert {k["figures"]["isolator_m"] is None for k in coil} == {True, False}, "no current, and a current"
    assert {k["figures"]["dark_deg"] > 90 for k in coil} == {True, False}, "dark either side of crossed"
    assert {k["figures"]["rotation_deg"] < 0 for k in coil} == {True, False}, "with the current, and against it"
    bent = stored["cylinder"]
    shapes = set(bent["constants"]["SHAPES"])
    assert {(k["wire"]["front"], k["wire"]["back"]) for k in bent["wires"]} >= {(f, b) for f in shapes for b in shapes}
    seen = [v["view"]["looks"] for k in bent["wires"] for v in k["views"]]
    assert set(seen) == shapes | {None}, "each outline seen, and neither"
    assert {k["figures"]["depth_m"] == 0 for k in bent["wires"]} == {True, False}, "a flat wire, and bent ones"
    turns = {phi for o in bent["outlines"] for phi, _ in o["radii"]}
    assert min(turns) < 0 and max(turns) > 2 * 3.141592653589793, "angles below naught and past a turn"
    lens = stored["rings"]
    sets, kinds = lens["sets"], lens["constants"]
    choices = (("light", "LIGHTS"), ("glass", "GLASSES"), ("gap", "GAPS"), ("plate", "PLATES"), ("seen", "SIDES"))
    for key, every in choices:
        assert {k["rings"][key] for k in sets} == set(kinds[every]), f"every {key}"
    assert {k["centre_dark"] for k in sets} == {True, False}, "a dark middle, and a bright one"
    assert {k["figures"]["spacing_mm"] is None for k in sets} == {True, False}, "a flat's fringes, and none"
    assert {k["figures"]["washout_mm"] is None for k in sets} == {True, False}, "a lamp under the lens, and not"
    flats = [k for k in sets if k["rings"]["glass"] == "flat"]
    edge = kinds["FLAT_EDGE_M"]
    assert {x < -edge for k in flats for x, _, _ in k["gaps"]} == {True, False}, "both sides of the flat's edge"
    assert {k["rings"]["hollow_um"] > 0 for k in flats} == {True, False}, "a hollow, and none"
    goggles = stored["goggles"]
    rings_from = {k["figures"]["ring_throw"] for k in goggles["sets"]}
    assert None in rings_from and 1 in rings_from and len(rings_from) > 3, "never, at once, and after some throws"
    thrown = [t for k in goggles["sets"] for r in k["runs"] for _, t in r["throws"]]
    assert {(t["worn"], t["through"]) for t in thrown} == {(w, h) for w in (True, False) for h in (True, False)}
    assert {r["seed"] is None for k in goggles["sets"] for r in k["runs"]} == {True, False}, "scattered, and not"
    assert any(not r["throws"] for r in goggles["sets"][0]["runs"]), "no throw yet"
    tube = stored["spark"]
    shown = [k["figures"] for k in tube["sets"]]
    assert {k["tube"]["gas"] for k in tube["sets"]} == set(tube["constants"]["GASES"]), "every gas"
    assert {f["breakdown_v"] is None for f in shown} == {True, False}, "left of the wall, and right of it"
    assert {f["lit"] for f in shown} == {True, False}, "a spark, and none"
    assert {f["fitted"] for f in shown} == {True, False}, "inside the constants' range, and outside"
    assert {f["low_pa"] is None for f in shown} == {True, False}, "a supply under the least voltage, and over"
    edges = [v for law in tube["laws"] for _, v in law["breakdowns"][:2]]
    assert edges[0] is None and edges[1] is not None, "either side of the wall"
    assert {w is None for law in tube["laws"] for _, w in law["windows"]} == {True, False}, "a window, and none"
    assert {fit for *_, fit in tube["fitted"]} == {True, False}, "either side of a range's edge"
    held = [(p, got) for p, _, got in tube["pumped"] if p > tube["constants"]["ULTIMATE_PA"]]
    assert {got == tube["constants"]["ULTIMATE_PA"] for _, got in held} == {True, False}, "pumping, and at the limit"
    rope = stored["pumping"]
    runs = [k["run"] for k in rope["sets"]]
    assert {r["slack_s"] is None for r in runs} == {True, False}, "a rope gone slack, and none"
    assert {e[1] for r in runs for e in r["events"]} == {"pull", "let_out", "turn", "slack"}, "every event"
    assert any(not r["events"] for r in runs), "a pendulum at rest, where nothing happens"
    assert {k["rope"]["friction"] for k in rope["sets"]} == {True, False}, "with friction, and without"
    assert {bool(events) for _, _, (_, events) in rope["steps"]} == {True, False}, "a pull within a step, and none"
    assert {g > 1 for _, _, g, _ in rope["gains"]} == {True, False}, "a swing pumped, and one braked"
    track = stored["loop"]["sets"]
    assert {k["figures"]["outcome"] for k in track} == {"through", "falls", "back"}, "every outcome"
    assert {k["run"]["end"] for k in track} == {"through", "landed", "back"}, "every end"
    assert {k["loop"]["body"] for k in track} == set(stored["loop"]["constants"]["BODIES"]), "every body"
    assert {k["loop"]["gap_m"] > 0 for k in track} == {True, False}, "on rails, and on a band"
    phases = {m["phase"] for k in track for _, m in k["moments"]}
    assert phases == {"track", "flight", "landed"}, "every phase"
    assert {k["figures"]["land_deg"] > 180 for k in track if k["figures"]["land_deg"]} == {True, False}, "both halves"
    throws = stored["racket"]["sets"]
    shown = [k["figures"] for k in throws]
    assert {k["throw"]["shape"] for k in throws} == set(stored["racket"]["constants"]["SHAPES"]), "every body"
    assert {k["throw"]["axis"] for k in throws} == {1, 2, 3}, "every axis"
    assert {f["flips"] for f in shown} == {True, False}, "a throw that turns over, and one that does not"
    assert any(f["flips"] and k["throw"]["axis"] == 3 for k, f in zip(throws, shown, strict=True)), "a flat flip"
    assert {k["linear"] > 0 for k in throws} == {True, False}, "a wobble that swings, and one that grows"
    assert {f["catch_deg"] is None for f in shown} == {True, False}, "a catch, and none"
    assert any((f["catch_deg"] or 0) > 180 for f in shown), "a face turned past a half turn"
    flipped = {s[1]["flips"] for k in throws for s in k["states"]}
    assert {0, 1} <= flipped and max(flipped) > 3, "no flip, one, and several"
    slowest = max(f["period_s"] or 0 for f in shown)
    assert slowest / 2 > stored["racket"]["constants"]["MOST_STEPS"] * stored["racket"]["constants"]["STEP_S"]
    rounds = {len({p[2] > 0 for p in k["path"]}) == 1 for k in throws}
    assert rounds == {True, False}, "a path round the flat axis, and one round the long axis"
    assert {len(p) for _, p in stored["racket"]["paths"]} == {12}
    top = stored["tippe"]
    runs = [k["run"] for k in top["sets"]]
    assert {k["outcome"] for k in top["sets"]} == {"over", "part", "up", "lifted"}, "every end of a run"
    assert {k["figures"]["kind"] for k in top["sets"]} == {"stays", "turns", "part"}, "every kind"
    assert {r["half_s"] is None for r in runs} == {True, False}, "a top that lies level, and one that does not"
    assert {k["step_s"] < top["constants"]["STEP_S"] for k in top["sets"]} == {True, False}, "a stiff step, and none"
    rims = sorted(e["figures"]["limit_rad"] for e in top["edges"])
    assert rims[0] == 0.0 and rims[-1] == pytest.approx(3.141592653589793), "both kinds' very edges"
    blocks = stored["blocks"]
    shown = [k["figures"] for k in blocks["sets"]]
    assert {f["outcome"] for f in shown} == {"apart", "pinched", "beyond"}, "every end of a run"
    assert {f["turn_s"] is None for f in shown} == {True, False}, "a heavy block that turns, and one that never does"
    assert {f["hits"] == f["formula_hits"] for f in shown} == {True, False}, "without loss, and with"
    ends = [k["run"]["light_m_s"] for k in blocks["sets"] if k["figures"]["outcome"] == "apart"]
    assert any(abs(e[-1] if isinstance(e, list) else e["values"][-1]) < 1e-12 for e in ends), "a tie: the light at rest"
    assert {lap is None for *_, lap in blocks["laps"]} == {True, False}, "a lap that turns, and none"
    assert {d[2] == d[1] for d in blocks["digits"]} == {True, False}, "doubles right, and wrong"
    rope = stored["capstan"]
    went = {(before, f["moving"]) for k in rope["sets"] for before, f in k["figures"]}
    assert went == {(b, m) for b in ("rest", "out", "in") for m in ("rest", "out", "in")}, "from each, to each"
    enough = [f["enough_turns"] for k in rope["sets"] for _, f in k["figures"]]
    assert None in enough and 0.25 in enough and 10.0 not in enough, "none, a quarter, never past the most"
    held = [k for k in rope["sets"] if k["figures"][0][1]["moving"] == "rest"]
    assert {k["bollard"]["hand_n"] > k["bollard"]["load_n"] for k in held} == {True, False}, "either end the harder"
    assert 0.0 in [row[3] for row in rope["turns_to"]], "a hand that needs no turn"
    plank = stored["girder"]
    planks = [k["plank"] for k in plank["planks"]]
    assert {(p["section"], p["material"]) for p in planks} >= {
        (s, m) for s in ("flat", "edge", "ibeam", "tube") for m in ("spruce", "oak", "steel")
    }, "every section in every material"
    beside = {
        (k["most_moment"][0] > k["figures"]["place_m"]) - (k["most_moment"][0] < k["figures"]["place_m"])
        for k in plank["planks"]
    }
    assert beside == {-1, 0, 1}, "the largest moment under the load, and beside it on either side"
    breaking = [k["break_n"] for k in plank["planks"]]
    assert None in breaking and 0.0 in breaking, "on a support, and broken by its own weight"
    assert {k["figures"]["breaks"] for k in plank["planks"]} == {True, False}, "broken, and holding"
    assert {k["figures"]["within"] for k in plank["planks"]} == {True, False}, "inside the theory, and out"
    coin = stored["runs"]
    cut = [k for k in coin["longest"] if k["n"] > 0 and k["chances"][-1] == 0.0]
    assert cut and any(k["chances"][-1] > 0 for k in coin["longest"]), "a tail cut off, and one to the end"
    assert {k["n"] for k in coin["longest"]} >= {0, 1, 2}, "no toss, one, two"
    met = [k["measures"] for k in coin["measures"]]
    assert {m["start"] > 0 for m in met} == {True, False} and 0 in [m["tosses"] for m in met], "runs here and there"
    assert any(s["standing"]["longer"] == 0.0 for s in coin["standings"]), "a row no thrown one outruns"
    assert any(t["tally"]["rows"] == 0 for t in coin["tallies"]), "no rows"
    assert any(t["seed"] + t["count"] > 2**32 for t in coin["tallies"]), "seeds wrapping round"
    games = stored["parrondo"]
    shown = [k["figures"] for k in games["sets"]]
    assert {k["games"]["pattern"] for k in games["sets"]} == set(games["constants"]["CYCLES"]), "every pattern"
    assert {f["rate"] > 0 for f in shown} == {True, False}, "a pattern that wins, and one that loses"
    assert {f["critical"] is None for f in shown} == {True, False}, "a pattern that stops winning, and none"
    assert {f["critical_rounds"] is None for f in shown} == {True, False}, "after the rounds too"
    assert {f["bad_share"] is None for f in shown} == {True, False}, "game A alone, and with B"
    assert {k["rounds"] for k in games["sets"]} >= {0, 1, 1000}, "no round, one, the most"
    crowds = games["crowds"]
    assert any(c["games"]["pattern"] == "random" for c in crowds) and any(c["rounds"] == 0 for c in crowds)
    assert any(c["seed"] + c["players"] > 2**32 for c in crowds), "seeds wrapping round"
    strips = stored["bimetal"]["strips"]
    shown = [k["figures"] for k in strips]
    assert {f["curvature_per_m"] > 0 for f in shown} == {True, False}, "bent up, and down or straight"
    assert any(f["curvature_per_m"] == 0 and f["radius_m"] is None for f in shown), "two equal metals, straight"
    assert {f["closed"] for f in shown} == {True, False}, "the contact closed, and open"
    switches = [f["switch_c"] for f in shown]
    assert None in switches and any(t is not None and t < 20 for t in switches), "never, and on cooling"
    assert any(abs(k["tip"][2]) > 2 * 3.141592653589793 for k in strips), "a coil curled past a whole turn"
    assert any(k["strip"]["gap_m"] > 0.7246 * k["strip"]["length_m"] for k in strips), "a contact out of reach"
    cloth = stored["tablecloth"]
    shown = [k["figures"] for k in cloth["tables"]]
    assert {(f["rides"], f["falls"]) for f in shown} == {(True, True), (False, True), (False, False)}, "every end"
    phases = {m["phase"] for k in cloth["tables"] for _, m in k["moments"]}
    assert phases == {"cloth", "riding", "table", "rest", "falling", "floor"}, "every phase"
    assert {k["course"]["leave_s"] is None and not k["figures"]["rides"] for k in cloth["tables"]} == {True, False}
    assert {f["lifts_table"] for f in shown} == {True, False}, "a bottle's edge lifted, and none"
    assert {lift for *_, lift in cloth["lifts"]} == {True, False}, "lifted, and not"
    legs = stored["pedal"]
    points = [pt for ls in legs["loads"] for _, pt in ls["points"]]
    assert {pt["current_a"] == 0 for pt in points} == {True, False}, "a current, and none"
    fastest = legs["constants"]["MOST_RPM"]
    assert {n == fastest for ls in legs["loads"] for _, n in ls["cadence_for"]} == {True, False}, "taken, too light"
    assert {r is None for ls in legs["loads"] for _, r in ls["at_volts"]} == {True, False}, "the lamps' 12 V, and none"
    assert {k for _, k in legs["keeps_up"]} == {"labourer", "fit", "cyclist", "nobody"}, "every rider, and nobody"
    played = [f for c in legs["cups"] for _, _, f in c["figures"]]
    assert {f["boil_s"] is None for f in played} == {True, False}, "boiled, and never"
    boils = [b for c in legs["cups"] for _, _, b in c["boils"]]
    assert None in boils and 0.0 in boils, "never, and at once"
    assert 100.0 in [t for c in legs["cups"] for *_, t in c["temperatures"]], "held at the boil"
    assert {m["machine"]["friction_nm"] == 0 for m in legs["machines"]} == {True, False}, "with friction, and without"
    cells = stored["solar"]
    assert {r[0] < 1 for r in cells["w"]} == {True, False}, "W's two starts, below and above 1"
    assert any(r[1] == 0.0 for r in cells["w"]), "W of a number too small for a float"
    pairs = [p for k in cells["cells"] for p in k["volts"]]
    assert {p[1] < -0.4 for p in pairs} == {True, False}, "cells driven past a diode's drop, and not"
    assert {p[1] == 0.0 for p in pairs} == {True, False}, "a dark cell carrying nothing, and the rest"
    points = [r["point"] for r in cells["rows"]]
    assert {p["turns"] for p in points} == {True, False}, "the motor turning, and standing"
    assert {c["bypass_a"] > 0 for p in points for c in p["cells"]} == {True, False}, "a diode carrying, and not"
    assert {c["heat_w"] > 0 for p in points for c in p["cells"]} == {True, False}, "a cell heated, and not"
    assert {r["short"] == 0 for r in cells["rows"]} == {True, False}, "a dark row, and lit ones"
    assert {r[1] > 0 for r in cells["motor"]} == {True, False}, "the motor's line standing, and turning"
    played = [f[4] for f in cells["figures"]]
    assert {f["weakest"] is None for f in played} == {True, False}, "a weakest cell, and none"
    assert {f["irradiance_w_m2"] == 1000.0 for f in played} == {True, False}, "the sun, and the lamp"
    eye = stored["pupil"]
    seen = [f for o in eye["observers"] for _, f in o["looks"]]
    assert {o["observer"]["eyes"] for o in eye["observers"]} == {1, 2}, "one eye lit, and both"
    assert {f["held_back"] > 1 for f in seen} == {True, False}, "lights past the page's darkest, and within it"
    assert {f["light_decades"] > 8 for f in seen} == {True, False}, "past the page's brightest, and within it"
    ages = {o["observer"]["age_years"] for o in eye["observers"]}
    assert {eye["constants"]["YOUNGEST"], eye["constants"]["OLDEST"]} <= ages, "the formula's ends of age"
    assert eye["fluxes"][0][1] == eye["constants"]["SD_LARGEST_MM"], "no light at all: the widest"
    heat = stored["hotspot"]
    lits = [lit for m in heat["mirrors"] for lit in [*m["lamps"], m["sun"]]]
    assert {lit["image"] is None for lit in lits} == {True, False}, "an image in front, and none inside the focus"
    zones = [lit["zone"] for lit in lits if lit["zone"]]
    assert {z[1] is None for z in zones} == {True, False}, "a zone that ends, and one that glows all the way out"
    radii = [
        (rho, m["mirror"]["diameter_m"] / 2)
        for m in heat["mirrors"]
        for lit in m["lamps"]
        for _, rho, _ in lit["hands"]
    ]
    assert {rho == a for rho, a in radii} == {True, False}, "the whole mirror aglow, and a part of it"
    played = [f for m in heat["mirrors"] for *_, f in m["figures"]]
    assert {f["equivalent_m"] is None for f in played} == {True, False}, "the sun, and the lamp"
    assert {f["level"] for f in played} >= {0, 5}, "below the skin's lines, and past all of them"
    assert [level for *_, level in heat["powers"]] == [0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 5], "every line, met and missed"
    cones = stored["conics"]["setups"]
    assert {k["figures"]["kind"] for k in cones} == {"circle", "ellipse", "parabola", "hyperbola"}, "every kind"
    spots = [a for k in cones for _, a in k["at"]]
    assert None in spots, "a beam that points away from the screen"
    assert {a["on_screen"] for a in spots if a} == {True, False}, "spots on the screen, and past its edge"
    shade = stored["triangles"]
    held = [k["figures"] for k in shade["setups"]]
    assert {f["cut_m"] is None for f in held} == {True, False}, "a plane past the light to a corner, and cuts"
    assert {f["behind_lamp"] for f in held} == {True, False}, "a triangle reaching behind the lamp, and not"
    assert {f["past_wall"] for f in held} == {True, False}, "a triangle through the wall, and not"
    assert {f["covers"] for f in held} == {True, False}, "shadows that cover, and ones that miss"
    found = {len(p) for lamp in shade["lamps"] for p in lamp["poses"].values()}
    assert {0, 1, 2, 4} <= found, "no pose, one, two and four"
    assert {row[3] for _, m in shade["maps"] for row in m} == {0, 1, 2, 4}, "every count the map can show"
    assert [f[2]["flipped"] for f in shade["fits"]] == [True, False], "a fit turned over, and a tie kept first"
    assert {len(k["spheres"]) for k in cones} == {1, 2}, "a parabola's one sphere, and two"
    cushion = stored["hover"]
    tables = [t for d in cushion["discs"] for t in d["tables"]]
    assert {t["lifts"] for t in tables} == {True, False}, "floating, and lying on the table"
    played = [f for t in tables for _, f in t["figures"]]
    assert {f["glide_m"] is None for f in played} == {True, False}, "a glide, and a slide"
    assert {f["glide_m"] == 0 for f in played if f["glide_m"] is not None} == {True, False}, "pushed, and not"
    assert {f["film_pa"] > f["exit_pa"] for f in played if f["lifts"]} == {True, False}, "film or rim the larger"
    assert {m["v_m_s"] == 0 for t in tables for *_, m in t["motions"]} == {True, False}, "stopped, and moving"
    assert {f == 0 for *_, f in cushion["feeds"]} == {True, False}, "air coming in, and none"
    globe = stored["terrella"]
    kinds = {fl["kind"] for k in globe["settings"] for fl in k["flights"]}
    assert {"hit", "escaped"} <= kinds, "electrons that strike, and electrons turned away"
    assert {k["figures"]["stormer_latitude_deg"] == 0.0 for k in globe["settings"]} == {True, False}, "all open, or not"
    assert {k["terrella"]["tilt_deg"] for k in globe["settings"]} >= {-45.0, 0.0, 60.0}, "upright, tilted both ways"
    assert any(fl["path"] and fl["kind"] == "hit" for fl in globe["kept"]), "a kept path that ends on the globe"
    assert len(globe["struck"]) == 40, "the page's first 3000 electrons' strikes"
    pole = stored["cartpole"]
    assert {r["run"]["failed"] for r in pole["runs"]} == {"", "fell", "rail", "lost"}, "held, fallen, railed, lost"
    modes = {m for r in pole["runs"] for _, m in r["run"]["modes"]}
    assert modes == {"balance", "energy", "track", "off"}, "every mode of the controller"
    assert {d["holds"] for k in pole["chains"] for d in k["designs"]} == {True, False}, "verdicts both ways"
    assert {d["delay"] for k in pole["chains"] for d in k["designs"]} >= {0, 2, 10}, "latencies of 0, 2, 10 samples"
    assert {p["links"] for p in pole["paths"]} == {2, 3}, "both stored paths"
    dials = stored["sundial"]
    readings = [r for k in dials["dials"] for r in k["readings"]]
    assert {r["shadow_m"] is None for r in readings} == {True, False}, "the Sun down, and up"
    assert {r["summer"] for r in readings} == {True, False}, "summer time, and winter time"
    assert {r["reaches"] for r in readings if r["shadow_m"] is not None} == {True, False}, "shadows short and long"
    assert {r["lead_min"] > 0 for r in readings} == {True, False}, "a clock ahead of the Sun, and behind it"
    assert {m["clock_h"] for m in dials["moments"]} >= {0.0, 24.0}, "midnight, and the clock's last instant"
    assert {c["leap"] for c in dials["calendar"]} == {True, False} and dials["leap_length"] == 366, "leap years"
    grids = stored["hermann"]["grids"]
    assert {(k["grid"]["discs"], k["grid"]["wavy"]) for k in grids} == {(a, b) for a in (0, 1) for b in (0, 1)}
    assert {k["figures"]["darkening"] > 0 for k in grids} == {True, False}, "crossings darker, and brighter"
    assert {k["grid"]["eccentricity_deg"] for k in grids} >= {0.0, 20.0}, "the field at the gaze, and the widest"
    assert any(k["grid"]["line_deg"] == k["grid"]["square_deg"] for k in grids), "lines as wide as the squares"
    assert any("path" in k and "cells" in k for k in grids), "a raster's darkening against the distance"
    tubes = stored["echo"]["tubes"]
    looks = [a["figures"] for k in tubes for a in k["at"]]
    assert {f["cross_arrival_s"] is None for f in looks} == {True, False}, "below the cut-off, and above it"
    assert {k["tube"]["diameter_m"] for k in tubes} >= {0.05, 0.6}, "the narrowest tube and the widest"
    assert {f[1] for f in stored["echo"]["fades"]} >= {0.0, 1.0} and any(0 < f[1] < 1 for f in stored["echo"]["fades"])
    assert {k["call"] for k in stored["echo"]["traces"]} == {"clap", "shout", "whistle"}, "every call"
    assert {k["place"] for k in stored["echo"]["traces"]} == {"rim", "middle"}, "at the rim, and in the middle"
    assert any(not k["sweeps"]["clap"] or k["sweeps"]["clap"][-1]["level"] == 0 for k in tubes), "parts faded out"
    discs = stored["superconductor"]
    shown = [k["figures"] for k in discs["setups"]]
    assert {(k["setup"]["side"], k["figures"]["holds"]) for k in discs["setups"]} == {
        ("above", True),
        ("above", False),
        ("below", True),
        ("below", False),
    }, "floating and hanging, held, and warmed or too heavy to hang"
    assert {f["superconducting"] for f in shown} == {True, False}, "below 93 K, and at or past it"
    assert {b[-1] is None for b in discs["balances"]} == {True, False}, "balances found, and none"
    assert {f[-1] for f in discs["falls"]} >= {0.0, discs["constants"]["DROP_M"]}, "landed, and fallen out of sight"
    assert 0.0 in {b[-1] for b in discs["bounces"]}, "a bounce from rest"
    birds = stored["bird"]["airs"]
    assert {k["figures"]["works"] for k in birds} == {True, False}, "a bird that dips, and one that stands still"
    assert any(k["cooling_s"] is None for k in birds), "saturated air, where nothing evaporates"
    assert {m["dipping"] for k in birds for m in k["moments"]} == {True, False}, "rising, and tipped"
    assert any(t > k["figures"]["interval_s"] for k in birds if k["figures"]["works"] for t in stored["bird"]["times"])
    assert {m is None for _, m in stored["bird"]["measured"]} == {True, False}, "inside the measured, and outside"
    coins = stored["coins"]
    assert {t["throw"]["up_m_s"] > 0 for t in coins["throws"]} == {True, False}, "coins lifted, and coins pressed"
    sweeps = {k["sorter"]["sweep_m_s"] for k in coins["sorters"]}
    assert {coins["constants"]["SWEEP_MIN_M_S"], coins["constants"]["SWEEP_MAX_M_S"]} <= sweeps, "both ends"
    assert any(c["magnetic"] and c["speed_m_s"] is None for c in coins["sorters"][0]["figures"]["coins"]), "steel"
    assert any(z == -coins["constants"]["DROP_M"] for p in coins["places"] for _, _, z in p["at"]), "landed"
    assert 0.0 in {x for x, _ in coins["areas"]}, "G from naught"
    from staunlabor.domain.experiments import eddy_sorter as eddy

    for name, v in coins["caught"]:
        with pytest.raises(ValueError, match="keeps up"):
            eddy.throw(eddy.metal(name), v)
    whirls = stored["tornado"]
    shown = [k["figures"] for k in whirls["whirls"]]
    assert {f["law_m"] > f["plain_m"] for f in shown} == {True, False}, "a whirl, and a swirl too weak for one"
    assert {f["in_fit"] for f in shown} == {True, False}, "inside the measurements, and outside"
    assert {a for a, *_ in whirls["angles"]} >= {0.0, 70.0} and 0.0 in {f[1] for f in whirls["stars"]}, "both ends"
    assert {r <= whirls["constants"]["CORE_M"] for r in whirls["radii"]} == {True, False}, "in the core, and outside"
    assert any(q == 250.0 for q, *_ in whirls["fires"]), "the NRC's worked example"
    digits = stored["pi"]
    assert any(s is None for s in (d["strings"] for d in digits["dates"])), "a day the calendar does not have"
    assert {len(s["borders"]) > 0 for s in digits["strings"]} == {True, False}, "strings with borders and without"
    assert 0.0 in digits["chances"][0] and digits["chances"][-1][-1] < 0.5, "nothing searched yet, and a long string"
    waltzes = stored["mozart"]
    assert {r["seed"] for r in waltzes["runs"]} >= {0, 2**32 - 1}, "waltzes from seeds at both ends of the 32 bits"
    assert {r["count"] for r in waltzes["runs"]} >= {1, 8, 16}, "a throw, a first part, a whole waltz"
    assert any(t["seed"] + t["waltzes"] > 2**32 for t in waltzes["tallies"]), "a tally past 2³² − 1"
    assert {c["different"] for c in waltzes["columns"]} == {1, 2, 11}, "columns of one, two and eleven bars"
    assert len(waltzes["bars"]) == 176, "every bar of the score"
    rockets = [k["figures"] for k in stored["rocket"]["rockets"]]
    assert {f["drains"] for f in rockets} == {True, False}, "the water out, and the air spent first"
    assert any(f["water_kg"] == 0 and f["apogee_m"] > 0 for f in rockets), "the air pulse alone"
    assert any(f["launch_m_s2"] is None and f["apogee_m"] == 0 for f in rockets), "a rocket that never lifts"
    assert any(f["launch_m_s2"] is None and f["apogee_m"] > 0 for f in rockets), "one that lifts late"
    assert any(f["pulse_s"] > 0 for f in rockets) and any(f["landing_m_s"] > 0 for f in rockets), "a pulse, a fall"
    floats = {c["hover"]["state"] for c in stored["levitation"]}
    assert floats == {"hovers", "lands", "slides"}, "a top that hovers, one that lands, one that slides off"
    spheres = stored["sphere"]
    assert any(c["run"]["final_angle_deg"] > 70 for c in spheres)
    assert any(c["drive"]["sweep_s"] == 0 and c["run"]["highest_angle_deg"] < 25 for c in spheres)
    assert any(c["sphere"]["ball"] == "hollow" for c in spheres)
    assert any(c["drive"]["path"] == "line" for c in spheres)
    assert any(c["run"]["left_the_wall"] for c in spheres)
    coils = stored["coil"]
    assert any(c["run"]["tops"] > 0 and c["exhibit"]["coil"]["turns"] == 1600 for c in coils)
    rules = [c["visitor"] for c in coils if c["visitor"] and c["visitor"]["kind"] == "rule"]
    assert any(r["reversed"] for r in rules)
    assert {0.03, -0.02} <= {r["late_s"] for r in rules}
    assert any(c["exhibit"]["idle"] == "open" for c in coils)
    assert any(c["visitor"] is None for c in coils)
    assert any(c["visitor"] and c["visitor"]["kind"] == "scripted" for c in coils)
    gains = [p["gain_j"] for p in stored["timing"]["points"]]
    assert gains[-1] < 0 < max(gains)
    assert {p["m"] for p in stored["jacobi"]} >= {0.0, 1.0}, "both ends of the parameter"
    assert any(p["t"] > 4 * p["period_s"] for p in stored["pendulum_angles"]), "an instant many periods in"
    assert any(p["amplitude_deg"] == 0 for p in stored["pendulum_angles"]), "a pendulum let go at rest"
    assert any(c.get("damping_per_s", 0) > 0 for c in stored["swing"]), "a damped swing"
    assert any(c["spread_deg"] > 30 for c in stored["wave"]), "a row that comes back apart"
    phases = {c["h"][p]["phase_deg"] for c in stored["harmonograph"] for p in ("pen", "board")}
    assert any(180 < p < 360 for p in phases), "a pendulum started on its way back"
    assert any(c["figures"]["pen_fades_s"] is None for c in stored["harmonograph"]), "an undamped pair"
    rolls = {c["name"]: c["run"] for c in stored["cone"]}
    assert any(r["stopped_at_s"] is not None and r["final_x_m"] > 0 for r in rolls.values()), "up to the top"
    assert any(r["stopped_at_s"] is not None and r["final_x_m"] == 0 for r in rolls.values()), "down to the bottom"
    assert any(r["stopped_at_s"] is None for r in rolls.values()), "a cone that stays where it is laid"
    surfaces = [s for c in stored["parabola_surfaces"] for s in c["surfaces"]]
    assert any(s["dry_radius_m"] > 0 for s in surfaces), "a dry middle"
    assert any(s["spills"] for s in surfaces), "water spilling"
    assert any(s["focus_m"] is None for s in surfaces), "water at rest"
    assert any(c["vessel_rate"] == 0 for c in stored["parabola_spins"]), "water spinning down"
    assert {c["start"] for c in stored["coupled"]} == {"one", "together", "against"}, "every start"
    assert any(c["beat_s"] is None for c in stored["coupled"]), "no spring"
    assert any(c["cp"]["damping_per_s"] > 0 for c in stored["coupled"]), "a damped pair"
    kinds = {e[1] for c in stored["peg"] for e in c["run"]["events"]}
    assert kinds == {"caught", "released", "slack", "taut", "over_the_top", "wound"}, "every switch of the peg's string"
    assert any(c["w"]["loss"] == 0 for c in stored["maxwell"]), "a wheel that climbs all the way back"
    assert any(c["samples"] > 100 for c in stored["maxwell"]), "a jerk sampled inside"
    assert any(c["dp"]["damping_per_s"] > 0 for c in stored["chaos"]), "a damped double pendulum"
    assert {c["regime"] for c in stored["waterwheel"]} == {"still", "steady", "chaotic"}, "every regime of the wheel"
    chains = stored["lasso"]
    assert {b["lasso"]["gravity_m_s2"] > 0 for b in chains["builds"]} == {True, False}, "hanging, and weightless"
    assert all(b["run"]["landed_s"] is None for b in chains["builds"]), "thrown loops still in the air"
    assert chains["flight"]["run"]["landed_s"] is not None, "a thrown loop that reaches the floor"
