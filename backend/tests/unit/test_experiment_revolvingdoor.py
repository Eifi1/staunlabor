"""The swing door and the revolving door: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: one person's air through both doors in a tight house and with a stairwell open at the top; the
doors in a crowd; a door that stands open; slow and fast turning; the kilowatts; the model beside Schutrum's measurement; what the film shows; the
refusals; the check cases.
"""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import revolving_door as e
from staunlabor.domain.experiments.revolving_door import Setup, figures, film

pytestmark = pytest.mark.unit

TIGHT = Setup(shaft_m=0.0)
#: Karlsson 2013, §4.2.5: what a modern door leaks through its seals at 75 Pa, L/s.
LEAK_LS = (20, 23)
#: Kiel and Wilson 1989, abstract: from this difference of temperature on (K) the swinging leaf's own pumping counts no longer.
PUMPING_K = (3, 5)
#: Wikipedia, "Revolving door", §History: Bockhacker's German patent and Van Kannel's in the United States.
PATENTS = (1881, 1888)
#: The poster "Resolve to revolve" of the Massachusetts Institute of Technology: so many times more air through swing doors.
POSTER = 8
#: Karlsson 2013, §4.3.2: the wind outside and the moving air inside (m/s) in Schutrum's measurement.
MEASURED_WIND = (0.9, 0.18)
#: Karlsson 2013, §4.2.3, on L. Du: the year and the scale of the model whose exchange did not depend on the temperatures.
DU = (2009, 10)
#: "eight times" as the seven texts have it.
EIGHT = {
    "de-CH": "achtmal",
    "en": "eight times",
    "es": "ocho veces",
    "fr": "huit fois",
    "it": "otto volte",
    "hu": "nyolcszor",
    "zh": "八倍",
}
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/revolvingdoor"


def test_with_an_opening_twenty_metres_up_a_swing_door_costs_six_times_as_much() -> None:
    page = figures(Setup())
    assert page.swing_m3 == pytest.approx(12.4, abs=0.05)
    assert page.revolving_m3 == pytest.approx(2.0, abs=0.05)
    assert page.swing_m3 / page.revolving_m3 == pytest.approx(6.1, abs=0.05)
    assert page.swing_kw == pytest.approx(26.8, abs=0.05)
    assert page.revolving_kw == pytest.approx(4.4, abs=0.05)
    # The neutral level lies above the door: cold air comes in through all of it.
    assert page.neutral_m == pytest.approx(2.4, abs=0.05)


def test_in_a_tight_house_the_two_are_close_and_a_quick_leaf_is_as_good() -> None:
    page = figures(TIGHT)
    assert page.swing_m3 == pytest.approx(2.8, abs=0.05)
    assert page.revolving_m3 == pytest.approx(2.0, abs=0.05)
    assert page.neutral_m == 1.0
    assert (page.swing_kw, page.revolving_kw) == (pytest.approx(6.1, abs=0.05), pytest.approx(4.4, abs=0.05))
    quick = figures(replace(TIGHT, hold_s=0.0))
    assert quick.swing_m3 == pytest.approx(2.0, abs=0.05)
    assert quick.swing_m3 < quick.revolving_m3


def test_a_door_that_stands_open_lets_in_a_small_room_a_minute() -> None:
    # 25 m³: a room of 10 m², 2.5 m high; with the stairwell open three and a half times as much.
    tight, tall = figures(TIGHT).open_m3_s, figures(Setup()).open_m3_s
    assert 60 * tight == pytest.approx(25, abs=0.5)
    assert 60 * tall == pytest.approx(89, abs=0.5)
    assert tall / tight == pytest.approx(3.5, abs=0.05)
    # Held for 20 s for each of five people a minute it never closes.
    held = figures(replace(TIGHT, hold_s=20.0))
    assert held.swing_m3_min == pytest.approx(60 * tight)


def test_a_crowd_shares_the_turn_and_the_open_door() -> None:
    crowd = figures(replace(TIGHT, people_min=20.0))
    assert crowd.revolving_m3_min / 20 == pytest.approx(1.0, abs=0.05)
    assert crowd.swing_m3_min == pytest.approx(60 * crowd.open_m3_s)
    assert crowd.capacity_min == 20
    # Up to ten a minute the door makes half a turn for each; beyond that it turns all the time.
    ten = figures(replace(TIGHT, people_min=10.0))
    assert ten.revolving_m3_min == pytest.approx(crowd.revolving_m3_min)


