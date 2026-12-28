"""The standing wave in the river: the engine against the numbers its page states and against the sources' formulas.

Every figure in the page's sentences is asserted here: where the wave stands and how fast and deep the water is there; what brings it back; the
levels between which it holds; its height near either end of them; its power; the Froude numbers; the refusals; the check cases.
"""

from __future__ import annotations

import json
import math
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.river_wave import (
    FIRST_M,
    LAST_M,
    RAMP_LONG_M,
    STEP_S,
    G,
    Setup,
    drift,
    figures,
    moment,
    water,
)

pytestmark = pytest.mark.unit

RIVER = Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/riverwave"
#: How high the Eisbach's wave is, m: Wikipedia in German ("etwa halbmeterhohe") and in English ("about one metre high").
EISBACH_M = (0.5, 1.0)
#: P. Rutschmann in D. Dietsche, "Surfbare Wechselsprünge", TEC21, 31.12.2014: "Im Bereich von 1.7 bis 4.5 ergibt sich wohl die beste Welle."
BEST_FROUDE = (1.7, 4.5)
RIVERS = [Setup(q, level, ramp) for q in (1.5, 2.0, 3.0) for level in (1.0, 1.5, 2.0, 3.0) for ramp in (0.6, 0.8, 1.2)]


def cm(metres: float | None) -> int:
    assert metres is not None
    return round(100 * metres)


def test_at_the_start_the_wave_stands_three_metres_down_on_water_like_the_eisbachs():
    f = figures(RIVER)
    assert f.stands_m == pytest.approx(3.0, abs=0.05)
    at = moment(RIVER, f.stands_m)
    assert (round(at.water_m_s, 1), cm(at.thin_m), cm(at.deep_m)) == (5.1, 39, 125)
    assert at.wave_m_s == pytest.approx(at.water_m_s)
    assert round(at.deep_m / at.thin_m, 1) == 3.2
    assert round(f.froude, 1) == 2.6
    assert BEST_FROUDE[0] < f.froude < BEST_FROUDE[1]
    # "about 5 meters per second" and "sometimes only 40 cm deep" are two square metres a second.
    assert RIVER.flow_m2_s == pytest.approx(5.0 * 0.40)


def test_below_its_place_the_wave_is_faster_than_the_water_and_above_it_slower():
    foot = moment(RIVER, RAMP_LONG_M)
    assert (round(foot.wave_m_s, 1), round(foot.water_m_s, 1)) == (6.1, 5.5)
    high = moment(RIVER, 1.0)
    assert high.wave_m_s < high.water_m_s
    assert high.deep_m < moment(RIVER, 3.0).deep_m < foot.deep_m == pytest.approx(RIVER.level_m)
    place = figures(RIVER).stands_m
    for start in (FIRST_M, 1.0, 5.0, LAST_M):
        assert drift(RIVER, start, 60) == pytest.approx(place, abs=1e-6)


def test_where_it_stands_there_is_one_place_only():
    for s in RIVERS:
        gains = [moment(s, x).wave_m_s - moment(s, x).water_m_s for x in (FIRST_M + 0.05 * i for i in range(80))]
        assert sum((a < 0) != (b < 0) for a, b in pairwise(gains)) <= 1


def test_it_holds_only_while_the_river_below_is_133_to_185_centimetres_deep():
    f = figures(RIVER)
    assert (cm(f.lowest_m), cm(f.highest_m)) == (133, 185)
    # The page names the levels rounded inwards: at both of them the wave stands.
    assert (math.ceil(100 * f.lowest_m), math.floor(100 * f.highest_m)) == (133, 185)
    for level in (1.33, 1.85):
        assert figures(Setup(level_m=level)).stands_m is not None
    shallow, deep = Setup(level_m=1.32), Setup(level_m=1.86)
    for s in (shallow, deep):
        assert figures(s).stands_m is None
        assert figures(s).step_m is figures(s).froude is figures(s).power_kw_m is None
    assert drift(shallow, 3.0, 600) == LAST_M
    assert drift(deep, 3.0, 600) == FIRST_M


def test_everywhere_the_levels_decide_whether_it_stands_and_where_it_ends():
    for s in RIVERS:
        f = figures(s)
        assert f.lowest_m < f.highest_m
        assert (f.stands_m is not None) == (f.lowest_m <= s.level_m < f.highest_m)
        if f.stands_m is None:
            assert drift(s, 4.0, 600) == (LAST_M if s.level_m < f.lowest_m else FIRST_M)


def test_the_shallower_the_river_below_the_higher_the_wave():
    assert cm(figures(Setup(level_m=1.80)).step_m) == 47
    assert cm(figures(Setup(level_m=1.35)).step_m) == 96
    steps = [figures(Setup(level_m=1.33 + 0.02 * i)).step_m for i in range(27)]
    assert steps == sorted(steps, reverse=True)


def test_its_power_is_what_the_river_lacks_behind_it():
    f = figures(RIVER)
    assert round(f.power_kw_m, 1) == 6.3
    at = moment(RIVER, f.stands_m)
    head = [h + (2.0 / h) ** 2 / (2 * G) for h in (at.thin_m, at.deep_m)]
    assert f.power_kw_m == pytest.approx(G * 2.0 * (head[0] - head[1]))


