"""The dancing drop's engine against what its page says.

Every figure in the page's prose is asserted here; the vapour film is held to
the lubrication balance it is drawn from, written out again; the stepped drop
to the quadrature of the same rate law and to the tests' own Runge–Kutta
(``tests/unit/ode.py``) in the radius itself; the five check cases to the
numbers their words give.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import leidenfrost as lf
from staunlabor.domain.experiments import leidenfrost_figures
from staunlabor.domain.experiments.constants import G
from tests.unit.ode import rk4
from tests.unit.written_files import load_script

pytestmark = pytest.mark.unit

PLATE = lf.Hotplate()


def _volume_ul(radius_m: float) -> float:
    return 4 / 3 * math.pi * radius_m**3 * 1e9


def test_the_exhibit_lets_a_2_mm_drop_of_34_ul_fall_on_a_plate_at_250_c_whose_point_is_193_c():
    assert PLATE.radius_m == 0.002 and PLATE.leidenfrost_c == 193.0
    assert lf.PLATE_C == 250.0
    assert round(_volume_ul(PLATE.radius_m)) == 34


def test_water_and_its_vapour_are_nist_s_and_a_drop_stays_round_below_2_5_mm():
    assert (lf.WATER_DENSITY, lf.SURFACE_TENSION) == (958.37, 0.058917)
    assert pytest.approx((2675.5 - 419.06) * 1e3, rel=1e-12) == lf.LATENT_J_KG
    # The legend's 2256 kJ/kg and 958 kg/m³; the capillary length's 2.5 mm.
    assert round(lf.LATENT_J_KG / 1000) == 2256 and round(lf.WATER_DENSITY) == 958
    assert round(lf.capillary_length_m() * 1000, 1) == 2.5
    # The vapour of Sobac et al.'s case at 370 °C, at the film's 235 °C.
    assert lf.film_c(370.0) == 235.0
    # The film's mean temperature, halfway: 175 °C over the plate at 250 °C, a row of the table.
    assert lf.film_c(250.0) == 175.0
    assert lf.vapour(250.0) == lf.Vapour(density=0.49313, viscosity=1.5192e-05, conductivity=0.031104)
    halfway = lf.vapour(275.0)
    assert halfway.conductivity == pytest.approx((0.031104 + 0.033439) / 2, rel=1e-12)


def test_at_250_c_the_drop_floats_on_62_um_of_vapour_and_lives_148_s():
    f = leidenfrost_figures(PLATE, 250.0)
    assert f.floats
    assert round(f.lifetime_s) == 148
    assert f.film_m is not None and round(f.film_m * 1e6) == 62
    # 89 % of its heat comes through the film, the rest round the drop.
    assert f.film_share is not None and round(100 * f.film_share) == 89
    assert round(f.shrink_m_s * 1e6, 1) == 9.7
    assert round(f.evaporation_number * 1e7, 1) == 4.3


def test_the_lifetime_peaks_at_the_point_at_225_s_and_just_below_it_the_drop_is_gone_in_half_a_second():
    f = leidenfrost_figures(PLATE, 250.0)
    assert round(f.peak_s) == 225
    assert f.peak_s == lf.lifetime_s(PLATE, 193.0)
    assert round(f.touching_s, 2) == 0.52
    assert lf.lifetime_s(PLATE, 192.9) == pytest.approx(f.touching_s, rel=2e-3)
    assert round(f.peak_s / f.touching_s) == 436
    # 52 µm of film at the point.
    assert round(lf.film_m(193.0, PLATE.radius_m) * 1e6) == 52


def test_across_the_point_the_heat_into_the_drop_falls_73_fold_from_3_7_mw_to_51_kw_a_square_metre():
    below = lf.underside_flux_w_m2(PLATE, 192.9, PLATE.radius_m)
    above = lf.underside_flux_w_m2(PLATE, 193.0, PLATE.radius_m)
    assert round(below / 1e6, 1) == 3.7
    assert round(above / 1e3) == 51
    assert round(below / above) == 73
    assert round(leidenfrost_figures(PLATE, 250.0).flux_w_m2 / 1e3) == 75
    assert lf.underside_flux_w_m2(PLATE, 150.0, PLATE.radius_m) == 2e6
    # Across the film it is k·ΔT/e: the same conduction that sets the evaporation, J = q/L.
    v = lf.vapour(250.0)
    assert lf.underside_flux_w_m2(PLATE, 250.0, 0.002) == pytest.approx(
        v.conductivity * 150 / lf.film_m(250.0, 0.002), rel=1e-15
    )


def test_touching_at_120_and_150_c_the_drop_boils_away_in_2_4_and_1_0_s():
    # The coarse touch: a pool three times the drop's radius, 40 000 W/(m²·K).
    assert (lf.SPREAD, lf.CONTACT_HTC) == (3.0, 40_000.0)
    assert round(lf.lifetime_s(PLATE, 120.0), 1) == 2.4
    assert round(lf.lifetime_s(PLATE, 150.0), 2) == 0.96
    assert not lf.floats(PLATE, 150.0)
    # The radius falls at a steady speed: twice the heat, twice as soon.
    assert lf.lifetime_s(PLATE, 120.0) == pytest.approx(2 * lf.lifetime_s(PLATE, 140.0), rel=1e-12)
    assert lf.contact_speed_m_s(150.0) == pytest.approx(
        lf.SPREAD**2 * lf.CONTACT_HTC * 50 / (4 * lf.WATER_DENSITY * lf.LATENT_J_KG), rel=1e-15
    )


def test_hotter_plates_shorten_the_floating_drop_s_life_never_to_the_touching_drop_s():
    assert round(lf.lifetime_s(PLATE, 280.0)) == 126
    assert round(lf.lifetime_s(PLATE, 400.0)) == 77
    assert round(lf.film_m(400.0, PLATE.radius_m) * 1e6) == 85
    lives = [lf.lifetime_s(PLATE, c) for c in range(193, 401)]
    assert all(b < a for a, b in itertools.pairwise(lives))
    touching = [lf.lifetime_s(PLATE, c) for c in range(105, 193)]
    assert max(touching) < min(lives) / 7
    assert round(max(touching), 1) == 9.6


def test_the_film_stays_within_the_30_to_100_um_biance_measured_over_the_page_s_plates_and_drops():
    films = [lf.film_m(c, r / 10000) for c in range(193, 401, 5) for r in range(5, 26)]
    assert min(films) > 30e-6 and max(films) < 100e-6
    assert round(min(films) * 1e6) == 37 and round(max(films) * 1e6) == 90


def test_the_film_s_pressure_carries_the_drop_s_weight():
    """e⁴ = 9μ·k·ΔT·r/(8ρ_v·L·ρ_w·g), written out again; and the same through
    the lubrication flow: the mean overpressure under the drop, 3μ·w·r²/(2e³)
    with w = k·ΔT/(ρ_v·L·e), times the drop's width πr², is its weight."""
    for plate_c, r in ((193.0, 0.0005), (250.0, 0.002), (400.0, 0.003)):
        v = lf.vapour(plate_c)
        dt = plate_c - lf.SATURATION_C
        e = lf.film_m(plate_c, r)
        quartic = 9 * v.viscosity * v.conductivity * dt * r / (8 * v.density * lf.LATENT_J_KG * lf.WATER_DENSITY * G)
        assert e**4 == pytest.approx(quartic, rel=1e-12)
        w = v.conductivity * dt / (v.density * lf.LATENT_J_KG * e)
        force = math.pi * r**2 * 3 * v.viscosity * w * r**2 / (2 * e**3)
        assert force == pytest.approx(4 / 3 * math.pi * r**3 * lf.WATER_DENSITY * G, rel=1e-12)