def test_turning_slowly_carries_nearly_everything_and_turning_fast_little() -> None:
    drum = math.pi * e.DRUM_M**2 / 4 * e.DOOR_M
    assert drum == pytest.approx(6.9, abs=0.05)
    slow, page, fast = (figures(Setup(rpm=rpm)) for rpm in (2.0, 5.0, 10.0))
    assert [100 * f.share for f in (slow, page, fast)] == pytest.approx([93, 59, 32], abs=0.5)
    assert [f.revolving_m3 for f in (slow, page, fast)] == pytest.approx([3.2, 2.0, 1.1], abs=0.05)
    # Half a drum of air is the most that one person's half turn can carry.
    assert slow.revolving_m3 < drum / 2 == pytest.approx(3.5, abs=0.05)


def test_the_colder_it_is_the_more_air_and_the_more_heat_for_each() -> None:
    cold = figures(Setup(outside_c=-10.0))
    assert cold.swing_kw == pytest.approx(51.5, abs=0.1)
    assert cold.revolving_kw == pytest.approx(7.9, abs=0.05)
    # Three halves of the difference, but not quite twice the heat.
    assert cold.swing_kw / figures(Setup()).swing_kw == pytest.approx(1.92, abs=0.01)


def test_the_model_beside_schutrums_measurement() -> None:
    model = e.measured_model_ls()
    assert model[0] == 0
    assert e.MEASURED[0] == (0.0, 70.0)
    off = [m / seen - 1 for (dt, seen), m in zip(e.MEASURED, model, strict=True) if dt > 5]
    assert min(off) == pytest.approx(-0.05, abs=0.005)
    assert max(off) == pytest.approx(0.26, abs=0.005)
    # At 22.2 K: 353 L/s against 306.
    assert model[7] == pytest.approx(353, abs=0.5)
    assert e.MEASURED[7] == (22.2, 306.0)


def test_what_the_seals_leak_is_small_beside_five_people_a_minute() -> None:
    # Left out of the page's sums, and said: 1.2 to 1.4 m³ a minute at 75 Pa.
    assert [60 * ls / 1000 for ls in LEAK_LS] == pytest.approx([1.2, 1.4], abs=0.05)
    assert figures(Setup()).revolving_m3_min == pytest.approx(10.2, abs=0.05)


@pytest.mark.parametrize("code", EIGHT)
def test_the_sources_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["revolvingdoor"]
    assert all(str(year) in words["sweet"]["history"] for year in PATENTS)
    assert EIGHT[code] in words["sweet"]["mit"]
    assert POSTER / (figures(Setup()).swing_m3 / figures(Setup()).revolving_m3) > 1
    assert all(str(n) in words["computed"]["left_out"] for n in (*LEAK_LS, *PUMPING_K, 75))


@pytest.mark.parametrize("code", EIGHT)
def test_the_texts_state_these_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["revolvingdoor"], words["checks"]["cases"]["revolvingdoor"]

    def has(text: str, *numbers: str) -> None:
        for number in numbers:
            wanted = number.replace(".", ",") if code in ("es", "fr", "it", "hu") else number
            assert re.search(rf"(?<![\d.,]){re.escape(wanted)}(?!\d|[.,]\d)", text), (code, number, text)

    open_door, tight, cold = figures(Setup()), figures(TIGHT), figures(Setup(outside_c=-10.0))
    slow, fast = figures(Setup(rpm=2.0)), figures(Setup(rpm=10.0))
    model, computed, sweet = page["model"], page["computed"], page["sweet"]
    has(sweet["trick"], "20", f"{open_door.swing_m3:.1f}", f"{open_door.revolving_m3:.1f}")
    has(sweet["tight"], f"{tight.swing_m3:.1f}", f"{tight.revolving_m3:.1f}")
    has(sweet["crowd"], "5", "20", f"{figures(replace(TIGHT, people_min=20.0)).revolving_m3_min / 20:.1f}")
    has(model["open"], f"{tight.open_m3_s:.2f}", f"{60 * tight.open_m3_s:.0f}", "10", "2.5")
    has(model["stairwell"], "20", f"{open_door.open_m3_s:.2f}")
    has(model["half_turn"], "6.9", f"{100 * open_door.share:.0f}", f"{open_door.revolving_m3:.1f}")
    has(model["speed"], f"{slow.revolving_m3:.1f}", f"{fast.revolving_m3:.1f}")
    has(computed["speed"], "20", f"{open_door.neutral_m:.1f}")
    has(computed["heat"], *(f"{kw:.1f}" for d in (open_door, cold) for kw in (d.swing_kw, d.revolving_kw)))
    has(computed["measured"], "1961", *map(str, MEASURED_WIND), "5", "26", "70", str(DU[0]), f"1:{DU[1]}")
    has(cases["stairwell"]["title"], "20", f"{open_door.open_m3_s:.2f}")


