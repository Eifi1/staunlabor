"""The engine of throwing to get about against the physics its page states.

Every figure in the page's sentences is asserted here: 225 kg and three tools of 4 kg, 10 m, 0.1 m/s, 5 m/s; 0.084 m/s for the
first throw, less than the drift; the second turns her; 0.258 m/s for the three, 0.253 in one throw, 0.149 with one throw's
work, which leaves at 2.9 m/s, 0.260 in endlessly many parts; home after 80 s at 0.158 m/s, 10.16 m away at most; the same throws
the wrong way; the suit's 30 minutes; the drift of NASA's paper, 0.76 m/s, and ten tools in 15 minutes; the jet pack's gas a hundred
times as good as a throw; the 9 % an orbit bends the way in 80 s. Then the momentum, the refusals and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import space_throw as engine
from staunlabor.domain.experiments import spacethrow_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spacethrow"
#: The suit's primary life support, h (Wikipedia, "Extravehicular Mobility Unit"); AIR_S is its backup.
SUIT_H = 8
CORNERS = [
    PAGE,
    replace(PAGE, way="towards"),
    replace(PAGE, drift_m_s=0.76, tools=10),
    engine.Setup(astronaut_kg=80.0, tool_kg=20.0, tools=10, throw_m_s=10.0, drift_m_s=0.8, gap_m=5.0),
    engine.Setup(astronaut_kg=300.0, tool_kg=0.5, tools=1, throw_m_s=1.0, drift_m_s=0.0, gap_m=200.0),
]


def test_the_page_starts_with_a_suit_and_a_bag_of_tools_ten_metres_off():
    assert (PAGE.astronaut_kg, PAGE.tool_kg, PAGE.tools) == (225.0, 4.0, 3)
    assert (PAGE.throw_m_s, PAGE.drift_m_s, PAGE.gap_m, PAGE.way) == (5.0, 0.1, 10.0, "away")
    assert round(80 + 144.7) == PAGE.astronaut_kg
    assert engine.AIR_S == 30 * 60 and engine.THROW_EVERY_S == 10


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_page_says_that_only_the_suit_s_reserve_is_left_of_its_eight_hours(code: str):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["spacethrow"]
    said = page["computed"]["sources"].replace("\u00a0", " ")
    assert f"{engine.AIR_S / 60:.0f} min" in said and f" {SUIT_H} " in said
    assert "{{minutes}}" in page["play"]["status"]["late"]


def test_the_first_throw_only_slows_her_and_the_second_turns_her():
    f = spacethrow_figures(PAGE)
    assert f"{f.first_m_s:.3f}" == "0.084" and f.first_m_s < PAGE.drift_m_s
    assert f.turned_by == 2
    assert [f"{engine.place(PAGE, t).home_m_s:.3f}" for t in (0, 10, 20)] == ["-0.016", "0.070", "0.158"]
    assert f"{f.farthest_m:.2f}" == "10.16"
    gives = [engine.gained(237, 4, k + 1, 5) - engine.gained(237, 4, k, 5) for k in range(3)]
    assert [f"{v:.3f}" for v in gives] == ["0.084", "0.086", "0.087"]


def test_she_is_home_after_eighty_seconds():
    f = spacethrow_figures(PAGE)
    assert f"{f.home_s:.0f}" == "80" and f.run_s == f.home_s
    assert engine.place(PAGE, f.home_s).gap_m == pytest.approx(0, abs=1e-9)
    at = engine.place(PAGE, 20.0)
    assert f"{at.gap_m:.2f}" == "9.45" and f"{at.gap_m / at.home_m_s:.0f}" == "60"  # the page's third formula


def test_three_throws_beat_one_and_the_work_of_one_throw_does_not_suffice_for_all():
    f = spacethrow_figures(PAGE)
    said = [f.gain_m_s, f.bundle_m_s, f.same_work_m_s, f.limit_m_s]
    assert [f"{v:.3f}" for v in said] == ["0.258", "0.253", "0.149", "0.260"]
    assert f"{f.same_work_m_s * 237 / 12:.1f}" == "2.9"
    tool, bundle = 4 * 233 / 237, 12 * 225 / 237
    assert 0.5 * bundle * (f.same_work_m_s * 237 / 12) ** 2 == pytest.approx(0.5 * tool * 25)


def test_the_order_of_the_four_ways_holds_at_every_setting():
    for setup in CORNERS:
        f = spacethrow_figures(setup)
        assert f.same_work_m_s <= f.bundle_m_s + 1e-12 and f.bundle_m_s <= f.gain_m_s + 1e-12 < f.limit_m_s + 1e-12
    one = spacethrow_figures(replace(PAGE, tools=1))
    assert one.first_m_s == one.gain_m_s == one.bundle_m_s == pytest.approx(one.same_work_m_s)


def test_a_throw_towards_the_ship_drives_her_further_away():
    f = spacethrow_figures(replace(PAGE, way="towards"))
    assert f.home_s is None and f.turned_by is None
    assert f"{f.home_m_s:.3f}" == "-0.358"
    assert f.farthest_m == pytest.approx(engine.place(replace(PAGE, way="towards"), f.run_s).gap_m)
    assert spacethrow_figures(replace(PAGE, way="towards", drift_m_s=0.0)).home_s is None


def test_one_tool_does_not_bring_her_home_and_two_do():
    assert spacethrow_figures(replace(PAGE, tools=1)).home_s is None
    assert f"{spacethrow_figures(replace(PAGE, tools=2)).home_s:.0f}" == "149"


def test_the_drift_of_nasa_s_paper_takes_ten_tools_and_fifteen_minutes():
    drift = 2.5 * 0.3048
    assert f"{drift:.2f}" == "0.76"
    assert spacethrow_figures(replace(PAGE, drift_m_s=0.76)).home_s is None
    f = spacethrow_figures(replace(PAGE, drift_m_s=0.76, tools=10))
    assert f"{f.home_s / 60:.0f}" == "15" and f.turned_by == 10
    assert spacethrow_figures(replace(PAGE, drift_m_s=0.76, tools=9)).home_s is None


def test_a_way_home_may_take_longer_than_the_air():
    f = spacethrow_figures(replace(PAGE, tools=1, tool_kg=0.5, throw_m_s=1.0, drift_m_s=0.0))
    assert f.home_s > engine.AIR_S == f.run_s


def test_she_may_be_home_before_all_is_thrown():
    setup = engine.Setup(astronaut_kg=80.0, tool_kg=20.0, tools=10, throw_m_s=10.0, drift_m_s=0.0, gap_m=5.0)
    f = spacethrow_figures(setup)
    assert f.home_s == pytest.approx(7.0) and engine.place(setup, f.home_s).thrown == 1


def test_a_throw_that_just_cancels_the_drift_leaves_her_standing():
    setup = engine.Setup(astronaut_kg=90.0, tool_kg=10.0, tools=1, throw_m_s=5.0, drift_m_s=0.5, gap_m=10.0)
    f = spacethrow_figures(setup)
    assert abs(f.home_m_s) < engine.STILL_M_S and f.home_s is None and f.turned_by is None


def test_the_jet_pack_s_gas_does_a_hundred_times_what_the_hand_does_with_it():
    assert round(3.05 / engine.gained(226.4, 1.4, 1, 5.0), -1) == 100


def test_an_orbit_bends_eighty_seconds_of_coasting_by_up_to_nine_percent():
    n, t = 0.00113, 80.0
    aside, on = 2 / n * (1 - math.cos(n * t)), math.sin(n * t) / n  # Clohessy and Wiltshire, a push straight up
    assert f"{aside / on:.0%}" == "9%"


def test_nothing_changes_the_momentum_of_all_together_and_no_one_jumps():
    for setup in CORNERS:
        total = setup.astronaut_kg + setup.tools * setup.tool_kg
        for t in (0.0, 5.0, 10.0, 47.0, 95.0):
            at, soon = engine.place(setup, t), engine.place(setup, t + 1e-3)
            carried = total - at.thrown * setup.tool_kg
            moves = [(q - p) / 1e-3 for p, q in zip(at.tools_m, soon.tools_m, strict=True)]
            assert setup.tool_kg * sum(moves) - carried * at.home_m_s == pytest.approx(
                total * setup.drift_m_s, abs=1e-6
            )
        for k in range(1, setup.tools):
            before, after = (engine.place(setup, 10.0 * k + dt) for dt in (-1e-9, 0.0))
            assert after.gap_m == pytest.approx(before.gap_m, abs=1e-6)
            assert after.tools_m[-1] == pytest.approx(after.gap_m)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"astronaut_kg": 0.0}, "80 to 300 kg"),
        ({"tool_kg": 21.0}, "0.5 to 20 kg"),
        ({"tools": 11}, "1 to 10 tools"),
        ({"tools": 2.5}, "number of tools is whole"),
        ({"throw_m_s": math.nan}, "1 to 10 m/s"),
        ({"drift_m_s": -0.1}, "0 to 0.8 m/s"),
        ({"gap_m": 1.0}, "5 to 200 m"),
        ({"way": "up"}, "away from the ship or towards it"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("seconds", [-1.0, math.inf])
def test_a_time_before_the_first_throw_is_refused(seconds):
    with pytest.raises(ValueError, match="not before the first throw"):
        engine.place(PAGE, seconds)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("spacethrow")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"exercise": "22.500", "minutes": "225.000", "momentum": "23.700", "limit": "0.260", "work": "0.149"}
    assert {key: f"{checked[key].expected:.3f}" for key in said} == said
    assert (f"{40 / 90:.3f}", f"{5 + 40 / 90:.2f}") == ("0.444", "5.44")
    assert {key for key, r in checked.items() if r.derived} == {"exercise", "work"}
    # The second exercise's solution: 0.89 m/s, 3.75 of its 4 minutes.
    assert (f"{8 * 10 / 90:.2f}", f"{8 * 10 / 90:.3f}", 225 / 60) == ("0.89", "0.889", 3.75)
    # The work of one throw, and of the bundle, as its tile works them out.
    assert f"{0.5 * 4 * 233 / 237 * 25:.1f}" == "49.2" and f"{math.sqrt(2 * 49.156 * 237 / (12 * 225)):.2f}" == "2.94"