def test_the_film_grows_as_the_quarter_power_of_e_and_of_the_radius():
    r = PLATE.radius_m
    for low, high in ((193.0, 250.0), (250.0, 400.0)):
        ratio = lf.film_m(high, r) / lf.film_m(low, r)
        assert ratio == pytest.approx((lf.evaporation_number(high) / lf.evaporation_number(low)) ** 0.25, rel=1e-12)
    assert lf.film_m(250.0, 16 * r) == pytest.approx(2 * lf.film_m(250.0, r), rel=1e-12)
    assert lf.film_m(250.0, 0.0) == 0.0


def test_the_evaporation_number_at_370_c_is_sobac_s_1_21e_6_to_0_4_percent():
    e = lf.evaporation_number(370.0)
    assert round(e * 1e6, 3) == 1.214
    assert round(100 * (e / 1.21e-6 - 1), 2) == 0.37
    # The trick's figure at the exhibit's point, 193 °C.
    assert round(leidenfrost_figures(PLATE, 250.0).evaporation_number * 1e7, 1) == 4.3
    assert round(lf.evaporation_number(193.0) * 1e7, 1) == 2.1


def test_through_the_film_comes_a_larger_share_of_a_larger_drop_s_heat():
    shares = [lf.film_share(250.0, r / 10000) for r in range(2, 31)]
    assert all(b > a for a, b in itertools.pairwise(shares))
    assert round(100 * lf.film_share(250.0, 0.0005)) == 74
    assert lf.film_share(250.0, 0.002) == pytest.approx(
        lf.shrink_m_s(PLATE, 250.0, 0.002) ** -1 * lf._film_rate(250.0) / (4 * lf.film_m(250.0, 0.002)), rel=1e-12
    )


