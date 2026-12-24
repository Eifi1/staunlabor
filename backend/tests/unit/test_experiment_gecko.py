"""The gecko's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: one undivided sole's 1.5 mN;
ten times the force for a hundred times the tips; the 220 000 tips that hold the animal; the
gecko's own 23 N, 34 times its weight, and the 21 to 25 N of the adhesion energy's range; the
3 per cent of the tips that are enough; the hair, the toe and the single tip beside their
measured values; the gap's square; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gecko_foot as g

pytestmark = pytest.mark.unit

GECKO = g.Setup(tips=g.GECKO_TIPS)

# What the sources measured, as the page quotes it.
HAIR_UN = 40.4  # Autumn et al. 2002, one hair pulled off
TOE_N_CM2 = 21.8  # the same, one toe drawn along silicon
FOOT_N = 10.0  # Autumn et al. 2000, a whole foot along the glass
TIP_NN = 11.1  # Huber et al. 2005, one tip on glass in ordinary air
TIP_DRY_NN, TIP_HUMID_NN = 7.0, 12.0  # the same on one glass, in dry nitrogen and in moist air
ENERGIES = (0.050, 0.060)  # Autumn et al. 2002
RELEASE_DEG = 30.6  # Autumn et al. 2000: how steep a hair stands when it lets go
FOOT_OFF_MS = 15.0  # Autumn and Peattie 2002: a foot detached
TIP_WIDTHS_UM = (5.0, 0.2)  # Arzt et al. 2003: from the coarsest tips to the finest, over all the animals studied
TIPS_ON_A_HAIR = (100, 1000)  # Autumn et al. 2000: counted on one hair


def test_the_page_starts_with_one_undivided_sole_that_does_not_hold():
    start = g.figures(g.Setup())
    assert (g.Setup().tips, g.Setup().load_kg, g.Setup().touching_pct) == (1.0, 0.0, 100.0)
    assert not start.holds
    assert f"{start.foot_n * 1000:.1f}" == "1.5" and f"{start.carries_kg * 1000:.2f}" == "0.15"
    assert f"{start.tip_width_m * 1000:.0f}" == "11"


def test_the_tips_fill_the_sole_and_the_foots_force_is_their_sum():
    for tips in (1.0, 37.0, 2.5e8, 1e10):
        shown = g.figures(g.Setup(tips))
        radius = shown.tip_width_m / 2
        assert tips * math.pi * radius**2 == pytest.approx(g.SOLE_M2)
        assert shown.foot_n == pytest.approx(tips * 1.5 * math.pi * g.ADHESION_J_M2 * radius)
        assert shown.foot_n == pytest.approx(1.5 * g.ADHESION_J_M2 * math.sqrt(math.pi * g.SOLE_M2 * tips))


def test_a_hundred_times_the_tips_hold_ten_times_as_much_each_a_tenth_as_wide():
    coarse, fine = g.figures(g.Setup(1e4)), g.figures(g.Setup(1e6))
    assert fine.foot_n / coarse.foot_n == pytest.approx(10)
    assert coarse.tip_width_m / fine.tip_width_m == pytest.approx(10)


def test_the_gecko_hangs_from_220_000_tips_on():
    needed = g.figures(g.Setup()).needed_tips
    assert f"{needed / 1000:.0f}" == "220"
    assert g.figures(g.Setup(needed * 1.0001)).holds and not g.figures(g.Setup(needed * 0.9999)).holds
    # One tip is then 24 µm wide.
    assert f"{g.figures(g.Setup(needed)).tip_width_m * 1e6:.0f}" == "24"


def test_the_geckos_own_foot_holds_23_newtons_34_times_its_weight():
    shown = g.figures(GECKO)
    assert g.GECKO_TIPS == 500_000 * 500 and g.GECKO_KG == 0.070
    assert f"{shown.foot_n:.0f}" == "23" and f"{shown.carries_kg:.1f}" == "2.4"
    assert f"{shown.foot_n / shown.weight_n:.0f}" == "34"
    assert f"{shown.tip_width_m * 1e6:.1f}" == "0.7"
    # The tips the paper counts on four feet: a thousand million.
    assert 4 * g.GECKO_TIPS == 1e9


def test_the_chosen_energy_is_the_middle_of_a_range_that_gives_21_to_25_newtons():
    assert pytest.approx(sum(ENERGIES) / 2) == g.ADHESION_J_M2
    foot = g.figures(GECKO).foot_n
    assert [f"{foot * w / g.ADHESION_J_M2:.0f}" for w in ENERGIES] == ["21", "25"]


def test_three_per_cent_of_the_tips_are_enough_for_the_gecko_alone():
    assert g.figures(g.Setup(g.GECKO_TIPS, touching_pct=3)).holds
    assert not g.figures(g.Setup(g.GECKO_TIPS, touching_pct=2.9)).holds


def test_hair_and_toe_agree_with_the_measurements_and_the_single_tip_does_not():
    foot = g.figures(GECKO).foot_n
    assert f"{foot / 500_000 * 1e6:.0f}" == "46" and f"{HAIR_UN:.0f}" == "40"
    assert f"{foot:.0f}" == "23" and f"{TOE_N_CM2:.0f}" == "22"
    tip_nn = foot / g.GECKO_TIPS * 1e9
    assert f"{tip_nn:.0f}" == "92" and f"{TIP_NN:.0f}" == "11"
    assert f"{tip_nn / TIP_NN:.0f}" == "8"


def test_a_real_foot_held_less_than_half_of_what_the_model_gives():
    assert f"{FOOT_N:.0f}" == "10" and 0.4 < FOOT_N / g.figures(GECKO).foot_n < 0.5


def test_moist_air_makes_a_tip_hold_almost_twice_as_much():
    assert f"{TIP_HUMID_NN / TIP_DRY_NN:.1f}" == "1.7"


def test_ten_times_the_gap_leaves_a_hundredth_of_the_pull():
    # H·R/(6·D²) with the numbers of Autumn et al. 2000: 0.4 µN at 0.3 nm.
    def pull(gap_m: float) -> float:
        return 1e-19 * 2e-6 / (6 * gap_m**2)

    assert f"{pull(0.3e-9) * 1e6:.1f}" == "0.4"
    assert pull(0.3e-9) / pull(3e-9) == pytest.approx(100)


def test_the_sources_angle_time_and_widths_are_quoted_as_they_stand():
    assert f"{RELEASE_DEG:.0f}" == "31" and abs(RELEASE_DEG - 30) < 1  # "about 30°"
    assert FOOT_OFF_MS == 15.0 and TIP_WIDTHS_UM == (5.0, 0.2)
    assert TIPS_ON_A_HAIR == (100, 1000)
    assert TIPS_ON_A_HAIR[0] < g.GECKO_TIPS / 500_000 < TIPS_ON_A_HAIR[1]


def test_the_load_and_the_share_go_into_the_balance():
    loaded = g.figures(g.Setup(g.GECKO_TIPS, load_kg=2.0))
    assert loaded.holds and loaded.weight_n == pytest.approx(2.07 * 9.80665)
    assert not g.figures(g.Setup(g.GECKO_TIPS, load_kg=2.5)).holds
    half = g.figures(g.Setup(g.GECKO_TIPS, touching_pct=50))
    assert half.foot_n == pytest.approx(g.figures(GECKO).foot_n / 2)
    assert half.needed_tips == pytest.approx(4 * g.figures(GECKO).needed_tips)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"tips": 0.5}, "1 to 10 000 million tips"),
        ({"tips": 2e10}, "1 to 10 000 million tips"),
        ({"tips": math.nan}, "1 to 10 000 million tips"),
        ({"load_kg": -0.1}, "naught to 5 kg"),
        ({"load_kg": 5.1}, "naught to 5 kg"),
        ({"load_kg": math.nan}, "naught to 5 kg"),
        ({"touching_pct": 0.5}, "1 to 100 per cent"),
        ({"touching_pct": 101.0}, "1 to 100 per cent"),
        ({"touching_pct": math.nan}, "1 to 100 per cent"),
    ],
)
def test_it_refuses_what_is_no_such_foot(change: dict[str, float], message: str):
    with pytest.raises(ValueError, match=message):
        g.Setup(**change)


def test_every_check_case_holds():
    shown = {r.key: r for r in results("gecko")}
    assert set(shown) == {"hair", "toe", "stress", "hundred", "threshold"}
    for r in shown.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{shown['hair'].measured:.1f}" == "46.2" and f"{shown['toe'].measured:.1f}" == "23.1"
    assert f"{shown['stress'].measured:.0f}" == "569"
