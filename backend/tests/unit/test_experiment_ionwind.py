"""The wind without a fan's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's blower at 20 kV over 3 cm (94 µA, 1.9 W, 19 mN,
the weight of 1.9 g, 1.8 m/s, ions at 65 m/s, 0.9 % of the power in the wind, 10 N for a kilowatt); the wind always 37 times
slower than the ions and never over 4.1 m/s; a square metre that carries a kilogram at most and takes 1.5 kW; twice the gap;
the 33 cm that 110 N/kW would take and what they would cost; one ion's push, 1860 times a vacuum's; the measured pushes; and
the figures the sources' quotes give.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import ionwind as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ionic_wind, ionwind_figures

pytestmark = pytest.mark.unit

PAGE = ionic_wind.Blower()
#: Moreau's push for a metre of wire at 10 kV over 30 mm, read off figure 4 of the paper, mN.
MOREAU_10_KV_MN = 8.5


def strongest_n_m2(field_v_m: float = 1e6) -> float:
    """The push on a square metre if no voltage were lost to the onset: 9/8·ε₀·E²."""
    return 9 / 8 * ionic_wind.EPS0_F_M * field_v_m**2


def test_the_page_s_blower_makes_a_wind_of_1_8_m_s_with_two_watts():
    f = ionwind_figures(PAGE)
    assert (PAGE.voltage_kv, PAGE.gap_mm, PAGE.onset_kv, PAGE.area_cm2) == (20.0, 30.0, 7.0, 100.0)
    assert f.state == "wind" and f.spark_kv == 30.0
    assert f"{f.current_ua:.0f}" == "94" and f"{f.power_w:.1f}" == "1.9"
    assert f"{f.force_mn:.0f}" == "19" and f"{f.lift_g:.1f}" == "1.9"
    assert f"{f.wind_m_s:.1f}" == "1.8" and f"{f.ion_m_s:.0f}" == "65"
    assert f"{f.wind_pct:.1f}" == "0.9" and f.n_per_kw == pytest.approx(10.0, rel=1e-12)
    assert f"{f.lean_deg:.0f}" == "50"


def test_the_current_is_the_one_whose_own_charge_fills_the_gap():
    """Gauss's law and the drift, stepped from the wires: E·dE/dx = J/(μ·ε₀) from E = 0 takes the voltage V − V₀."""
    f = ionwind_figures(PAGE)
    flux = f.current_ua * 1e-6 / 0.01
    n, d = 20_000, 0.03
    volts = sum(
        math.sqrt(2 * flux * (k + 0.5) * d / n / (ionic_wind.MOBILITY * ionic_wind.EPS0_F_M)) * d / n for k in range(n)
    )
    assert volts == pytest.approx(13_000, rel=1e-6)
    # The push is that charge's field pressure at the grid: ½·ε₀·E².
    end = math.sqrt(2 * flux * d / (ionic_wind.MOBILITY * ionic_wind.EPS0_F_M))
    assert 0.5 * ionic_wind.EPS0_F_M * end**2 * 0.01 * 1e3 == pytest.approx(f.force_mn, rel=1e-12)


def test_the_wind_is_always_37_times_slower_than_the_ions_and_takes_at_most_1_4_percent():
    for v, d, on in ((20, 30, 7), (30, 30, 3), (12, 100, 5), (10, 10, 9.5)):
        f = ionwind_figures(replace(PAGE, voltage_kv=float(v), gap_mm=float(d), onset_kv=float(on)))
        assert f"{f.ion_m_s / f.wind_m_s:.0f}" == "37"
        assert 0 < f.wind_pct < 1.36
    # Without any onset the share would be half the ratio of the speeds.
    f = ionwind_figures(PAGE)
    assert f"{100 * f.wind_m_s / f.ion_m_s / 2:.2f}" == "1.36"


def test_at_the_sparks_edge_a_square_metre_carries_a_kilogram_and_takes_1_5_kw():
    push = strongest_n_m2()
    assert f"{push:.1f}" == "10.0" and f"{push / ionic_wind.G_M_S2:.1f}" == "1.0"
    assert f"{push / (1e6 * ionic_wind.MOBILITY) ** -1 / 1000:.1f}" == "1.5"
    assert f"{math.sqrt(2 * push / ionic_wind.AIR_KG_M3):.1f}" == "4.1"
    # The page's own ends stay under it.
    best = ionwind_figures(replace(PAGE, voltage_kv=30.0, onset_kv=3.0))
    assert best.force_mn / 1000 / 0.01 < push and best.wind_m_s < 4.1


def test_twice_the_gap_gives_a_quarter_of_the_push_and_twice_as_much_for_a_watt():
    near, far = ionwind_figures(PAGE), ionwind_figures(replace(PAGE, gap_mm=60.0))
    assert far.force_mn == pytest.approx(near.force_mn / 4, rel=1e-12)
    assert far.n_per_kw == pytest.approx(2 * near.n_per_kw, rel=1e-12)
    assert far.wind_m_s == pytest.approx(near.wind_m_s / 2, rel=1e-12)
    # At the spark's edge it is 6.7 N/kW, over any gap.
    for d in (10.0, 20.0, 30.0):
        assert f"{ionwind_figures(replace(PAGE, voltage_kv=d, gap_mm=d)).n_per_kw:.1f}" == "6.7"


