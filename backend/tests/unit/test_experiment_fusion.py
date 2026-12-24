"""Why the Sun does not go out (``solar_fusion.py``, the page ``fusion``): the average over the
energies against finer strips and against its closed approximation, the hill and the way through it,
every figure the page's words state, and what the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import solar_fusion as e

SUN = e.Core()
EDGE = e.Core(10.0, 40.0, 0.7)
KT = e.thermal_kev(SUN.temp_mk)

#: What the page quotes: the Sun's age (Wikipedia, "Sun"), the time between two of a proton's collisions
#: (Woosley's lecture: "about a hundred millionth of a second") with the wait of his table, and what the
#: whole Sun gives for its mass (NASA's Sun fact sheet: "Mean energy production (10⁻³ J/kg s) 0.1925").
SUN_AGE_GY = 4.6
#: "for a total main-sequence lifetime of roughly 10¹⁰ years" (Wikipedia, "Main sequence").
SUN_LIFE_GY = 10.0
COLLISION_S = 1e-8
LECTURE_WAIT_GY = 7.9
SUN_W_KG = 0.1925e-3


def _share_above(energy_kev: float, kt: float) -> float:
    x = energy_kev / kt
    return math.erfc(math.sqrt(x)) + 2 / math.sqrt(math.pi) * math.sqrt(x) * math.exp(-x)


# ── the average over the energies ───────────────────────────────────────────


@pytest.mark.parametrize("temp", [5.0, 10.0, 15.7, 20.0])
def test_finer_strips_and_a_longer_reach_give_the_same_average(monkeypatch, temp):
    kt = e.thermal_kev(temp)
    coarse = e.sigma_v(kt)
    monkeypatch.setattr(e, "STEPS", 6400)
    monkeypatch.setattr(e, "REACH_KT", 60.0)
    assert e.sigma_v(kt) == pytest.approx(coarse, rel=1e-6)


@pytest.mark.parametrize("temp", [5.0, 10.0, 15.7, 20.0])
def test_the_average_is_the_closed_formula_of_solar_fusion_cross_sections_ii(temp):
    # Its eq. (8) for p + p without screening: a Gaussian round the peak with its first correction.
    kt = e.thermal_kev(temp)
    peak = e.peak_kev(kt)
    s_eff = e.S0_KEV_B * (1 + 5 * kt / (36 * peak)) + e.S1_B * peak * (1 + 35 * kt / (36 * peak))
    cm3_s = 1.301e-14 * 2 ** (1 / 3) * s_eff / 1000 * (temp / 1000) ** (-2 / 3) * math.exp(-3 * peak / kt)
    assert e.sigma_v(kt) * 1e6 == pytest.approx(cm3_s, rel=0.004)


def test_twice_as_dense_gives_four_times_the_heat_and_half_the_wait():
    one, two = e.figures(e.Core(density_g_cm3=80.0)), e.figures(e.Core(density_g_cm3=160.0))
    assert two.power_w_m3 == pytest.approx(4 * one.power_w_m3)
    assert two.wait_gy == pytest.approx(one.wait_gy / 2)


# ── the hill and the pairs ──────────────────────────────────────────────────


def test_a_pair_turns_where_the_hill_is_as_high_as_its_energy():
    for energy in (0.1, 2.0, 1440.0):
        assert e.hill_kev(e.HILL_KEV_FM / energy) == pytest.approx(energy)
    assert e.hill_kev(5.0) == pytest.approx(2 * e.hill_kev(10.0))
    assert e.through(0.0) == 0
    assert e.through(1.0) < e.through(2.0) < e.through(20.0) < 1


def test_the_peak_is_where_most_pairs_fuse():
    for temp in (5.0, 15.7, 20.0):
        kt = e.thermal_kev(temp)
        best = max((i / 1000 for i in range(1, 20_001)), key=lambda kev: e.through(kev) * math.exp(-kev / kt))
        assert best == pytest.approx(e.peak_kev(kt), abs=0.001)
        assert e.window(e.peak_kev(kt), kt) == pytest.approx(1)
        # The chart's curve of how many pairs there are is highest at half of kT.
        assert max((i / 1000 for i in range(1, 5000)), key=lambda kev: e.fast(kev, kt)) == pytest.approx(
            kt / 2, abs=0.001
        )


def test_the_drawn_pairs_are_spread_as_in_the_gas():
    # The page's list (`pairKev` in `simulate/fusion.ts`), written out again: the broken parts of the multiples of
    # √2, √3 and √5 for the even numbers of the Maxwell energies' own rule.
    broken = [[(k + 1) * math.sqrt(p) % 1 for p in (2, 3, 5)] for k in range(5000)]
    pairs = [-math.log(u) - math.log(v) * math.cos(2 * math.pi * w) ** 2 for u, v, w in broken]
    assert sum(pairs) / len(pairs) == pytest.approx(1.5, abs=0.01)
    for energy in (0.2, 1.0, 3.0, 5.0):
        share = sum(p > energy for p in pairs) / len(pairs)
        assert share == pytest.approx(_share_above(energy, 1.0), abs=0.005)
    # None of the first few hundred comes anywhere near the top, at the hottest.
    assert max(pairs[:500]) * e.thermal_kev(20.0) < 20


# ── the page's figures ──────────────────────────────────────────────────────


def test_a_cubic_metre_of_the_suns_middle_gives_less_heat_than_one_of_people():
    assert e.MODEL_W_M3 == 276.5
    assert pytest.approx(82, abs=0.5) == e.PERSON_W
    assert pytest.approx(1200, abs=30) == e.PERSON_W_M3
    assert e.PERSON_W_M3 > 4 * e.MODEL_W_M3
    # The whole Sun, per kilogram: 0.19 mW, a person at rest some 6000 times as much.
    assert pytest.approx(6000, rel=0.02) == e.PERSON_W / e.PERSON_KG / SUN_W_KG
    # 3.828·10²⁶ W over 1.9884·10³⁰ kg, NASA's own two numbers.
    assert pytest.approx(SUN_W_KG, rel=1e-3) == 3.828e26 / 1.9884e30


def test_the_suns_middle():
    shown = e.figures(SUN)
    assert shown.power_w_m3 == pytest.approx(181, abs=0.5)
    assert shown.power_w_m3 < e.MODEL_W_M3
    assert shown.person_times == pytest.approx(6.5, abs=0.05)
    assert shown.wait_gy == pytest.approx(6.0, abs=0.05)
    assert shown.wait_gy > SUN_AGE_GY
    # About half its time is still ahead.
    assert pytest.approx(0.5, abs=0.05) == 1 - SUN_AGE_GY / SUN_LIFE_GY
    assert shown.mean_kev == pytest.approx(2.0, abs=0.05)
    assert shown.peak_kev == pytest.approx(6.1, abs=0.05)
    assert shown.peak_kev / shown.mean_kev == pytest.approx(3, abs=0.01)
    assert shown.one_in == pytest.approx(8100, abs=50)
    assert shown.noughts == 460
    assert pytest.approx(1.35, abs=0.005) == KT
    assert _share_above(shown.peak_kev, KT) == pytest.approx(0.03, abs=0.002)


def test_the_hill_is_700_times_too_high():
    assert e.hill_kev(e.TOUCH_FM) == pytest.approx(1440, abs=0.5)
    # Where the hill is as high as the mean pair's energy.
    assert pytest.approx(700, abs=15) == e.HILL_KEV_FM / (1.5 * KT)
    needed_mk = e.hill_kev(e.TOUCH_FM) / 1.5 / e.thermal_kev(1.0)
    assert needed_mk == pytest.approx(11_000, abs=200)
    assert needed_mk / SUN.temp_mk == pytest.approx(700, abs=15)
    assert pytest.approx(493, abs=0.5) == e.GAMOW_KEV
    assert pytest.approx(469_136, abs=0.5) == e.PROTON_KEV / 2
    # α times ħc, 197 327 keV·fm.
    assert pytest.approx(e.HILL_KEV_FM, rel=1e-5) == e.ALPHA * 197_327
    assert pytest.approx(137.036, abs=0.0005) == 1 / e.ALPHA


def test_ten_per_cent_hotter_gives_44_per_cent_more_heat():
    hot = e.figures(e.Core(temp_mk=1.1 * SUN.temp_mk))
    assert hot.power_w_m3 / e.figures(SUN).power_w_m3 == pytest.approx(1.44, abs=0.005)


def test_one_collision_in_ten_to_the_25_succeeds_and_the_next_step_is_far_easier():
    assert math.log10(LECTURE_WAIT_GY * 1e9 * e.YEAR_S / COLLISION_S) == pytest.approx(25.4, abs=0.05)
    assert pytest.approx(5e17, rel=0.08) == e.S0_NEXT_KEV_B / e.S0_KEV_B
    assert pytest.approx(13_070, abs=2) == e.START_KEV


def test_the_electrons_would_speed_it_up_by_5_per_cent():
    # Solar fusion cross sections II, eq. (14), for hydrogen and helium.
    x, y = SUN.hydrogen, 1 - SUN.hydrogen
    zeta = math.sqrt(x + y + 0.92 * (x + y / 2))
    assert math.exp(0.188 * zeta * math.sqrt(SUN.density_g_cm3) * SUN.temp_mk**-1.5) == pytest.approx(1.05, abs=0.005)


def test_the_buttons_cores_and_the_sliders_ends():
    assert e.figures(EDGE).power_w_m3 == pytest.approx(6.9, abs=0.05)
    assert e.figures(EDGE).wait_gy == pytest.approx(80, abs=0.5)
    assert e.figures(e.Core(temp_mk=20.0)).power_w_m3 == pytest.approx(447, abs=0.5)
    # Only a core that is hot, dense and rich in hydrogen at once gives more than people do.
    assert e.figures(e.Core(20.0, 200.0, 0.75)).person_times < 1 < e.figures(e.Core(20.0, 162.0, 0.34)).person_times
    assert e.figures(e.Core(5.0, 10.0, 0.3)).power_w_m3 == pytest.approx(0.0021, abs=0.0001)


# ── what is checked, and what is refused ────────────────────────────────────


def test_the_checks_hold_and_one_is_derived():
    results = {r.key: r for r in checks.results("fusion")}
    assert list(results) == ["wait", "peak", "heat", "steep", "edge", "top"]
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in results.items() if r.derived] == ["top"]
    assert results["wait"].measured == pytest.approx(7.94, abs=0.005)
    assert results["peak"].expected == pytest.approx(5.89, abs=0.005)
    assert results["heat"].measured == pytest.approx(137.6, abs=0.06)
    assert results["steep"].measured == pytest.approx(3.96, abs=0.005)
    assert results["top"].expected == pytest.approx(-460.65, abs=0.006)


@pytest.mark.parametrize(
    ("core", "message"),
    [
        ((4.9, 162.0, 0.34), "5 to 20 million"),
        ((math.nan, 162.0, 0.34), "5 to 20 million"),
        ((15.7, 201.0, 0.34), "10 to 200 g"),
        ((15.7, 162.0, 0.8), "30 to 75 %"),
    ],
)
def test_a_core_outside_the_sliders_is_refused(core, message):
    with pytest.raises(ValueError, match=message):
        e.Core(*core)


def test_impossible_inputs_are_refused():
    with pytest.raises(ValueError, match="absolute zero"):
        e.thermal_kev(0.0)
    with pytest.raises(ValueError, match="some way apart"):
        e.hill_kev(0.0)
