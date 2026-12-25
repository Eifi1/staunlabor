"""Where X-rays come from, against the physics its page states.

Every figure in the page's sentences is asserted here: 100 keV and 12.4 pm at 100 kV; 7.4 J of braking rays, 0.16 J of
lines and 992 J of heat out of 1000; the rule's constant against what Los Alamos and Nicholas measured; Moseley's three
lines against the measured ones; the thresholds and 259 rays a million electrons; what 2.5 mm of aluminium leaves and
takes; the bone's shadow at 50 and 100 kV through 5 and 20 cm; the missing line at 60 kV; the refusals; and the checks'
figures held to their words. The sums are done again by another hand.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import xray_tube as engine
from staunlabor.domain.experiments import xraytube_figures as figures
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
SAID = words_of("en")["experiments"]["xraytube"]
MODEL = SAID["model"]

#: What the sources measured, for the sentences that name it: millionths a kilovolt (LA-4624), J of 1000 J (Nicholas).
LOS_ALAMOS = (0.22, 0.74)
NICHOLAS_J = 3.9


def test_the_page_starts_with_tungsten_at_100_kv():
    assert engine.Setup("tungsten", 100.0, 2.5, 5.0) == PAGE
    assert engine.BONE_CM == 1.0 and "1 cm of it is bone" in SAID["play"]["limb_hint"]


def test_no_ray_has_more_than_the_electrons_brought_and_no_wave_is_shorter_than_12_4_pm():
    assert f"{figures(PAGE).shortest_pm:.1f}" == "12.4" and "12.4 picometres" in MODEL["end_numbers"]
    h, c, e = 6.62607015e-34, 299_792_458.0, 1.602176634e-19
    assert h * c / e * 1e9 == pytest.approx(engine.HC_KEV_PM, rel=1e-8)
    for kv in (20.0, 69.5, 100.4, 150.0):
        seen = engine.channels(replace(PAGE, voltage_kv=kv))
        assert seen[0].kev == 5.5 and kv - 1 < seen[-1].kev < kv


def test_of_1000_j_7_4_become_braking_rays_and_0_16_lines_the_rest_is_heat():
    f = figures(PAGE)
    assert f"{f.brake_j:.1f}" == "7.4" and f"{f.line_j:.2f}" == "0.16" and 992.4 < f.heat_j < 992.5
    assert f.brake_j + f.line_j + f.heat_j == pytest.approx(1000, rel=1e-12)
    assert "7.4 J" in MODEL["kramers_numbers"] and "0.16 J" in MODEL["kramers_numbers"]
    # "About a hundredth": over the diagnostic voltages for tungsten 1.5 to 11.6 of a thousand.
    assert f"{figures(replace(PAGE, voltage_kv=20.0)).brake_j:.1f}" == "1.5"
    high = figures(replace(PAGE, voltage_kv=150.0))
    assert f"{high.brake_j + high.line_j:.1f}" == "11.6"
    # The rule's constant is a rough one: the measured are below it, Nicholas's above.
    assert engine.YIELD_PER_KV == 1e-6 and LOS_ALAMOS[1] < 1 < NICHOLAS_J / 1000 / (74 * 40) * 1e6
    assert f"{LOS_ALAMOS[0]} to {LOS_ALAMOS[1]} millionths" in MODEL["kramers_numbers"]


def test_the_channels_hold_all_the_energy_made_above_5_kev():
    """The braking rays' straight line integrated: ``k·Z·(U − 5)²`` from 5 keV up; the lines whole."""
    for metal, kv in itertools.product(engine.METALS, (20.0, 77.7, 150.0)):
        s = engine.Setup(metal, kv)
        z = engine.METALS[metal].z
        made = sum(c.made for c in engine.channels(s))
        lines = figures(s).line_j * kv / 1000
        assert made == pytest.approx(1e-6 * z * (kv - 5) ** 2 + lines, rel=1e-12)


def test_moseley_is_right_for_copper_and_too_low_for_tungsten():
    said = {"copper": ("8.00", "8.05"), "molybdenum": ("17.15", "17.48"), "tungsten": ("54.38", "59.32")}
    for metal, (law, measured) in said.items():
        f = figures(replace(PAGE, metal=metal))
        assert (f"{f.moseley_kev:.2f}", f"{f.line_kev:.2f}") == (law, measured)
    assert all(v in MODEL["moseley_numbers"] for v in ("8.00", "8.05", "17.15", "17.48", "54.4", "59.3"))
    copper, tungsten = (figures(replace(PAGE, metal=m)) for m in ("copper", "tungsten"))
    assert f"{100 * (1 - copper.moseley_kev / copper.line_kev):.1f}" == "0.6"
    assert f"{100 * (1 - tungsten.moseley_kev / tungsten.line_kev):.0f}" == "8"


def test_the_lines_come_only_above_the_threshold_259_rays_a_million_electrons_at_100_kv():
    assert f"{figures(PAGE).line_rays:.0f}" == "259" and "259 such rays" in MODEL["lines_numbers"]
    edge = engine.METALS["tungsten"].edge_kev
    assert f"{edge:.1f}" == "69.5"
    assert figures(replace(PAGE, voltage_kv=edge)).line_rays == 0.0
    assert 0 < figures(replace(PAGE, voltage_kv=70.0)).line_rays < 1
    # At twice the threshold the bracket is one: N₀, a ray a thousand electrons.
    assert f"{engine.lines_made(replace(PAGE, voltage_kv=2 * edge)):.5f}" == "0.00103"
    # Storm's abstract: the formula "agrees with calculation for U0<3"; his calculation, no measurement.
    assert "agrees with Storm’s calculation" in MODEL["lines_numbers"]
    # Storm's formula is his up to three times the threshold.
    assert not any(figures(replace(PAGE, voltage_kv=v)).rough for v in (20.0, 150.0))
    assert not figures(engine.Setup("molybdenum", 59.0)).rough and figures(engine.Setup("molybdenum", 61.0)).rough