def test_110_newtons_for_a_kilowatt_take_33_cm_and_leave_a_121st_of_the_push():
    gap = 110e-3 * ionic_wind.MOBILITY * 20e3
    assert f"{100 * gap:.0f}" == "33"
    assert f"{(gap / 0.03) ** 2:.0f}" == "121"


def test_the_face_changes_push_and_power_but_not_the_wind():
    small, large = ionwind_figures(replace(PAGE, area_cm2=25.0)), ionwind_figures(replace(PAGE, area_cm2=1000.0))
    assert large.wind_m_s == pytest.approx(small.wind_m_s, rel=1e-12)
    assert large.force_mn == pytest.approx(40 * small.force_mn, rel=1e-12)


def test_one_ion_hands_on_1860_times_as_much_in_air_as_it_carries_in_a_vacuum():
    f = ionwind_figures(PAGE)
    assert f"{f.push_air_ns:.1e}" == "3.2e-17" and f"{f.push_vacuum_ns:.1e}" == "1.7e-20"
    assert f"{f.push_times:.0f}" == "1856" and round(f.push_times, -1) == 1860
    # The current is that many ions a second, each with its push.
    ions = f.current_ua * 1e-6 / ionic_wind.CHARGE_C
    assert ions * f.push_air_ns * 1e3 == pytest.approx(f.force_mn, rel=1e-12)
    # In a vacuum that ion would arrive at 371 km/s, in air it goes at 65 m/s.
    assert f"{f.push_vacuum_ns / ionic_wind.ION_KG / 1000:.0f}" == "371"


def test_the_measured_pushes_of_a_metre_of_wire():
    """Read off figures 3 and 4 of the paper, mN: Moreau at 30 mm, Masuyama at 20 mm, the authors' own at 20 mm and 24 kV."""
    metre = replace(PAGE, area_cm2=300.0)
    assert f"{ionwind_figures(metre).force_mn:.0f}" == "56"
    # Low down the model gives far too little: Moreau's 8.5 mN at 10 kV, off figure 4.
    low = ionwind_figures(replace(metre, voltage_kv=10.0)).force_mn
    assert f"{low:.0f}" == "3" and low < 0.4 * MOREAU_10_KV_MN
    near = replace(PAGE, gap_mm=20.0, area_cm2=200.0)
    assert ionwind_figures(near).force_mn == pytest.approx(87, rel=0.05)
    # Past the page's spark: 24 kV over 20 mm, where the model is a fifth too high.
    high = strongest_n_m2(17e3 / 0.02) * 0.02 * 1e3
    assert f"{high:.0f}" == "144" and f"{high / 119:.1f}" == "1.2"


def test_below_the_onset_nothing_flows_and_above_the_limit_it_sparks():
    for b, state in ((replace(PAGE, voltage_kv=7.0), "off"), (replace(PAGE, voltage_kv=0.0), "off")):
        f = ionwind_figures(b)
        assert f.state == state and f.wind_m_s == f.force_mn == f.current_ua == f.lean_deg == 0.0
        assert f.n_per_kw is None and f.wind_pct is None and f.push_times is None
    assert ionwind_figures(replace(PAGE, gap_mm=20.0)).state == "wind"
    assert ionwind_figures(replace(PAGE, gap_mm=19.0)).state == "spark"
    # A gap that sparks before its wires make any ions.
    assert ionwind_figures(ionic_wind.Blower(11.0, 10.0, 12.0)).state == "spark"


def test_the_flame_s_gas_rises_at_about_what_buoyancy_gives_it():
    """Gas five times as thin as the room's air, over 3 cm: √(2·4·g·h)."""
    assert f"{math.sqrt(2 * 4 * ionic_wind.G_M_S2 * 0.03):.1f}" == f"{ionic_wind.FLAME_M_S:.1f}"


def test_the_engine_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"voltage_kv": 31.0}, "0 to 30"),
        ({"gap_mm": 9.0}, "10 to 100"),
        ({"onset_kv": math.nan}, "3 to 12"),
        ({"area_cm2": 1001.0}, "25 to 1000"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("ionwind")}
    assert list(found) == ["current", "wind", "wire", "share", "economy", "ion"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert f"{found['current'].expected:.1f}" == "93.5"
    assert f"{found['wind'].expected:.2f}" == "1.76"
    assert found["wire"].expected == 57.5 and f"{found['wire'].measured:.1f}" == "56.1"
    assert f"{found['share'].expected:.2f}" == "0.88"
    assert f"{found['economy'].expected:.2f}" == "6.67"
    assert f"{found['ion'].expected:.0f}" == "1856"
    f = ionwind_figures(PAGE)
    assert f"{f.force_mn:.1f}" == "18.7" and f"{f.power_w:.2f}" == "1.87"
    assert f"{f.power_w * f.wind_pct * 10:.1f}" == "16.5"


def test_the_sources_say_what_the_page_tells_of_them():
    quotes = {s.cite: s.quote for case in checks.CASES for s in case.sources}
    text = " ".join(quotes.values())
    for words in (
        "5-meter wingspan",
        "40,000 volts",
        "60 meters",
        "110 newtons",
        "2 newtons",
        "a few per cent",
        "within 10%",
        "Lc = 17 mm",
        "100-micron",
        "from 7 kV",
    ):
        assert words in text