def test_a_tenth_of_a_millilitre_at_300_c_lives_189_s_here_against_230_s_in_sobac_s_fuller_model():
    r = (3 * 1e-7 / (4 * math.pi)) ** (1 / 3)
    tau = lf.lifetime_s(PLATE, 300.0, r)
    assert round(tau) == 189
    assert round(100 * (1 - tau / 230)) == 18


def test_the_steps_meet_the_quadrature_of_the_same_law():
    for plate, plate_c in (
        (PLATE, 250.0),
        (PLATE, 193.0),
        (lf.Hotplate(radius_m=0.0005), 400.0),
        (lf.Hotplate(radius_m=0.003), 300.0),
    ):
        gone = lf.run(plate, plate_c, (), 600.0).gone_s
        # The end within the last step, where r² is nearly straight: to a
        # fraction of a millisecond.
        assert gone is not None
        assert gone == pytest.approx(lf.lifetime_s(plate, plate_c), abs=5e-4)
    # Simpson's 256 pieces against 4096: the quadrature itself to 10⁻⁹.
    fine = replace(PLATE)
    coarse = lf.lifetime_s(fine, 250.0)
    many = lf.QUADRATURE_PIECES
    try:
        lf.QUADRATURE_PIECES = 4096
        assert lf.lifetime_s(fine, 250.0) == pytest.approx(coarse, rel=1e-9)
    finally:
        lf.QUADRATURE_PIECES = many


def test_the_stepped_radius_follows_the_tests_own_runge_kutta_in_the_radius_itself():
    run = lf.run(PLATE, 250.0, (), 100.0)

    def rate(_t: float, y: list[float]) -> list[float]:
        return [-lf.shrink_m_s(PLATE, 250.0, y[0])]

    # A sample every 0.1 s in both: the page's every tenth step, the tests' every hundredth.
    trace = rk4(rate, [PLATE.radius_m], 0.001, 100.0, sample_every=100)
    assert len(trace.t) == len(run.t_s) == 1001
    for r, stepped in zip(trace.states[0], run.radius_m, strict=True):
        assert stepped == pytest.approx(r, rel=1e-9)


def test_touching_the_radius_falls_at_a_steady_speed_and_the_run_ends_where_it_says():
    run = lf.run(PLATE, 150.0, (), 2.0)
    assert run.gone_s == pytest.approx(lf.lifetime_s(PLATE, 150.0), rel=1e-12)
    speed = lf.contact_speed_m_s(150.0)
    assert run.radius_m[5] == pytest.approx(PLATE.radius_m - 0.5 * speed, rel=1e-12)


def test_a_floating_drop_on_a_plate_turned_below_the_point_touches_and_is_gone_within_a_second():
    run = lf.run(PLATE, 250.0, (lf.Turn(20.0, 150.0),), 25.0)
    at = run.t_s.index(20.0)
    assert run.gone_s is not None and 20.0 < run.gone_s < 21.0
    assert run.gone_s - 20.0 == pytest.approx(run.radius_m[at] / lf.contact_speed_m_s(150.0), abs=lf.STEP_S)
    assert run.plate_c[at - 1] == 250.0 and run.plate_c[at] == 150.0
    assert run.radius_m[-1] == 0.0


def test_a_touching_drop_lifted_by_a_plate_turned_up_floats_on_for_the_rest_of_its_life():
    run = lf.run(PLATE, 150.0, (lf.Turn(0.3, 250.0),), 200.0)
    lifted = run.radius_m[run.t_s.index(0.3)]
    assert lifted == pytest.approx(PLATE.radius_m - 0.3 * lf.contact_speed_m_s(150.0), rel=1e-12)
    assert run.gone_s == pytest.approx(0.3 + lf.lifetime_s(PLATE, 250.0, lifted), rel=1e-5)


