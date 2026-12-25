"""The tower crane's engine against what its page states: the data sheet's load curve from one moment, the half-load rule,
the empty crane that leans back as far as the full one leans forward, the crane that falls without its counterweight and
the one that falls with too much of it, the edges against moments summed about them, the refusals, the checks."""

from __future__ import annotations

from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crane_figures, tower_crane

pytestmark = pytest.mark.unit

PAGE = tower_crane.Crane()
END = replace(PAGE, load_t=1.3, reach_m=50.0)


def test_the_page_s_crane_is_the_data_sheet_s():
    assert (PAGE.load_t, PAGE.reach_m, PAGE.counter_t, PAGE.ballast_t, PAGE.base_m) == (0.0, 30.0, 11.2, 0.0, 3.8)
    assert (tower_crane.MOST_T, tower_crane.MOST_TO_M, tower_crane.END_T) == (5.0, 15.8, 1.3)
    assert tower_crane.REACHES_M == (2.4, 50.0) and tower_crane.BASES_M == (3.0, 3.8)
    # Nine blocks: one of half a tonne, two of one, six of 1.45.
    assert pytest.approx(tower_crane.COUNTER_T, rel=1e-12) == 1 * 0.5 + 2 * 1.0 + 6 * 1.45
    # Assumed: the arm, inside the drawing's blocks, and the packing list's sum for 43.5 m of tower.
    assert tower_crane.ARM_M == 11.0 and tower_crane.CRANE_T == 29.0
    tower, base, top, cabin, counter_jib = 3610 + 8 * 1115, 1790 + 1580, 4330, 980, 2340 + 130
    jib = 1810 + 1120 + 2 * 470 + 160 + 390 + 190 + 740 + 60
    assert (tower + base + top + cabin + counter_jib + jib) / 1000 == pytest.approx(29.0, abs=0.2)


def test_one_moment_makes_the_whole_load_curve_within_15_kg():
    assert f"{tower_crane.HOOK_T:.2f}" == "0.41" and f"{tower_crane.LIMIT_TM:.1f}" == "85.5"
    off = [abs(tower_crane.allowed_t(reach) - load) for reach, load in tower_crane.TABLE]
    assert len(off) == 14 and max(off) < 0.015
    assert tower_crane.allowed_t(50.0) == pytest.approx(1.3, rel=1e-12)
    assert tower_crane.allowed_t(15.8) == pytest.approx(5.0, rel=1e-12) and tower_crane.allowed_t(2.4) == 5.0
    assert f"{tower_crane.allowed_t(30.0):.2f}" == "2.44"


def test_empty_it_leans_back_by_42_and_full_forward_by_43_tonne_metres():
    f = crane_figures(PAGE)
    assert f"{f.empty_tm:.0f}" == "-42" and f"{f.full_tm:.0f}" == "43"
    assert crane_figures(replace(PAGE, reach_m=2.4)).moment_tm == pytest.approx(f.empty_tm, rel=1e-12)
    for load, reach in ((5.0, 15.8), (1.3, 50.0), (tower_crane.allowed_t(30.0), 30.0)):
        assert crane_figures(replace(PAGE, load_t=load, reach_m=reach)).moment_tm == pytest.approx(f.full_tm, rel=1e-12)
    # The page's start: empty, the trolley 30 m out.
    assert f"{f.moment_tm:.0f}" == "-30" and f"{f.offset_m:.2f}" == "-0.75" and f.stands
    # In at the tower and full at the end: a good metre to either side, of 1.9.
    assert f"{crane_figures(replace(PAGE, reach_m=2.4)).offset_m:.2f}" == "-1.03"
    assert f"{crane_figures(END).offset_m:.2f}" == "1.02"


def test_with_half_the_load_moment_the_tower_bears_none():
    f = crane_figures(replace(PAGE, reach_m=50.0))
    assert f.even_t is not None and f"{f.even_t:.2f}" == "0.45"
    assert crane_figures(replace(END, load_t=f.even_t)).moment_tm == pytest.approx(0.0, abs=1e-9)
    assert (f.even_t + tower_crane.HOOK_T) / (1.3 + tower_crane.HOOK_T) == pytest.approx(0.5, rel=1e-12)
    near = crane_figures(PAGE)
    assert near.even_t is not None and f"{near.even_t:.2f}" == "1.02"
    assert crane_figures(replace(PAGE, counter_t=5.0)).even_t is None


def test_the_counterweight_shifts_the_range_but_cannot_shrink_it():
    none, even, sheet = (crane_figures(replace(PAGE, counter_t=g)) for g in (0.0, tower_crane.JIB_ONLY_T, 11.2))
    assert f"{tower_crane.JIB_ONLY_T:.1f}" == "7.3"
    assert (f"{none.empty_tm:.0f}", f"{none.full_tm:.0f}") == ("81", "166")
    assert (f"{even.empty_tm:.0f}", f"{even.full_tm:.0f}") == ("1", "85")
    for f in (none, even, sheet):
        # 84.49: the ends, each rounded, differ by 84 or 85, so the page says "about" and "rounded".
        assert f"{f.full_tm - f.empty_tm:.0f}" == "84"
    # The largest pull is halved.
    assert sheet.full_tm / even.full_tm == pytest.approx(0.5, rel=1e-12)


