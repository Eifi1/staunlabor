"""The Magdeburg hemispheres' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
50 cm hemispheres, 65.4 L inside, a seal's circle of 0.196 m² against a shell
of 0.393 m², nearly 20 kN emptied of all air, the weight of two tonnes; the air's
10 N on a square centimetre, some 10 tonnes on a square metre; the pump's 2 L a
stroke and 20 mL dead space, a share of 0.970 left a stroke, a tenth of the air
after 79 strokes and 17.9 kN, a hundredth after 304, never below 1003 Pa, just
under a hundredth; 23 horses at Watt's 800 N; Guericke's eight a side pulling
6.4 kN, too little for his 42 cm halves even half emptied; the Säntis' 2502 m,
74.7 kPa, 26 % less force; a sudden stroke's 3.5 K; the force against the shell
summed by quadrature; the pump's law against Boyle's law stroke by stroke; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import magdeburg, magdeburg_figures

pytestmark = pytest.mark.unit

PAGE = magdeburg.Hemispheres()


def test_the_page_s_hemispheres_are_50_cm_across_65_litres_inside():
    assert PAGE.diameter_m == 0.5 and PAGE.stroke_l == 2.0 and PAGE.dead_l == 0.02 and PAGE.altitude_m == 0.0
    f = magdeburg_figures(PAGE, 0, magdeburg.START_HORSES)
    assert f"{f.volume_l:.1f}" == "65.4"
    assert f"{f.area_m2:.3f}" == "0.196" and f"{f.shell_m2:.3f}" == "0.393"
    assert f.shell_m2 == pytest.approx(2 * f.area_m2, rel=1e-15)
    # Full of air: as much inside as outside, nothing holds the halves.
    assert f.inside_pa == f.outside_pa == 101_325.0 and f.left == 1.0
    assert f.force_n == 0.0 and not f.holds and f.horses_needed == 0


def test_emptied_of_all_air_they_hold_with_nearly_20_kn_the_weight_of_two_tonnes():
    f = magdeburg_figures(PAGE, 0, 8)
    assert f"{f.most_force_n / 1000:.1f}" == "19.9"
    assert f"{f.most_force_n:.0f}" == "19895"
    assert 2000 < f.most_force_n / magdeburg.G0 < 2050
    # 10 N on every square centimetre, some 10 tonnes on a square metre.
    assert f"{magdeburg.SEA_PA / 1e4:.1f}" == "10.1"
    assert 10_000 < magdeburg.SEA_PA / magdeburg.G0 < 10_500


def test_only_the_push_along_the_axis_counts_the_shell_sums_to_the_seal_s_circle():
    """``∫ (p₀ − p)·cos θ dA`` over the hemisphere by the midpoint rule in the
    angle from the axis, the ring at ``θ`` of area ``2π·r²·sin θ dθ``."""
    r, dp, rings = 0.25, 9.0e4, 20_000
    step = math.pi / 2 / rings
    summed = sum(
        dp * math.cos(t) * 2 * math.pi * r * r * math.sin(t) * step for t in ((k + 0.5) * step for k in range(rings))
    )
    assert magdeburg.force_n(PAGE, magdeburg.SEA_PA - dp) == pytest.approx(summed, rel=1e-8)
    # The shell itself, unweighted, is twice the circle.
    shell = sum(2 * math.pi * r * r * math.sin((k + 0.5) * step) * step for k in range(rings))
    assert shell == pytest.approx(magdeburg.shell_m2(PAGE), rel=1e-8)


def test_each_stroke_leaves_0_970_of_the_excess_a_tenth_after_79_strokes():
    assert f"{magdeburg.ratio(PAGE):.3f}" == "0.970"
    assert magdeburg.strokes_to(PAGE, 0.1) == 79
    assert magdeburg.pressure_pa(PAGE, 79) <= 0.1 * magdeburg.SEA_PA < magdeburg.pressure_pa(PAGE, 78)
    f = magdeburg_figures(PAGE, 79, 8)
    assert f"{100 * f.left:.1f}" == "10.0" and f.tenth_strokes == 79
    assert f"{f.force_n / 1000:.1f}" == "17.9"
    assert f"{f.weight_kg:.0f}" == "1827"
    # Exactly a tenth would be 17.9 kN too.
    assert f"{0.9 * f.most_force_n / 1000:.1f}" == "17.9"


def test_the_pump_never_gets_below_1003_pa_just_under_a_hundredth():
    assert f"{magdeburg.end_pa(PAGE):.0f}" == "1003"
    assert magdeburg.end_pa(PAGE) / magdeburg.SEA_PA == pytest.approx(0.02 / 2.02, rel=1e-15)
    assert f"{magdeburg.end_pa(PAGE) / magdeburg.SEA_PA:.4f}" == "0.0099"
    assert magdeburg.strokes_to(PAGE, 0.01) == 304
    assert magdeburg.strokes_to(PAGE, 0.0099) is None
    assert magdeburg.pressure_pa(PAGE, 100_000) == pytest.approx(magdeburg.end_pa(PAGE), rel=1e-12)
    assert all(magdeburg.pressure_pa(PAGE, n) > magdeburg.end_pa(PAGE) for n in (0, 10, 100, 500))
    f = magdeburg_figures(PAGE, 0, 8)
    assert f.limit_force_n == pytest.approx(f.most_force_n * (1 - 0.02 / 2.02), rel=1e-12)


def test_the_pump_s_law_is_boyle_s_stroke_by_stroke():
    """The air of the ball and of the dead space spread over ``V + v + d`` at
    the room's temperature: ``p′·(V + v + d) = p·V + p₀·d``."""
    v = magdeburg.volume_l(PAGE)
    p = magdeburg.SEA_PA
    for n in range(1, 200):
        p = (p * v + magdeburg.SEA_PA * PAGE.dead_l) / (v + PAGE.stroke_l + PAGE.dead_l)
        assert magdeburg.pressure_pa(PAGE, n) == pytest.approx(p, rel=1e-12)
    # Without a dead space: (V/(V + v))^n, 77 strokes to a tenth.
    bare = magdeburg.Hemispheres(dead_l=0.0)
    assert magdeburg.pressure_pa(bare, 77) == pytest.approx(magdeburg.SEA_PA * (v / (v + 2.0)) ** 77, rel=1e-12)
    assert magdeburg.strokes_to(bare, 0.1) == 77 and magdeburg.end_pa(bare) == 0.0