def test_every_line_lies_below_its_metal_s_edge_and_the_first_is_the_strongest():
    for metal in engine.METALS.values():
        assert all(energy < metal.edge_kev for energy, _ in metal.lines)
        assert metal.lines[0][1] == max(part for _, part in metal.lines) == 100.0


def test_2_5_mm_of_aluminium_leave_42_percent_and_take_the_soft_rays():
    f = figures(PAGE)
    assert f"{100 * f.filter_share:.0f}" == "42"

    def soft(key: str) -> float:
        seen = engine.channels(PAGE)
        return sum(getattr(c, key) for c in seen if c.kev < 30) / sum(getattr(c, key) for c in seen)

    assert (f"{100 * soft('made'):.0f}", f"{100 * soft('filtered'):.0f}") == ("45", "11")
    assert "42% of the rays" in MODEL["filter_numbers"] and "45 to 11%" in MODEL["filter_numbers"]
    assert "share of that energy in rays below 30 keV" in MODEL["filter_numbers"]
    # "Almost all" of them would stay in the body: of what the unfiltered beam has below 30 keV, 5 cm let 2 % through.
    bare = [c for c in engine.channels(replace(PAGE, filter_mm=0.0)) if c.kev < 30]
    assert sum(c.flesh for c in bare) / sum(c.filtered for c in bare) < 0.03
    means = [figures(replace(PAGE, filter_mm=mm)).mean_kev for mm in (0.0, 2.5, 10.0)]
    assert means == sorted(means)


def test_the_bone_stands_out_more_at_50_kv_and_more_gets_through_at_100():
    thin = {kv: figures(replace(PAGE, voltage_kv=kv)) for kv in (50.0, 100.0)}
    assert f"{100 * thin[50.0].contrast:.0f}" == "72" and f"{100 * thin[100.0].contrast:.0f}" == "40"
    thick = {kv: figures(replace(PAGE, voltage_kv=kv, limb_cm=20.0)) for kv in (50.0, 100.0)}
    assert 6 < thick[100.0].flesh_share / thick[50.0].flesh_share < 7
    assert "72% less" in MODEL["contrast_numbers"] and "still 40%" in MODEL["contrast_numbers"]
    f = thin[100.0]
    assert f.contrast == pytest.approx(1 - f.bone_share / f.flesh_share, rel=1e-12)


def test_the_contrast_falls_with_the_voltage_for_tungsten():
    seen = [figures(replace(PAGE, voltage_kv=float(kv))).contrast for kv in range(20, 151, 5)]
    assert all(a > b for a, b in itertools.pairwise(seen))


def test_at_60_kv_the_braking_rays_pass_the_line_s_energy_and_the_line_is_missing():
    s = replace(PAGE, voltage_kv=60.0, filter_mm=0.0)
    assert figures(s).line_rays == 0.0 and s.voltage_kv > figures(s).line_kev
    for voltage in (100.0, 140.0):
        seen = {c.kev: c.made for c in engine.channels(replace(s, voltage_kv=voltage))}
        assert seen[59.5] > 1.2 * seen[60.5], "the line stands in the same channel"
    assert "59.3 keV" in SAID["sweet"]["sixty"] and "69.5 keV" in SAID["sweet"]["sixty"]


def test_the_coefficients_are_the_table_s_and_a_power_law_between():
    assert engine.per_cm("aluminium", 60.0) == pytest.approx(2.699 * 0.2778, rel=1e-12)
    assert engine.per_cm("bone", 20.0) == pytest.approx(1.92 * 4.001, rel=1e-12)
    assert engine.per_cm("flesh", 5.0) == pytest.approx(1.06 * 42.24, rel=1e-12)
    middle = engine.per_cm("flesh", math.sqrt(20 * 30))
    assert middle == pytest.approx(1.06 * math.sqrt(0.823 * 0.379), rel=1e-12)
    assert all(engine.per_cm("bone", e) > engine.per_cm("flesh", e) for e in (5.0, 30.0, 90.0, 150.0))


def test_the_engine_refuses_what_no_tube_can_be():
    with pytest.raises(ValueError, match="tungsten, molybdenum or copper"):
        engine.Setup(metal="lead")
    with pytest.raises(ValueError, match="20 to 150 kV"):
        engine.Setup(voltage_kv=19.9)
    with pytest.raises(ValueError, match="0 to 10 mm"):
        engine.Setup(filter_mm=math.nan)
    with pytest.raises(ValueError, match="2 to 25 cm"):
        engine.Setup(limb_cm=26.0)
    with pytest.raises(ValueError, match="5 to 150 keV"):
        engine.per_cm("bone", 151.0)


def test_the_six_checks_hold_and_say_their_figures():
    found = {r.key: r for r in results("xraytube")}
    assert list(found) == ["end", "share", "nicholas", "moseley", "lines", "shadow"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['end'].expected:.2f}" == "20.66" and round(found["end"].expected) == 21
    assert f"{found['share'].expected:.1f}" == "7.4"
    assert found["nicholas"].expected == pytest.approx(NICHOLAS_J)
    assert f"{found['nicholas'].measured:.2f}" == "2.96" and f"{found['nicholas'].deviation:.2f}" == "0.24"
    assert f"{found['moseley'].expected:.2f}" == "8.00"
    assert f"{found['lines'].expected:.0f}" == "259"
    assert f"{engine.ELECTRONS_PER_MA_S:.4e}" == "6.2415e+15"
    assert f"{100 * found['shadow'].expected:.2f}" == "62.48" and f"{100 * found['shadow'].measured:.1f}" == "62.5"