def test_a_drop_that_outlives_the_run_has_no_end():
    run = lf.run(lf.Hotplate(radius_m=0.003), 193.0, (), 20.0)
    assert run.gone_s is None
    assert run.radius_m[-1] > 0
    assert len(run.t_s) == 201


def test_the_step_ends_the_drop_within_it_and_leaves_a_gone_drop_gone():
    radius, ended = lf.step(PLATE, 250.0, 2e-6, lf.STEP_S)
    assert radius == 0.0 and ended is not None and 0 < ended < 1
    assert lf.step(PLATE, 250.0, 0.0, lf.STEP_S) == (0.0, None)
    radius, ended = lf.step(PLATE, 150.0, 1e-5, lf.STEP_S)
    assert radius == 0.0 and ended == pytest.approx(1e-5 / (lf.contact_speed_m_s(150.0) * lf.STEP_S), rel=1e-12)


@pytest.mark.parametrize(
    "change",
    [{"leidenfrost_c": 110.0}, {"leidenfrost_c": 400.0}, {"radius_m": 0.0001}, {"radius_m": 0.004}],
)
def test_the_hotplate_refuses_what_it_cannot_be(change: dict[str, float]):
    with pytest.raises(ValueError):
        replace(PLATE, **change)


def test_the_engine_refuses_plates_drops_and_runs_it_cannot_take():
    with pytest.raises(ValueError, match="a plate from"):
        lf.lifetime_s(PLATE, 100.0)
    with pytest.raises(ValueError):
        lf.floats(PLATE, 600.0)
    with pytest.raises(ValueError):
        lf.film_m(250.0, -1e-3)
    with pytest.raises(ValueError):
        lf.shrink_m_s(PLATE, 250.0, 0.0)
    with pytest.raises(ValueError):
        lf.film_share(250.0, 0.0)
    with pytest.raises(ValueError):
        lf.underside_flux_w_m2(PLATE, 250.0, 0.0)
    with pytest.raises(ValueError):
        lf.lifetime_s(PLATE, 250.0, 0.0)
    with pytest.raises(ValueError):
        lf.run(PLATE, 250.0, (), 0.0)
    with pytest.raises(ValueError):
        lf.run(PLATE, 250.0, (), 10.0, step_s=0.1)
    with pytest.raises(ValueError):
        lf.run(PLATE, 250.0, (lf.Turn(-1.0, 200.0),), 10.0)
    with pytest.raises(ValueError):
        lf.run(PLATE, 250.0, (lf.Turn(1.0, 50.0),), 10.0)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("leidenfrost")
    assert [r.key for r in results] == ["point", "number", "film", "scaling", "lifetime"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases: the peak at 193 °C on the chart's half degrees;
    # E = 1.214·10⁻⁶, 0.37 % over Sobac et al.'s three digits; 62.49 µm of film;
    # 1.365 times as thick at 400 °C; 148.41 s, against 230 s for their 0.1 ml at 300 °C.
    assert by_key["point"].measured == 193.0
    assert round(by_key["number"].measured * 1e6, 3) == 1.214
    assert round(100 * by_key["number"].deviation, 2) == 0.37
    assert round(by_key["film"].measured * 1e6, 2) == 62.49
    assert round(by_key["scaling"].measured, 3) == 1.365
    assert round(by_key["lifetime"].measured, 2) == 148.41
    assert by_key["lifetime"].deviation < 1e-6


def test_the_browser_s_cases_cross_every_branch_the_page_can_reach():
    stored = json.loads(load_script("write-experiments-cases.py").TARGET.read_text(encoding="utf-8"))["leidenfrost"]
    floats = {f for h in stored["hotplates"] for f in h["floats"]}
    assert floats == {True, False}, "floating and touching"
    ends = [s["step"][1] for h in stored["hotplates"] for s in h["steps"]]
    assert None in ends and any(e is not None for e in ends), "steps that end the drop and steps that do not"
    gone = [r["run"]["gone_s"] for r in stored["runs"]]
    assert None in gone and any(g is not None for g in gone), "a drop gone, and one outliving its run"
    assert any(r["turns"] for r in stored["runs"]), "a hand on the knob"
