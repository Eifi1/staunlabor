"""When a gas turns liquid: every figure the page's words state, the atoms' own laws (energy, momentum, the bath, the squeeze),
the recorded squeezes, and van der Waals' curve with Maxwell's line."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gas_condensation as e

#: What the page quotes from its sources: argon's boiling pressure at 120 K and carbon dioxide's at 0 °C, bar (NIST's tables), and
#: critical temperatures, °C (Wikipedia, "Critical point (thermodynamics)").
ARGON_120_K_BAR = 12.130
CO2_0_C_BAR = 34.851
NITROGEN_C, OXYGEN_C, CO2_C, WATER_C = -146.9, -118.6, 31.04, 373.946


def _rows(rows: tuple[tuple[float, float, float, float], ...]) -> dict[float, tuple[float, float, float]]:
    return {width: (volume, bar, crowded) for width, volume, bar, crowded in rows}


def _push(run: e.Run) -> list[float]:
    return [sum(run.v[k::3]) for k in range(3)]


def test_the_page_s_numbers_of_the_box() -> None:
    assert e.ATOMS == 216
    assert e.WIDTH_NM[0] / e.WIDTH_NM[1] < 0.5
    # A second of the film, 1200 steps, and the button's 2400; a step.
    assert f"{1200 * e.STEP * e.UNIT_NS:.3f}" == "0.024"
    assert f"{2400 * e.STEP * e.UNIT_NS:.2f}" == "0.05"
    assert f"{e.STEP * e.UNIT_NS * 1e6:.0f}" == "20"
    assert pytest.approx(1 / 5000) == e.SQUEEZE
    assert f"{e.CUT * e.SIGMA_NM:.2f}" == "0.85"
    assert f"{e.NEAR * e.SIGMA_NM:.2f}" == "0.51"
    assert e.CROWD == 6
    assert round(e.WARM_K - 273.15) == -93
    assert (e.COOL_K, e.WARM_K) == (120.0, 180.0)


def test_the_well_s_depth_puts_the_critical_temperature_where_argon_s_is() -> None:
    assert f"{e.EPS_K:.1f}" == "139.8"
    assert f"{e.CRITICAL * e.EPS_K:.1f}" == "150.7"
    # The mean energy of motion, in units of one neighbour's hold.
    assert f"{1.5 * 120 / e.EPS_K:.1f}" == "1.3"
    assert f"{1.5 * 180 / e.EPS_K:.1f}" == "1.9"
    # The coldest bath is warmer than the model's triple point, about 0.65 ε/k (arXiv:1001.2681).
    assert e.KELVIN[0] > 0.65 * e.EPS_K


def test_the_recorded_squeezes_say_what_the_page_says() -> None:
    warm, cool = _rows(e.WARM), _rows(e.COOL)
    pressures = [bar for _, _, bar, _ in e.WARM]
    assert pressures == sorted(pressures)
    assert (f"{pressures[0]:.0f}", f"{pressures[-1]:.0f}") == ("12", "93")
    assert f"{warm[3.6][1]:.1f}" == "75.2"
    # Warm, too few atoms crowd for a drop, even in the narrowest box; cool, more than half do there.
    assert warm[3.2][2] < 0.25 and cool[3.2][2] > 0.5
    highest = max(cool.values(), key=lambda row: row[1])
    assert f"{highest[1]:.0f}" == "19"
    assert cool[4.0][1] < highest[1] and cool[3.2][1] < cool[3.6][1] < cool[4.0][1]
    assert f"{cool[4.0][1]:.0f}" == "17"
    assert f"{ARGON_120_K_BAR:.1f}" == "12.1"
    # The box's volume belongs to its width.
    for width, volume, _, _ in e.COOL + e.WARM:
        assert volume == pytest.approx((width * 1e-9) ** 3 * e.AVOGADRO / e.ATOMS * 1000, abs=5e-5)


def test_the_resting_gas_starts_evenly_at_the_temperature_set() -> None:
    run = e.begin(e.Setup())
    assert run.reading.kelvin == pytest.approx(120.0)
    assert run.reading.crowded == 0.0
    assert max(map(abs, _push(run))) < 1e-9
    assert len(run.x) == len(run.v) == 3 * e.ATOMS


def test_without_the_bath_the_energy_keeps(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(e, "BATH", 1e30)
    setup = e.Setup(kelvin=150.0, width_nm=4.0)
    run = e.advance(e.begin(setup), setup, 100)
    before = run.motion + run.stored
    after = e.advance(run, setup, 400)
    assert after.motion != pytest.approx(run.motion, rel=1e-3)
    assert after.motion + after.stored == pytest.approx(before, abs=0.005 * run.motion)
    assert max(map(abs, _push(after))) < 1e-8


def test_the_forces_add_up_from_every_pair_in_the_box() -> None:
    setup = e.Setup(kelvin=120.0, width_nm=3.6)
    run = e.advance(e.begin(setup), setup, 150)
    force, stored = [0.0] * 3, 0.0
    for j in range(1, e.ATOMS):
        d = [run.x[k] - run.x[3 * j + k] for k in range(3)]
        d = [c - run.box * round(c / run.box) for c in d]
        r2 = sum(c * c for c in d)
        if r2 < e.CUT**2:
            pull = 24 * (2 / r2**6 - 1 / r2**3) / r2
            force = [f + pull * c for f, c in zip(force, d, strict=True)]
            stored += 4 * (1 / r2**6 - 1 / r2**3) - e.SHIFT
    assert run.f[:3] == pytest.approx(force, rel=1e-9)
    assert stored < 0


def test_the_bath_and_the_squeeze_reach_what_is_set() -> None:
    run = e.begin(e.Setup(kelvin=120.0, width_nm=4.0))
    warm = e.Setup(kelvin=200.0, width_nm=3.8)
    after = e.advance(run, warm, 800)
    assert after.box == pytest.approx(3.8 / e.SIGMA_NM, rel=1e-12)
    assert after.reading.kelvin == pytest.approx(200.0, rel=0.05)
    # A step changes the width by one part in 5000 at most; the run handed in stays as it was.
    one = e.advance(run, warm, 1)
    assert one.box / run.box == pytest.approx(1 - e.SQUEEZE, rel=1e-12)
    assert run.steps == 0 and run.box == pytest.approx(4.0 / e.SIGMA_NM)


def test_a_cold_narrow_box_is_pulled_together() -> None:
    setup = e.Setup(kelvin=100.0, width_nm=3.2)
    reading = e.advance(e.begin(setup), setup, 1200).reading
    assert reading.bar < 0
    assert reading.crowded > 0.5


def test_van_der_waals_critical_point_is_near_the_measured_one() -> None:
    kelvin, bar = e.vdw_critical()
    assert f"{kelvin - 273.15:.1f}" == "30.4"
    assert f"{bar:.1f}" == "73.9"
    # There the curve is level and bends neither way.
    v, h = 3 * e.CO2_B, 1e-4
    left, middle, right = (e.vdw_bar(kelvin, v + d) for d in (-h, 0.0, h))
    assert middle == pytest.approx(bar)
    assert left - middle == pytest.approx(0, abs=1e-3) and middle - right == pytest.approx(0, abs=1e-3)


def test_maxwell_s_line_cuts_off_equal_areas() -> None:
    bar, liquid, gas = e.vdw_saturation(273.15)
    assert f"{bar:.1f}" == "47.8"
    assert f"{CO2_0_C_BAR:.1f}" == "34.9"
    assert e.vdw_bar(273.15, liquid) == pytest.approx(bar) and e.vdw_bar(273.15, gas) == pytest.approx(bar)
    n = 20_000
    step = (gas - liquid) / n
    over = [e.vdw_bar(273.15, liquid + (k + 0.5) * step) - bar for k in range(n)]
    assert sum(d for d in over if d > 0) == pytest.approx(-sum(d for d in over if d < 0), rel=1e-5)
    # The chart's axes hold it: half a litre a mole, 120 bar.
    assert gas < 0.5 and bar < 120
    # Warmer, the line grows short, until liquid and gas are one.
    widths = [g - f for _, f, g in map(e.vdw_saturation, (230.0, 273.15, 290.0, 303.0))]
    assert widths == sorted(widths, reverse=True)


def test_the_everyday_gases_stand_where_the_page_puts_them() -> None:
    room = 20.0
    assert room > OXYGEN_C > NITROGEN_C
    assert room < CO2_C < room + 12
    assert (f"{CO2_C:.0f}", f"{WATER_C:.0f}") == ("31", "374")


def test_the_settings_ends_and_what_lies_beyond() -> None:
    for kelvin in (94.9, 220.1, math.nan):
        with pytest.raises(ValueError, match="bath holds 95 to 220 K"):
            e.Setup(kelvin=kelvin)
    for width in (3.1, 7.6, math.inf):
        with pytest.raises(ValueError, match=r"3\.2 to 7\.5 nm wide"):
            e.Setup(width_nm=width)
    for seed in (-1, e.MOST_SEED + 1, 1.5, True):
        with pytest.raises(ValueError, match="seed is a whole number"):
            e.Setup(seed=seed)  # type: ignore[arg-type]
    run = e.begin(e.Setup())
    for steps in (-1, e.MOST_STEPS + 1, 1.5, True):
        with pytest.raises(ValueError, match="0 to 5000 steps"):
            e.advance(run, e.Setup(), steps)  # type: ignore[arg-type]
    for kelvin, volume in ((300.0, e.CO2_B), (0.0, 1.0)):
        with pytest.raises(ValueError, match="own"):
            e.vdw_bar(kelvin, volume)
    for kelvin in (229.0, 304.0):
        with pytest.raises(ValueError, match="critical temperature"):
            e.vdw_saturation(kelvin)


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("condensing")}
    assert list(found) == ["squeezed", "thin", "virial", "andrews", "pressure", "line"]
    for r in found.values():
        assert abs(r.deviation) <= r.tolerance, r.key
    assert f"{found['squeezed'].expected:.1f}" == "74.6"
    assert f"{found['thin'].expected:.2f}" == "7.55"
    assert f"{found['andrews'].expected:.2f}" == "304.07"
    assert f"{found['pressure'].expected:.1f}" == "73.8"
