"""The engine still answers what the experiments' browser simulations are held to.

The exhibits' time loops run in the browser
(`frontend/src/features/experiments/simulate/`), ported from
`domain/experiments/`. `simulate.test.ts` holds the ports to `engine-cases.json`;
this file holds `engine-cases.json` to the engine. Without it a change to the
physics here would leave the browser drawing the old model with every test
green — the port's test would still pass against a file nobody rewrote. So a
change to an exhibit's module fails here until the file is written again
(`scripts/write-experiments-cases.py`), and then fails in the frontend until
the port follows.
"""

from __future__ import annotations

import json
from typing import Any

import pytest

from tests.unit.written_files import differences, load_script

pytestmark = pytest.mark.unit


@pytest.fixture(scope="module")
def writer() -> Any:
    return load_script("write-experiments-cases.py")


@pytest.fixture(scope="module")
def stored(writer: Any) -> Any:
    return json.loads(writer.TARGET.read_text(encoding="utf-8"))


def test_the_browser_s_cases_are_what_the_engine_answers(writer: Any, stored: Any):
    fresh = json.loads(writer.serialised())
    found = differences(stored, fresh)
    assert not found, (
        "engine-cases.json is not what the engine answers; run "
        "`cd backend && uv run python ../scripts/write-experiments-cases.py`, then make the port agree:\n"
        + "\n".join(found[:20])
    )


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
    tones = [t for k in stored["rubens"]["tubes"] for t in k["tones"]]
    assert {t["figures"]["tall_at_nodes"] for t in tones} == {True, False, None}, "at the nodes, turned over, air"
    assert {t["figures"]["gulping"] for t in tones} == {True, False, None}, "gas drawn back in, and not"
    flows = stored["rubens"]["flows"]
    assert min(flows) < 1 < max(flows) and 1.0 in stored["rubens"]["ratios"], "a dip, a turn, the root's corner"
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