def test_23_horses_at_watt_s_800_n_part_the_halves_22_do_not():
    assert f"{magdeburg.HORSE_N:.2f}" == "800.68" and f"{magdeburg.HORSE_N:.1f}" == "800.7"
    assert pytest.approx(180 * 4.4482216152605, rel=1e-15) == magdeburg.HORSE_N
    held = magdeburg_figures(PAGE, 79, 22)
    parted = magdeburg_figures(PAGE, 79, 23)
    assert held.horses_needed == parted.horses_needed == 23
    assert held.holds and not parted.holds
    assert held.pull_n < held.force_n < parted.pull_n
    # A pull equal to the force only holds them; one horse more parts them.
    assert magdeburg.horses_needed(magdeburg.HORSE_N) == 2
    assert magdeburg.horses_needed(0.0) == 0 and magdeburg.horses_needed(1.0) == 1


def test_guericke_s_sixteen_pull_as_eight_too_little_for_his_42_cm_halves_even_half_emptied():
    eight = magdeburg.team_pull_n(8)
    assert f"{eight / 1000:.1f}" == "6.4"
    guericke = magdeburg.Hemispheres(diameter_m=0.42)
    half = magdeburg.force_n(guericke, magdeburg.SEA_PA / 2)
    assert half > eight
    assert magdeburg.horses_needed(half) == 9


def test_at_the_saentis_the_air_is_74_7_kpa_and_the_halves_hold_26_percent_less():
    assert f"{magdeburg.exponent():.5f}" == "-5.25588"
    # The standard atmosphere's sea: 101,325 Pa and 15 °C, 6.5 K colder a kilometre up, to 11 km.
    assert magdeburg.SEA_PA == 101_325.0 and pytest.approx(15.0, abs=1e-12) == magdeburg.SEA_K - 273.15
    assert magdeburg.LAPSE_K_M * 1000 == -6.5 and magdeburg.TOP_M == 11_000.0
    top = magdeburg.Hemispheres(altitude_m=2502.0)
    assert f"{magdeburg.outside_pa(2502.0) / 1000:.1f}" == "74.7"
    assert f"{magdeburg.SEA_PA / 1000:.1f}" == "101.3"
    less = 1 - magdeburg_figures(top, 0, 8).most_force_n / magdeburg_figures(PAGE, 0, 8).most_force_n
    assert f"{100 * less:.0f}" == "26"
    # The same share of the air takes the same strokes: every pressure scales with the air outside.
    assert magdeburg.strokes_to(top, 0.1) == 79
    assert magdeburg.pressure_pa(top, 40) / magdeburg.outside_pa(2502.0) == pytest.approx(
        magdeburg.pressure_pa(PAGE, 40) / magdeburg.SEA_PA, rel=1e-12
    )
    # The air falls with height, by the standard's lapse.
    heights = [0.0, 1000.0, 3000.0, 11_000.0]
    assert all(magdeburg.outside_pa(a) > magdeburg.outside_pa(b) for a, b in itertools.pairwise(heights))