def test_as_much_leaves_as_comes_in() -> None:
    for setup in (TIGHT, Setup(), Setup(shaft_m=3.0), Setup(shaft_m=60.0, outside_c=-20.0)):
        pull = e._buoyancy(setup.outside_c)
        level = figures(setup).neutral_m
        cold, warm = e._through(level, e.LEAF_M, pull)
        top = 0.0 if setup.shaft_m == 0 else 0.6 * 0.5 * math.sqrt(2 * pull * (setup.shaft_m - level))
        assert cold == pytest.approx(warm + top, rel=1e-9)


def test_the_film_ends_where_the_figures_stand() -> None:
    for setup in (Setup(), TIGHT, Setup(hold_s=0.0, rpm=2.0)):
        end = max(2 * e.SWING_S + setup.hold_s, 30 / setup.rpm)
        last = film(setup, end)
        assert last.gap == pytest.approx(0, abs=1e-12)
        assert last.turned == 0.5
        assert last.swing_m3 == pytest.approx(figures(setup).swing_m3)
        assert last.revolving_m3 == pytest.approx(figures(setup).revolving_m3)
        so_far = [film(setup, end * i / 40).swing_m3 for i in range(41)]
        assert so_far[0] == 0
        assert so_far == sorted(so_far)


def test_cold_air_comes_in_below_the_neutral_level_and_warm_air_leaves_above() -> None:
    tight = film(TIGHT, 5.0).speeds_m_s
    # 0.8 m from the level, √(2 · 0.6929 · 0.8) = 1.05 m/s, in below and out above.
    assert tight[0] == pytest.approx(1.05, abs=0.005)
    assert tight == pytest.approx([-v for v in reversed(tight)])
    assert all(v > 0 for v in film(Setup(), 5.0).speeds_m_s)


def test_a_bay_leaves_warm_and_comes_back_cold() -> None:
    share = figures(Setup()).share
    exchanges = e._exchanges(e._buoyancy(0.0), 5.0)
    turns = [i / 200 for i in range(200)]
    warmth = [e._warmth(exchanges, turn) for turn in turns]
    # Warmest as it opens to the outside, coldest half a turn later; the difference is what is carried across.
    assert warmth[0] == max(warmth)
    assert warmth[100] == pytest.approx(min(warmth))
    assert warmth[0] - warmth[100] == pytest.approx(share)
    assert warmth[99] == pytest.approx(warmth[100], abs=1e-3)
    # Every bay is where the next one was a quarter of a turn before.
    assert film(Setup(), 3.0).warmth == pytest.approx(film(Setup(), 0.0).warmth[1:] + film(Setup(), 0.0).warmth[:1])


@pytest.mark.parametrize(
    "change",
    [
        {"outside_c": 15.1},
        {"outside_c": -21.0},
        {"people_min": 0.0},
        {"people_min": 21.0},
        {"hold_s": -1.0},
        {"hold_s": 31.0},
        {"shaft_m": 2.0},
        {"shaft_m": 61.0},
        {"rpm": 1.0},
        {"rpm": math.nan},
    ],
)
def test_refuses_what_the_sliders_do_not_reach(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        figures(replace(Setup(), **change))
    with pytest.raises(ValueError, match="must be"):
        film(replace(Setup(), **change), 1.0)


def test_refuses_a_time_before_the_start() -> None:
    with pytest.raises(ValueError, match="negative"):
        film(Setup(), -0.1)


def test_the_check_cases_hold() -> None:
    held = {r.key: r for r in results("revolvingdoor")}
    assert list(held) == ["open", "passage", "stairwell", "measured", "capacity", "heat"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert held["open"].expected == pytest.approx(0.424, abs=5e-4)
    assert held["passage"].expected == pytest.approx(2.21, abs=5e-3)
    assert held["stairwell"].expected == pytest.approx(1.48, abs=5e-3)
    assert (held["measured"].expected, held["measured"].measured) == (
        pytest.approx(18.4, abs=0.05),
        pytest.approx(21.2, abs=0.05),
    )
    assert held["capacity"].expected == 20
    assert held["heat"].expected == pytest.approx(6.147, abs=5e-4)
    assert e._buoyancy(0.0) == pytest.approx(0.693, abs=5e-4)
