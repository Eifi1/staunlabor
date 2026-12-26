"""The drop on the pane: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the largest drops that stay, 2.08, 3.33 and 1.40 mm, and how far
the angles' errors move the first; the quarter at 1 mm and the 3.7 at 4 mm; the angles at the edges; the run with and without the
small drops against a step-by-step sum and against the steady speed; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import creeping_drop as e
from staunlabor.domain.experiments import rainwindow_course, rainwindow_figures, rainwindow_moment

pytestmark = pytest.mark.unit

PAGE = e.Pane()
WORDS = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"


def test_the_page_opens_with_a_drop_of_2_mm_that_only_just_stays():
    f = rainwindow_figures(PAGE)
    assert (PAGE.surface, PAGE.drop_mm, PAGE.tilt_deg, PAGE.per_cm2) == ("glass", 2.0, 90.0, 4.0)
    assert not f.runs and not f.arrives and f.end_s == f.steady_m_s == f.swallowed == 0.0
    assert f"{f.weight_un:.2f} {f.hold_un:.2f}" == "41.01 44.32"
    assert f"{f.width_mm:.1f} {f.height_mm:.1f} {f.volume_ul:.1f}" == "4.6 0.5 4.2"
    assert f.least_tilt_deg is None
    assert len(rainwindow_course(PAGE)) == 1


def test_the_largest_drops_that_stay_on_the_three_upright_panes():
    found = {s: rainwindow_figures(replace(PAGE, surface=s)) for s in ("glass", "acrylic", "teflon")}
    assert [f"{f.critical_mm:.2f}" for f in found.values()] == ["2.08", "3.33", "1.40"]
    assert f"{e.SHAPE:.2f}" == "0.77"
    # The angles the page names.
    angles = {s: (skin.advancing_deg, skin.receding_deg) for s, skin in e.SKINS.items()}
    assert angles == {"glass": (36.1, 11.6), "acrylic": (70.7, 25.2), "teflon": (122.0, 110.0)}
    assert [skin.friction for skin in e.SKINS.values()] == [216.0, 104.0, 63.0]


def test_the_angles_errors_on_glass_alone_allow_1_7_to_2_4_mm(monkeypatch: pytest.MonkeyPatch):
    """Aouad et al.: 36.1 ± 3.1° and 11.6 ± 6.4°."""
    sizes = []
    for front in (33.0, 39.2):
        for back in (5.2, 18.0):
            monkeypatch.setitem(e.SKINS, "glass", e.Skin(front, back, 216.0))
            sizes.append(rainwindow_figures(PAGE).critical_mm)
    assert f"{min(sizes):.1f} {max(sizes):.1f}" == "1.7 2.4"


def test_li_and_his_colleagues_found_the_shape_factor_between_0_43_and_1_46():
    """Kinetic drop friction, table 1, the last column: 23 pairs of a liquid and a surface; Teflon with water 0.59."""
    factors = [0.63, 0.99, 0.95, 0.7, 0.9, 0.99, 0.59, 0.57, 0.86, 0.97, 0.99, 1.08]
    factors += [0.98, 1.01, 0.81, 0.87, 0.43, 1.15, 0.82, 1.46, 0.68, 1.01, 0.8]
    assert len(factors) == 23 and (min(factors), max(factors)) == (0.43, 1.46)
    assert min(factors) < e.SHAPE < max(factors)


def test_the_borrowed_betas_are_li_s_with_their_errors():
    """The same table: oxidised silicon 216 ± 92, polystyrene 104 ± 7, Teflon 63; the page states the two errors."""
    borrowed = {"glass": (216.0, 92.0), "acrylic": (104.0, 7.0)}
    assert {s: e.SKINS[s].friction for s in borrowed} == {s: beta for s, (beta, _) in borrowed.items()}
    text = json.loads((WORDS / "exhibits/rainwindow/de-CH.json").read_text(encoding="utf8"))
    said = text["experiments"]["rainwindow"]["model"]["borrowed"].replace("\u00a0", " ")
    assert all(f"{beta:.0f} ± {error:.0f}" in said for beta, error in borrowed.values())


def test_a_drop_is_flatter_on_every_pane_and_wider_on_glass_and_acrylic_only():
    for drop in (0.5, 2.0, 5.0):
        seen = {s: rainwindow_figures(replace(PAGE, surface=s, drop_mm=drop)) for s in ("glass", "acrylic", "teflon")}
        assert all(f.height_mm < drop for f in seen.values())
        assert {s: f.width_mm > drop for s, f in seen.items()} == {"glass": True, "acrylic": True, "teflon": False}


def test_the_size_that_runs_on_glass_holds_for_an_upright_pane():
    assert f"{rainwindow_figures(replace(PAGE, tilt_deg=10.0)).critical_mm:.2f}" == "4.99"


def test_twice_as_large_is_eight_times_as_heavy_and_held_twice_as_well():
    one, two, four = (rainwindow_figures(replace(PAGE, drop_mm=d)) for d in (1.0, 2.0, 4.0))
    assert two.weight_un / one.weight_un == pytest.approx(8) and two.hold_un / one.hold_un == pytest.approx(2)
    assert one.weight_un / one.hold_un < 0.25
    assert f"{four.weight_un / four.hold_un:.1f}" == "3.7"


def test_the_cap_holds_the_drop_s_water():
    for surface in ("glass", "acrylic", "teflon"):
        f = rainwindow_figures(replace(PAGE, surface=surface, drop_mm=3.0))
        half, high = f.width_mm / 2, f.height_mm
        assert math.pi * high * (3 * half**2 + high**2) / 6 == pytest.approx(math.pi * 27 / 6, rel=1e-12)
        assert f.volume_ul == pytest.approx(math.pi * 27 / 6)


def test_the_edges_angles_carry_just_the_weight_until_they_reach_their_limits():
    for drop in (0.5, 1.0, 1.7, 2.0):
        f = rainwindow_figures(replace(PAGE, drop_mm=drop))
        lean = math.cos(math.radians(f.back_deg)) - math.cos(math.radians(f.front_deg))
        assert 1e3 * e.SHAPE * e.TENSION_N_M * f.width_mm * lean == pytest.approx(f.weight_un, rel=1e-9)
        assert 11.6 < f.back_deg < 23.85 < f.front_deg < 36.1
    f = rainwindow_figures(replace(PAGE, drop_mm=3.0))
    assert (f.front_deg, f.back_deg) == (pytest.approx(36.1), pytest.approx(11.6))


def test_on_a_flatter_pane_a_larger_drop_stays_and_it_runs_from_its_least_tilt_on():
    sizes = [rainwindow_figures(replace(PAGE, tilt_deg=a)).critical_mm for a in (90.0, 45.0, 10.0)]
    assert sizes == sorted(sizes) and sizes[2] < e.DROP_MM[1]
    least = rainwindow_figures(replace(PAGE, drop_mm=3.0)).least_tilt_deg
    assert least is not None and f"{least:.0f}" == "29"
    assert rainwindow_figures(replace(PAGE, drop_mm=3.0, tilt_deg=least + 0.01)).runs
    assert not rainwindow_figures(replace(PAGE, drop_mm=3.0, tilt_deg=least - 0.01)).runs


def test_the_small_drops_stay_on_every_pane_and_the_critical_one_itself_too():
    for surface in ("glass", "acrylic", "teflon"):
        f = rainwindow_figures(replace(PAGE, surface=surface))
        assert f.critical_mm > e.SMALL_MM
        assert not rainwindow_figures(replace(PAGE, surface=surface, drop_mm=f.critical_mm * (1 - 1e-9))).runs
        assert rainwindow_figures(replace(PAGE, surface=surface, drop_mm=f.critical_mm * (1 + 1e-9))).runs


def test_a_running_drop_gets_faster_by_the_drops_it_swallows():
    alone, four, eight = (rainwindow_figures(replace(PAGE, drop_mm=2.5, per_cm2=n)) for n in (0.0, 4.0, 8.0))
    assert [f"{100 * f.end_speed_m_s:.1f}" for f in (alone, four, eight)] == ["2.1", "12.2", "21.1"]
    assert alone.steady_m_s == pytest.approx(alone.end_speed_m_s, rel=1e-6)
    assert all(f.arrives and f.end_way_mm == pytest.approx(150) for f in (alone, four, eight))
    # What it swallowed is the water of a strip as wide as itself: summed along the way.
    run = rainwindow_course(replace(PAGE, drop_mm=2.5))
    swept = sum((a.width_mm + b.width_mm) / 2 * (b.way_mm - a.way_mm) for a, b in pairwise(run))
    assert four.swallowed == pytest.approx(4 * swept / 100, rel=1e-4)
    assert f"{four.swallowed:.0f}" == "46"
    # Without them its size stays.
    assert alone.swallowed == 0 and alone.end_mm == pytest.approx(2.5)


def test_the_run_is_the_one_small_steps_of_euler_s_find():
    pane = replace(PAGE, drop_mm=2.5)
    f, skin = rainwindow_figures(pane), e.SKINS["glass"]
    fill = f.volume_ul / f.width_mm**3
    water = 4e4 * math.pi / 6 * 1e-9
    way, speed, t, h = 0.0, 0.0, 0.0, 2e-5
    volume = f.volume_ul * 1e-9
    while way < 0.15:
        width = (volume / fill) ** (1 / 3)
        mass = 998.0 * volume
        push = mass * 9.81 - width * (1e-3 * f.hold_un / f.width_mm + skin.friction * 0.92e-3 * speed)
        gained = water * width * speed * h
        way, speed = way + speed * h, (mass * speed + push * h) / (mass + 998.0 * gained)
        volume, t = volume + gained, t + h
    assert t == pytest.approx(f.end_s, rel=1e-3) and speed == pytest.approx(f.end_speed_m_s, rel=1e-3)
    assert 1000 * (volume / fill) ** (1 / 3) == pytest.approx(f.end_width_mm, rel=1e-3)


def test_one_that_only_just_runs_creeps_and_is_stopped_after_ten_seconds():
    f = rainwindow_figures(replace(PAGE, drop_mm=2.08))
    assert f.runs and not f.arrives and f.end_s == pytest.approx(10.0) and 0 < f.end_way_mm < 150
    assert rainwindow_figures(replace(PAGE, drop_mm=2.1, per_cm2=0.0)).end_way_mm < 10


def test_a_large_drop_on_teflon_is_faster_than_was_measured():
    assert pytest.approx(0.7) == e.MEASURED_M_S
    assert rainwindow_figures(replace(PAGE, surface="teflon", drop_mm=5.0)).too_fast
    assert not any(rainwindow_figures(replace(PAGE, drop_mm=d, per_cm2=8.0)).too_fast for d in (2.0, 3.0, 5.0))


def test_a_moment_lies_between_two_steps():
    run = rainwindow_course(replace(PAGE, drop_mm=2.5))
    assert rainwindow_moment(run, 0.0).way_mm == 0 and rainwindow_moment(run, run[-1].at_s) == run[-1]
    a, b = run[500], run[501]
    middle = rainwindow_moment(run, (a.at_s + b.at_s) / 2)
    assert middle.way_mm == pytest.approx((a.way_mm + b.way_mm) / 2)
    assert rainwindow_moment(rainwindow_course(PAGE), 0.0).drop_mm == pytest.approx(2.0)
    for at in (-0.1, run[-1].at_s + 0.1, math.nan):
        with pytest.raises(ValueError, match="end of what is shown"):
            rainwindow_moment(run, at)


def test_the_engine_refuses_what_no_exhibit_can_be():
    for change, words in (
        ({"surface": "wood"}, "glass, acrylic or teflon"),
        ({"drop_mm": 0.4}, r"0\.5 to 5 mm"),
        ({"drop_mm": math.nan}, r"0\.5 to 5 mm"),
        ({"tilt_deg": 9.0}, "10 to 90 degrees"),
        ({"per_cm2": 9.0}, "0 to 8 small drops"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rainwindow")}
    assert list(found) == ["dussan", "friction", "width", "tilt", "steady", "sweep"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, True, True, True, True]
    assert [f"{r.expected:.2f}" for r in found.values()] == ["1.53", "8.00", "4.63", "7.60", "0.06", "9.13"]
    assert f"{found['dussan'].measured:.2f} {found['friction'].measured:.1f}" == "1.40 10.5"
    assert f"{100 * found['friction'].deviation:.0f} {100 * found['steady'].expected:.1f}" == "31 5.6"


def test_the_numbers_in_the_checks_steps():
    li = rainwindow_figures(e.Pane("teflon", 3.86, 10.0, 0.0))
    assert f"{998e-9 * 1e9 * li.volume_ul / 1000:.1f}" == "30.1"  # mg
    pull = li.weight_un / li.width_mm
    assert f"{pull:.1f} {pull / math.sin(math.radians(10)):.1f}" == "13.7 79.1"
    # The drops of 30 mg ran at 10° in the measurement, and do here.
    assert li.runs and li.least_tilt_deg is not None and li.least_tilt_deg < 10
    glass = e.SKINS["glass"]
    assert (glass.advancing_deg + glass.receding_deg) / 2 == pytest.approx(23.85)
    assert f"{math.pi / 6 * 8:.2f}" == "4.19"
    # Four drops of 1 mm on a cm² are a layer of 0.021 mm.
    assert f"{4 * math.pi / 6 / 100:.3f}" == "0.021"
    grown = rainwindow_figures(replace(PAGE, drop_mm=2.5))
    assert f"{grown.width_mm:.1f} {grown.end_width_mm:.1f}" == "5.8 9.1"