def test_the_sills_end_is_critical_and_a_step_of_no_height_runs_like_a_shallow_wave():
    critical = (2.0**2 / G) ** (1 / 3)
    sill = water(RIVER, 3.0, -1.0)
    assert (cm(sill.depth_m), sill.fallen_m) == (74, 0.0)
    assert sill.depth_m == pytest.approx(critical)
    assert sill.speed_m_s == pytest.approx(math.sqrt(G * critical))
    # Bélanger's equation at the place where it stands, and the energy along the ramp.
    at = moment(RIVER, figures(RIVER).stands_m)
    froude = at.water_m_s / math.sqrt(G * at.thin_m)
    assert at.deep_m / at.thin_m == pytest.approx((math.sqrt(1 + 8 * froude**2) - 1) / 2)
    for x in (0.5, 2.0, 4.0):
        w = water(RIVER, 5.0, x)
        assert w.depth_m + w.speed_m_s**2 / (2 * G) - w.fallen_m == pytest.approx(1.5 * critical)
    # Mass and momentum across a moving step, by hand.
    m = moment(RIVER, 5.0)
    behind = m.wave_m_s * m.thin_m / m.deep_m
    gained = m.thin_m * m.wave_m_s * (m.wave_m_s - behind)
    assert gained == pytest.approx(G * (m.deep_m**2 - m.thin_m**2) / 2)


def test_the_river_is_thin_before_the_wave_and_deep_behind_it():
    before, behind = water(RIVER, 3.0, 2.99), water(RIVER, 3.0, 3.01)
    assert before.depth_m < 0.4 < 1.2 < behind.depth_m
    assert before.speed_m_s * before.depth_m == pytest.approx(behind.speed_m_s * behind.depth_m)
    assert water(RIVER, 3.0, 9.0).fallen_m == RIVER.ramp_m
    # Over the sill it streams everywhere, and the sill with it.
    drowned = Setup(level_m=2.5)
    assert water(drowned, FIRST_M, -1.0).depth_m > water(RIVER, 3.0, -1.0).depth_m


def test_the_way_is_stepped_finely_enough():
    """Against steps ten times shorter, from below the ramp and from its top."""
    for start in (5.0, FIRST_M):
        x, dt = start, STEP_S / 10
        for _ in range(round(2 / dt)):
            at = moment(RIVER, x)
            x -= (at.wave_m_s - at.water_m_s) * dt
        assert drift(RIVER, start, 2.0) == pytest.approx(x, abs=5e-3)
    assert drift(RIVER, 5.0, 0.0) == 5.0


def test_the_eisbach_case_tells_its_steps_as_the_page_does():
    critical = (2.0**2 / G) ** (1 / 3)
    foot = moment(RIVER, RAMP_LONG_M)
    assert (round(critical, 3), round(1.5 * critical, 3), round(1.5 * critical + 0.8, 3)) == (0.742, 1.112, 1.912)
    assert (round(foot.thin_m, 3), round(2 / foot.thin_m, 2)) == (0.363, 5.51)
    above, below = 1.5 * critical + 0.8, 1.5 + 2.0**2 / (2 * G * 1.5**2)
    assert (round(above, 4), round(below, 4), round(above - below, 4)) == (1.9124, 1.5906, 0.3218)
    assert round(2 * G * (above - below), 2) == 6.31


@pytest.mark.parametrize(
    "wrong",
    [
        {"flow_m2_s": 1.4},
        {"flow_m2_s": 3.1},
        {"level_m": 0.9},
        {"level_m": 3.1},
        {"ramp_m": 0.5},
        {"ramp_m": 1.3},
        {"level_m": math.nan},
    ],
)
def test_it_refuses_a_river_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


def test_it_refuses_a_wave_out_of_reach_and_a_time_out_of_bounds():
    for x in (0.0, 8.1, math.nan):
        with pytest.raises(ValueError, match="upper end"):
            moment(RIVER, x)
        with pytest.raises(ValueError, match="upper end"):
            water(RIVER, x, 1.0)
    for seconds in (-1.0, 601.0, math.nan):
        with pytest.raises(ValueError, match="naught to 600"):
            drift(RIVER, 5.0, seconds)


def test_the_check_cases_hold_and_read_as_the_page_says():
    found = {r.key: r for r in results("riverwave")}
    assert list(found) == ["eisbach", "ratio", "surge", "lowest", "foot", "power"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["foot", "power"]
    assert round(found["eisbach"].measured, 2) == 0.84
    assert found["eisbach"].expected == sum(EISBACH_M) / 2 == 0.75
    # The tolerance reaches just as far as the two articles.
    reach = found["eisbach"].tolerance * found["eisbach"].expected
    assert (0.75 - reach, 0.75 + reach) == pytest.approx(EISBACH_M)
    assert round(found["ratio"].measured, 2) == 3.07
    assert [round(found[key].measured, 2) for key in ("surge", "lowest", "foot", "power")] == [6.15, 1.33, 5.51, 6.31]
    assert [round(found[key].setting["level_m"], 2) for key in ("eisbach", "ratio")] == [1.52, 1.53]
    s = Setup(level_m=found["ratio"].setting["level_m"])
    at = moment(s, figures(s).stands_m)
    assert (round(at.deep_m, 2), round(at.thin_m, 2), round(figures(s).froude, 2)) == (1.24, 0.40, 2.5)
    # "Set it up" puts the wave where it stands, or where the case reads it.
    for key in ("eisbach", "ratio", "power"):
        setting = found[key].setting
        assert setting["front_m"] == pytest.approx(figures(Setup(level_m=setting["level_m"])).stands_m, abs=1e-6)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_eisbach_case_names_the_middle_it_compares_with(code):
    told = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["checks"]["cases"]
    case = {key: text.replace("\u00a0", " ").replace(",", ".") for key, text in told["riverwave"]["eisbach"].items()}
    assert "0.75 m" in case["why"] and "0.84 m" in case["reads"]