def test_without_a_counterweight_it_falls_forward_empty_and_with_the_jib_s_alone_when_full():
    bare = crane_figures(replace(PAGE, counter_t=0.0, reach_m=2.4))
    assert not bare.stands and bare.offset_m > 1.9 and bare.tips_t is None
    for load, reach in ((5.0, 15.8), (1.3, 50.0)):
        f = crane_figures(replace(PAGE, counter_t=tower_crane.JIB_ONLY_T, load_t=load, reach_m=reach))
        assert not f.stands and f.offset_m > 1.9 and f.reserve_tm < 0
    assert crane_figures(replace(PAGE, counter_t=tower_crane.JIB_ONLY_T)).stands


def test_it_stands_empty_and_full_from_8_3_to_15_1_tonnes_of_counterweight():
    f = crane_figures(PAGE)
    assert f"{f.least_t:.1f}" == "8.3" and f"{f.most_t:.1f}" == "15.1"
    empty, full = replace(PAGE, reach_m=2.4), END
    for crane, limit, inside in ((full, f.least_t, 0.01), (empty, f.most_t, -0.01)):
        assert crane_figures(replace(crane, counter_t=limit + inside)).stands
        assert not crane_figures(replace(crane, counter_t=limit - inside)).stands
    # Every load the curve allows stands once that at the end does.
    for tenth in range(24, 501):
        reach = tenth / 10
        load = tower_crane.allowed_t(reach)
        assert crane_figures(replace(PAGE, counter_t=f.least_t + 1e-6, load_t=load, reach_m=reach)).stands
    narrow = crane_figures(replace(PAGE, base_m=3.0))
    assert f"{narrow.least_t:.1f}" == "9.6" and f"{narrow.most_t:.1f}" == "13.2"
    assert crane_figures(replace(PAGE, ballast_t=60.0)).least_t == 0.0


def test_it_tips_at_2_07_tonnes_at_the_end_where_1_30_are_allowed():
    f = crane_figures(END)
    assert f.tips_t is not None and f"{f.tips_t:.2f}" == "2.07"
    assert f.stands and f"{f.reserve_tm:.0f}" == "37" and f"{f.weight_t:.1f}" == "41.9"
    assert crane_figures(replace(END, load_t=f.tips_t - 0.001)).stands
    assert not crane_figures(replace(END, load_t=f.tips_t + 0.001)).stands
    # 40 t on the base: three times as much moment to spare, the tower's own moment unchanged.
    heavy = crane_figures(replace(END, ballast_t=40.0))
    assert f"{heavy.reserve_tm:.0f}" == "113" and heavy.reserve_tm / f.reserve_tm == pytest.approx(3.06, abs=0.01)
    assert heavy.moment_tm == f.moment_tm


@pytest.mark.parametrize(
    "crane", [PAGE, END, replace(END, load_t=2.5), replace(PAGE, counter_t=17.0), replace(PAGE, base_m=3.0)]
)
def test_the_weight_over_the_base_is_what_the_moments_about_both_edges_say(crane):
    """About each edge the pulls towards the middle against those outwards, piece by piece."""
    half = crane.base_m / 2
    # The jib's own pull as a mass at the tower and a pair: its moment is the same about every point.
    pieces = [
        (tower_crane.CRANE_T + crane.ballast_t, 0.0),
        (crane.counter_t, -tower_crane.ARM_M),
        (crane.load_t + tower_crane.HOOK_T, crane.reach_m),
    ]
    front = sum(mass * (half - at) for mass, at in pieces) - tower_crane.OWN_TM
    rear = sum(mass * (half + at) for mass, at in pieces) + tower_crane.OWN_TM
    f = crane_figures(crane)
    assert f.stands == (front >= 0 and rear >= 0)
    assert f.reserve_tm == pytest.approx(min(front, rear), rel=1e-12)


def test_the_engine_refuses_what_no_crane_here_can_be():
    for change, words in (
        ({"load_t": -0.1}, "load, t, is 0 to 8"),
        ({"load_t": float("nan")}, "load, t, is 0 to 8"),
        ({"reach_m": 2.0}, r"reach, m, is 2\.4 to 50"),
        ({"counter_t": 20.5}, "counterweight, t, is 0 to 20"),
        ({"ballast_t": 61.0}, "ballast, t, is 0 to 60"),
        ({"base_m": 3.4}, r"base is 3 or 3\.8 m wide"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_checks_hold_and_say_what_their_words_say():
    held = {r.key: r for r in results("crane")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    said = {"thirty": "2.44", "twenty": "3.86", "half": "0.45", "full": "42.7", "forwards": "2.07", "backwards": "15.1"}
    for key, words in said.items():
        digits = len(words.split(".")[1])
        assert f"{held[key].measured:.{digits}f}" == words
    assert [key for key, r in held.items() if r.derived] == ["full", "forwards", "backwards"]
    # The words' own steps by hand: both edges, and half of what hangs at the jib's end.
    assert f"{tower_crane.OWN_TM:.1f}" == "80.5" and f"{tower_crane.LIMIT_TM:.2f}" == "85.47"
    assert f"{29 * 1.9 + 11.2 * 12.9:.1f}" == "199.6" and f"{(199.58 - 80.466) / 48.1:.2f}" == "2.48"
    assert f"{29 * 1.9 + 80.466 + 0.409 * 4.3:.1f}" == "137.3"
    assert f"{(1.3 + tower_crane.HOOK_T) / 2:.2f}" == "0.85"
    assert f"{(29 * 1.9 + 11.2 * 12.9 - 80.466) / 48.1 - 0.409:.2f}" == "2.07"
    assert f"{(29 * 1.9 + 80.466 + 0.409 * 4.3) / 9.1:.1f}" == "15.1"
