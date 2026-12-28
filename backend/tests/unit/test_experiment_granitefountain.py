"""A ton of stone on water: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: a metre of granite, 1440 kg and 14.1 kN, 0.55 bar on the socket's opening, Archimedes'
0.8 %; 90 L/min keeping a film of 0.307 mm, 0.31 in the paper; eight times the water for twice the film; two metres, 11.5 t, a film a fifth
thinner at twice the pressure; 0.27 mm with the water's inertia, thickest at 125 L/min; stone on stone 8.5 kN; the push of 50 N for three
seconds, 5.0 turns a minute, 26 cm/s, held back by 0.22 N; 11 minutes and 61 to a good third, the measured 220 s a third of the first.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import floating_granite_ball as e
from staunlabor.domain.experiments import granitefountain_figures

pytestmark = pytest.mark.unit

PAGE = e.Fountain()
UPRIGHT = replace(PAGE, axis="upright")
OFF = replace(PAGE, flow_l_min=0.0)
SHOWN = granitefountain_figures(PAGE)


def mm(film: float | None, digits: int = 3) -> str:
    assert film is not None
    return f"{film * 1000:.{digits}f}"


def test_the_page_s_ball_weighs_1440_kg_and_does_not_float():
    assert (PAGE.diameter_m, PAGE.flow_l_min, PAGE.push_n, PAGE.axis) == (1.0, 90.0, 50.0, "level")
    assert f"{SHOWN.mass_kg:.0f}" == "1440" and f"{SHOWN.weight_n / 1000:.1f}" == "14.1"
    assert e.GRANITE_KG_M3 / e.WATER_KG_M3 == 2.75
    # The cap in the water, summed disc by disc, and the water it pushes aside.
    n = 20_000
    depth = 0.5 * (1 - math.cos(e.RIM_RAD))
    discs = (depth * (i + 0.5) / n for i in range(n))
    cap = sum(math.pi * (0.25 - (0.5 - z) ** 2) * depth / n for z in discs)
    assert SHOWN.buoyancy_share == pytest.approx(cap * e.WATER_KG_M3 / SHOWN.mass_kg, rel=1e-6)
    assert f"{100 * SHOWN.buoyancy_share:.1f}" == "0.8"


def test_half_a_bar_carries_it_whatever_the_pump_presses():
    assert f"{SHOWN.mean_pa / 1e5:.2f}" == "0.55"
    # The opening of the socket: 0.26 m².
    assert f"{SHOWN.weight_n / SHOWN.mean_pa:.2f}" == "0.26"
    more = replace(PAGE, flow_l_min=180.0)
    assert granitefountain_figures(more).mean_pa == SHOWN.mean_pa
    for angle in (e.INLET_RAD, 0.2, 0.4):
        assert e.pressure_pa(more, angle) == pytest.approx(e.pressure_pa(PAGE, angle), rel=1e-12)
        assert e.pressure_pa(PAGE, angle) > e.pressure_pa(PAGE, angle + 0.1)
    assert e.pressure_pa(PAGE, e.RIM_RAD) == pytest.approx(0.0, abs=1e-9)
    assert e.pressure_pa(OFF, 0.3) == 0.0


def test_the_film_is_three_tenths_of_a_millimetre_and_grows_as_the_cube_root():
    assert mm(SHOWN.film_m) == "0.307" and mm(SHOWN.film_m, 2) == "0.31"
    measured, error = e.MEASURED_FILM_M
    assert (measured, error) == (0.30e-3, 0.05e-3)
    assert abs(SHOWN.film_m - measured) < error and abs(SHOWN.estimate_m - measured) < error
    thin = e.film_m(replace(PAGE, flow_l_min=10.0))
    assert e.film_m(replace(PAGE, flow_l_min=80.0)) == pytest.approx(2 * thin, rel=1e-12)
    assert mm(e.film_m(replace(PAGE, flow_l_min=18.0)), 2) == "0.18"


def test_a_ball_twice_as_wide_weighs_eight_times_as_much_on_a_film_a_fifth_thinner():
    big = granitefountain_figures(replace(PAGE, diameter_m=2.0))
    assert big.mass_kg == pytest.approx(8 * SHOWN.mass_kg, rel=1e-12) and f"{big.mass_kg / 1000:.1f}" == "11.5"
    assert mm(big.film_m, 2) == "0.24" and big.film_m / SHOWN.film_m == pytest.approx(2 ** (-1 / 3), rel=1e-12)
    assert f"{1 - big.film_m / SHOWN.film_m:.2f}" == "0.21"
    assert big.mean_pa == pytest.approx(2 * SHOWN.mean_pa, rel=1e-12) and f"{big.mean_pa / 1e5:.2f}" == "1.09"
    # The largest on the page.
    assert f"{granitefountain_figures(replace(PAGE, diameter_m=2.7)).mass_kg / 1000:.0f}" == "28"


def test_with_the_water_s_inertia_more_water_ends_by_lifting_less():
    assert mm(SHOWN.estimate_m, 2) == "0.27" and f"{SHOWN.most_flow_l_min:.0f}" == "125"
    # Of what the shear carries at that film, the pull takes a good third.
    assert f"{1 - (SHOWN.estimate_m / SHOWN.film_m) ** 3:.2f}" == "0.35"
    for diameter in (0.6, 1.0, 1.5):
        ball = replace(PAGE, diameter_m=diameter)
        most = e.most_flow_l_min(ball)
        if most > e.FLOW_L_MIN[1]:
            continue
        films = [e.estimate_m(replace(ball, flow_l_min=most * k)) for k in (0.9, 1.0, 1.1)]
        assert films[1] > films[0] and films[1] > films[2]
    # The assumed hole, 2.5 cm in radius; at its edge the formula asks for less than a vacuum's pressure.
    assert f"{100 * 0.5 * math.sin(e.INLET_RAD):.1f}" == "2.5"
    ring = 1 / math.sin(e.INLET_RAD) ** 2 - 1 / math.sin(e.RIM_RAD) ** 2
    suction = 27 * e.WATER_KG_M3 * 1.5e-3**2 / (140 * math.pi**2 * SHOWN.estimate_m**2 * 0.25) * ring
    push = e.pressure_pa(PAGE, e.INLET_RAD) * (SHOWN.film_m / SHOWN.estimate_m) ** 3
    assert push - suction < -101_325
    # Little water, little inertia.
    low = replace(PAGE, flow_l_min=5.0)
    assert e.estimate_m(low) == pytest.approx(e.film_m(low), rel=3e-3)


def test_a_push_sets_it_turning_and_the_film_holds_it_back_with_a_fifth_of_a_newton():
    assert e.PUSH_S == 3.0
    assert f"{SHOWN.pushed_rad_s * 30 / math.pi:.1f}" == "5.0" and f"{SHOWN.pushed_rad_s * 50:.0f}" == "26"
    assert f"{SHOWN.hold_n:.2f}" == "0.22"
    # A hand's push against stone on stone, about either axis: the friction's arm is no shorter than 0.4 of the radius.
    assert f"{SHOWN.friction_n / 1000:.1f}" == "8.5" and e.FRICTION == 0.6
    lightest = granitefountain_figures(replace(OFF, diameter_m=e.DIAMETER_M[0]))
    assert 0.4 * lightest.friction_n > 5 * e.PUSH_N[1]


def test_the_turning_dies_away_in_eleven_minutes_or_an_hour_and_really_three_times_as_fast():
    upright = granitefountain_figures(UPRIGHT)
    assert f"{SHOWN.tau_s / 60:.0f}" == "11" and f"{upright.tau_s / 60:.0f}" == "61"
    assert f"{upright.tau_s / SHOWN.tau_s:.1f}" == "5.4"
    # Measured about a level axis: 220 s, a third.
    assert e.MEASURED_TAU_S == 220.0 and f"{SHOWN.tau_s / e.MEASURED_TAU_S:.1f}" == "3.1"
    # Followed for some 40 turns, the first in 4 s: about five minutes.
    turned = 2 * math.pi / 4 * e.MEASURED_TAU_S * (1 - math.exp(-e.MEASURED_FOR_S / e.MEASURED_TAU_S))
    assert turned / (2 * math.pi) == pytest.approx(40, abs=0.5) and round(e.MEASURED_FOR_S / 60) == 5
    # Half an hour after: 7 and 61 per cent.
    assert f"{100 * e.course(PAGE, 1.0, 0.0, e.WATCH_S):.0f}" == "7"
    assert f"{100 * e.course(UPRIGHT, 1.0, 0.0, e.WATCH_S):.0f}" == "61"
    # What the leaving water could carry off, ρ·Q·R², is as large as the shear's c.
    shear = 2 / 5 * SHOWN.mass_kg * 0.25 / SHOWN.tau_s
    assert 1 < e.WATER_KG_M3 * 1.5e-3 * 0.25 / shear < 2


def test_the_drag_is_the_shear_summed_over_the_cap():
    n = 400
    for ball, axis in ((PAGE, (1.0, 0.0, 0.0)), (UPRIGHT, (0.0, 0.0, 1.0))):
        total = 0.0
        for i in range(n):
            theta = e.RIM_RAD * (i + 0.5) / n
            for k in range(72):
                phi = 2 * math.pi * k / 72
                normal = (math.sin(theta) * math.cos(phi), math.sin(theta) * math.sin(phi), -math.cos(theta))
                arm2 = 1 - sum(a * b for a, b in zip(axis, normal, strict=True)) ** 2
                total += arm2 * math.sin(theta) * e.RIM_RAD / n * 2 * math.pi / 72
        drag = e.WATER_PA_S * 0.5**4 * total / SHOWN.film_m
        shown = granitefountain_figures(ball)
        assert 2 / 5 * shown.mass_kg * 0.25 / shown.tau_s == pytest.approx(drag, rel=1e-5)


def test_the_course_is_the_same_in_one_step_or_in_many():
    whole = e.course(PAGE, 0.3, 3.0, 100.0)
    omega, left = 0.3, 3.0
    for _ in range(1000):
        omega = e.course(PAGE, omega, left, 0.1)
        left = max(0.0, left - 0.1)
    assert omega == pytest.approx(whole, rel=1e-9)
    assert e.course(PAGE, 0.0, 0.0, 50.0) == 0.0


def test_with_the_pump_off_it_lies_on_stone():
    dry = granitefountain_figures(OFF)
    assert dry.film_m is None and dry.estimate_m is None and dry.tau_s is None
    assert dry.pushed_rad_s == 0.0 and dry.hold_n == 0.0
    assert e.course(OFF, 0.5, 3.0, 0.1) == 0.0


def test_the_maker_s_ball_in_munich_needs_little_more_than_the_mean_pressure():
    # German Wikipedia, "Steinkugel": two metres, 200 L/min at 1.2 bar; the docs name it.
    munich = granitefountain_figures(replace(PAGE, diameter_m=2.0, flow_l_min=200.0))
    assert munich.mean_pa / 1e5 < 1.2 < e.pressure_pa(replace(PAGE, diameter_m=2.0), e.INLET_RAD) / 1e5


def test_it_refuses_what_is_out_of_bounds():
    for bad in ({"diameter_m": 0.5}, {"diameter_m": math.nan}, {"flow_l_min": -1.0}, {"flow_l_min": 201.0}):
        with pytest.raises(ValueError, match=r"across|presses"):
            replace(PAGE, **bad)
    with pytest.raises(ValueError, match="10 to 100"):
        replace(PAGE, push_n=0.0)
    with pytest.raises(ValueError, match="axis"):
        replace(PAGE, axis="slanted")
    for angle in (0.0, 0.7):
        with pytest.raises(ValueError, match="inlet"):
            e.pressure_pa(PAGE, angle)
    with pytest.raises(ValueError, match="naught or more"):
        e.course(PAGE, -0.1, 0.0, 1.0)


def test_the_docs_correct_two_of_the_paper_s_asides():
    # The submerged area, "approximately 1.5 m²" there, and the submerged share at 0.60 rad, "0.0069".
    assert f"{2 * math.pi * 0.25 * (1 - math.cos(e.RIM_RAD)):.2f}" == "0.28"
    c = math.cos(0.60)
    share = (2 + c) * (1 - c) ** 2 / 4
    assert f"{share:.4f}" == "0.0215" and f"{share / math.pi:.4f}" == "0.0069"


def test_its_checks_hold():
    found = {r.key: r for r in results("granitefountain")}
    assert list(found) == ["virginia", "weight", "film", "thin", "inertia", "turning"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['virginia'].measured / 1000:.1f}" == "26.8"
    assert f"{found['weight'].measured:.0f}" == "13529"
    assert mm(found["thin"].measured) == "0.179" and mm(found["inertia"].measured, 4) == "0.2655"
    assert f"{found['turning'].measured:.4f}" == "0.2149"