def test_a_sudden_first_stroke_cools_the_air_by_3_5_k_from_20_c():
    assert f"{magdeburg.chill_k(PAGE):.1f}" == "3.5"
    assert pytest.approx(20.0, abs=1e-12) == magdeburg.ROOM_K - 273.15 and magdeburg.GAMMA == 7 / 5
    v = magdeburg.volume_l(PAGE) + PAGE.dead_l
    after = magdeburg.ROOM_K * (v / (v + PAGE.stroke_l)) ** 0.4
    assert magdeburg.ROOM_K - after == pytest.approx(magdeburg.chill_k(PAGE), rel=1e-12)
    # Adiabatic: T·V^(γ−1) is the same before and after.
    assert magdeburg.ROOM_K * v**0.4 == pytest.approx(after * (v + PAGE.stroke_l) ** 0.4, rel=1e-12)


def test_the_strokes_to_a_share_are_the_first_that_reach_it():
    for ball in (PAGE, magdeburg.Hemispheres(diameter_m=1.0, stroke_l=5.0, dead_l=0.2, altitude_m=3000.0)):
        for share in (0.9, 0.5, 0.1, 0.05):
            n = magdeburg.strokes_to(ball, share)
            assert n is not None
            target = share * magdeburg.outside_pa(ball.altitude_m)
            assert magdeburg.pressure_pa(ball, n) <= target < magdeburg.pressure_pa(ball, n - 1)
    assert magdeburg.strokes_to(PAGE, 1.0) == 0
    # Too many strokes to count: a 2 m ball and a thimble of a pump.
    assert magdeburg.strokes_to(magdeburg.Hemispheres(diameter_m=2.0, stroke_l=0.01, dead_l=0.0), 0.1) is None


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="5 cm to 2 m"):
        magdeburg.Hemispheres(diameter_m=0.01)
    with pytest.raises(ValueError, match=r"0\.01 to 100 litres"):
        magdeburg.Hemispheres(stroke_l=0.0)
    with pytest.raises(ValueError, match="naught to a whole stroke"):
        magdeburg.Hemispheres(dead_l=3.0)
    with pytest.raises(ValueError, match="from the sea"):
        magdeburg.Hemispheres(altitude_m=12_000.0)
    with pytest.raises(ValueError, match="whole strokes"):
        magdeburg.pressure_pa(PAGE, -1)
    with pytest.raises(ValueError, match="whole strokes"):
        magdeburg.pressure_pa(PAGE, True)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="whole horses"):
        magdeburg.team_pull_n(1.5)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="between naught and the air outside"):
        magdeburg.force_n(PAGE, 2e5)
    with pytest.raises(ValueError, match="naught or more"):
        magdeburg.strokes_to(PAGE, math.nan)
    with pytest.raises(ValueError, match="naught or more"):
        magdeburg.horses_needed(-1.0)
    with pytest.raises(ValueError, match="from the sea"):
        magdeburg.outside_pa(-10.0)


def test_the_six_checks_hold():
    found = results("magdeburg")
    assert [r.key for r in found] == ["full_vacuum", "forty_two", "boyle", "end_pressure", "one_team", "saentis"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("magdeburg")}
    assert f"{found['full_vacuum'].expected / 1000:.3f}" == "19.895"
    assert f"{found['forty_two'].expected / 1000:.3f}" == "13.854"
    assert f"{found['forty_two'].setting['altitude_m']:.0f}" == "111"
    assert f"{100 * found['boyle'].expected:.2f}" == "9.85"
    v = math.pi * 0.5**3 / 6 * 1000
    assert f"{v:.2f}" == "65.45" and f"{v + 2:.2f}" == "67.45"
    assert f"{100 * (v / (v + 2)) ** 76:.2f}" == "10.15"
    assert found["boyle"].setting["strokes"] == 77.0 and found["boyle"].setting["dead_l"] == 0.0
    assert f"{found['end_pressure'].expected:.1f}" == "1003.2"
    assert f"{100 * found['end_pressure'].expected / 101_325:.2f}" == "0.99"
    assert found["end_pressure"].setting["strokes"] == 1000.0
    assert f"{found['one_team'].expected:.0f}" == "6405"
    assert f"{found['saentis'].expected / 1000:.2f}" == "74.66"
    assert f"{100 * found['saentis'].expected / 101_325:.0f}" == "74"
    for r in found.values():
        assert r.setting["horses"] == 8.0 and r.setting["teams"] == "two" and r.setting["stroke_l"] == 2.0
