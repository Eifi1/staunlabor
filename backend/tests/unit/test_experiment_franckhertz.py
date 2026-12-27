"""Atoms take whole portions only: the engine against what its page states.

Every figure in the page's sentences is asserted here: the share that arrives before and after 4.9 volts, the drops at
every whole portion, the light's wave, the bounce that costs nearly nothing, neon's two layers, what the measurements
found; the queue in closed form against the electrons drawn one by one; the refusals; and the checks' words.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import franck_hertz as engine

pytestmark = pytest.mark.unit

PAGE = engine.Tube()
#: Read in the sources, stated in the prose.
#: Franck and Hertz 1914: their maxima lie 4.8 to 5.0 V apart; mercury's line, nm.
APART_V = (4.8, 5.0)
LINE_NM = 253.6
#: Rapior and others 2006: mercury's three steps, eV; the distances of the dips, V; the mean ways by temperature, mm.
MERCURY_EV = (4.67, 4.89, 5.46)
DIPS_V = {"4th to 5th": 4.78, "11th to 12th": 5.03}
WAYS_MM = {145: 0.097, 160: 0.052, 175: 0.041, 190: 0.022}
#: The same paper, §V: the mean way in its neon tube, of 6 mm, from the glow and from the dips' slope, mm.
NEON_WAYS_MM = (0.17, 0.18)
#: Wikipedia, "Franck–Hertz experiment": neon's step and the one it stops at first, eV.
NEON_EV = (18.7, 16.6)
#: Mercury's standard atomic weight and the electron's mass, u.
MERCURY_U, ELECTRON_U = 200.59, 5.48579909e-4


def percent(tube: engine.Tube) -> str:
    return f"{100 * engine.share(tube):.0f}"


def test_the_share_falls_from_69_to_4_percent_past_the_first_portion():
    assert percent(replace(PAGE, volts=4.9)) == "69"
    assert percent(replace(PAGE, volts=5.0)) == "4"
    assert percent(replace(PAGE, volts=6.0)) == "0"
    assert engine.share(replace(PAGE, volts=9.7)) > 0.68
    # It rises all the way up to there.
    rising = [engine.share(replace(PAGE, volts=tenth / 10)) for tenth in range(15, 50)]
    assert all(low < high for low, high in pairwise(rising))


def test_it_drops_at_every_whole_portion_and_never_in_an_empty_tube():
    assert engine.drops(PAGE) == [4.9, 9.8, 14.7, 19.6, 24.5, 29.4, 34.3, 39.2]
    assert engine.drops(engine.Tube(gas="neon")) == [18.7, 37.4]
    # The way measured in neon, over three times the page's, moves neither of its drops.
    for way_mm in NEON_WAYS_MM:
        assert way_mm > 3 * PAGE.way_mm
        assert engine.drops(engine.Tube(gas="neon", way_mm=way_mm)) == [18.7, 37.4]
    assert engine.drops(engine.Tube(gas="empty")) == []
    assert all(engine.share(engine.Tube("empty", volts)) == 1 for volts in (1.6, 5.0, 40.0))
    assert engine.share(engine.Tube("empty", 1.5)) == 0
    assert APART_V[0] < 4.9 < APART_V[1]


def test_without_an_opposing_voltage_nothing_would_drop():
    # What the slider's hint says: only the energy left tells the electrons apart. The least it can be set to shows less.
    after = replace(PAGE, volts=5.6)
    assert engine.share(replace(after, hold_v=0.5)) > 0.2
    assert engine.share(after) < 0.001


def test_the_distance_stays_as_long_as_the_way_to_a_hit_is_short():
    for way_mm in WAYS_MM.values():
        found = engine.drops(replace(PAGE, way_mm=way_mm))
        assert found == engine.drops(PAGE)
    assert min(WAYS_MM.values()) < PAGE.way_mm < max(WAYS_MM.values())
    assert DIPS_V["4th to 5th"] < 4.9 < DIPS_V["11th to 12th"]
    assert MERCURY_EV[0] < 4.9 < MERCURY_EV[2] and f"{MERCURY_EV[1]:.1f}" == "4.9"


def test_a_portion_of_4_9_ev_is_light_of_253_nm_and_neon_glows_orange():
    mercury, neon = (engine.figures(engine.Tube(gas, 20.0), engine.SEED) for gas in ("mercury", "neon"))
    assert mercury.wave_nm is not None and neon.wave_nm is not None
    assert f"{mercury.wave_nm:.1f}" == "253.0"
    # The difference to the line comes from 4.9 being rounded.
    wave_4_85, wave_4_95 = (mercury.wave_nm * 4.9 / ev for ev in (4.85, 4.95))
    assert wave_4_95 < LINE_NM < wave_4_85
    assert engine.LIGHT_EV["neon"] == pytest.approx(NEON_EV[0] - NEON_EV[1])
    assert 585 < neon.wave_nm < 620


def test_a_bounce_costs_one_part_in_180_000():
    assert round(MERCURY_U / ELECTRON_U, -3) == 366_000
    assert round(MERCURY_U / (2 * ELECTRON_U), -4) == 180_000
    # A table-tennis ball of 2.7 g and a thing as many times as heavy: a small car, a tonne.
    assert 900 < 0.0027 * MERCURY_U / ELECTRON_U < 1100


def test_at_37_4_volts_neon_glows_midway_and_at_the_mesh():
    at = engine.figures(engine.Tube("neon", 37.4), engine.SEED)
    assert at.first_mm == pytest.approx(3.5) and at.portions == 2 and at.left_ev == pytest.approx(0, abs=1e-9)
    glow = engine.figures(engine.Tube("neon", 38.5), engine.SEED).glow
    lit = [i for i, hits in enumerate(glow) if hits > 0.1]
    # Slices of a tenth of a millimetre: about the middle, and the last ones.
    assert all(33 <= i <= 37 or i >= 67 for i in lit) and min(lit) < 38 and max(lit) == 69


@pytest.mark.parametrize(
    "tube",
    [
        engine.Tube(volts=4.95),
        engine.Tube(volts=20.0),
        engine.Tube("mercury", 40.0, 0.5, 1.0),
        engine.Tube("mercury", 31.0, 3.0, 0.4),
        engine.Tube("neon", 40.0, 1.5, 0.3),
    ],
)
def test_the_electrons_drawn_one_by_one_give_the_share_and_the_glow_worked_out(tube):
    count = 20_000
    drawn = engine.flights(tube, 7, count)
    worked = engine.figures(tube, engine.SEED)
    arrived = sum(flight.arrives for flight in drawn) / count
    assert arrived == pytest.approx(worked.share, abs=4 * math.sqrt(0.25 / count))
    assert sum(len(flight.hits_mm) for flight in drawn) / count == pytest.approx(sum(worked.glow), abs=0.05)
    for flight in drawn[:200]:
        assert flight.hits_mm == sorted(flight.hits_mm) and all(0 < at < engine.GAP_MM for at in flight.hits_mm)
        step = engine.STEPS_EV[tube.gas]
        # No one pays before the energy is there.
        assert all(tube.volts * at / engine.GAP_MM >= (k + 1) * step for k, at in enumerate(flight.hits_mm))


def test_the_portions_owed_are_a_share_of_all_electrons():
    for tube in (engine.Tube(volts=40.0), engine.Tube("mercury", 40.0, 1.5, 1.0)):
        owed = engine.waiting(tube, tube.volts)
        assert sum(owed) == pytest.approx(1) and min(owed) >= 0 and len(owed) == 9


def test_two_hundred_are_counted_and_the_same_seed_counts_the_same():
    tube = replace(PAGE, volts=8.0)
    first = engine.figures(tube, engine.SEED)
    assert first == engine.figures(tube, engine.SEED)
    assert abs(first.arrived - engine.COUNTED * first.share) < 4 * math.sqrt(50)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"gas": "argon"}, "one of mercury, neon, empty"),
        ({"volts": 41.0}, "0 to 40 V"),
        ({"volts": math.nan}, "0 to 40 V"),
        ({"hold_v": 0.0}, "0.5 to 3 V"),
        ({"way_mm": 0.0}, "0.02 to 1 mm"),
    ],
)
def test_a_tube_outside_the_sliders_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Tube(**change)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("franckhertz")}
    assert list(found) == ["first", "spacing", "light", "speed", "neon", "share"]
    assert f"{found['first'].measured:.1f}" == "4.9"
    assert f"{found['spacing'].expected:.2f}" == "4.89" and f"{found['spacing'].measured:.2f}" == "4.90"
    assert found["light"].expected == LINE_NM and f"{found['light'].measured:.1f}" == "253.0"
    assert f"{found['speed'].measured / 1e6:.3f}" == "1.313"
    assert f"{found['neon'].measured:.1f}" == "3.5"
    assert f"{100 * found['share'].expected:.1f}" == "25.9"
    # The step by hand: the way a portion is due over, and who has not paid it by then.
    assert f"{2.0 / 6.9 * 7:.2f}" == "2.03"
    assert f"{100 * math.exp(-(2.0 / 6.9 * 7) / 0.5):.1f}" == "1.7"
