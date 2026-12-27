"""The waves that overtake their group: the engine against the sources and the words of the page ``groupwave``.

Asserted here is every figure the page states: waves of 50 cm at 88 cm/s in a group of 2.5 m at 44, 5.7 s from the back to
the front, 5 m for the crest and 2.5 for the group, 5 waves in it and 10 past one place, a new crest every 1.1 s; 5 mm at
32 and 45 cm/s; 1.7 cm and 23 cm/s; the friction that leaves ripples of 5 mm a good third of their height after 0.3 s;
the spreading at the run's ends; and the checks held to their words. The water is tested against the wave law by differences
and the crests against the water itself.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.group_velocity import Setup, crest_m, figures, group_m, parts, water

pytestmark = pytest.mark.unit

PAGE = Setup()
RIPPLE = Setup(wave_cm=0.5)
EVERY = [Setup(wave_cm, waves) for wave_cm in (0.2, 0.5, 1.7, 3.0, 50.0, 1000.0) for waves in (4, 5, 8)]


def _share(setup: Setup, share: float) -> tuple[float, float]:
    """The marked crest's place in its group, in group lengths from the middle, and the outline there."""
    f, rows = figures(setup), parts(setup)
    x = crest_m(setup, rows, share * f.run_s)
    return (x - group_m(setup, share * f.run_s)) / f.group_m, water(setup, rows, x, share * f.run_s)[1]


def test_the_page_s_crest_runs_at_88_cm_s_through_a_group_that_runs_at_44():
    assert (PAGE.wave_cm, PAGE.waves) == (50.0, 5)
    f = figures(PAGE)
    assert f"{f.crest_cm_s:.0f} {f.group_cm_s:.0f}" == "88 44"
    assert f.group_m == 2.5 and f"{f.life_s:.1f}" == "5.7" and f"{f.run_s:.0f}" == "17"
    # In its life the crest runs 5 m, the group its own 2.5 m; ten waves pass one place.
    assert f"{f.crest_cm_s * f.life_s / 100:.1f} {f.group_cm_s * f.life_s / 100:.1f}" == "5.0 2.5"
    assert f"{f.passing:.1f}" == "10.0"
    # A new crest at the back whenever crests have gained one wavelength on the group: every other period.
    apart_s = PAGE.wave_cm / (f.crest_cm_s - f.group_cm_s)
    assert f"{apart_s:.1f}" == "1.1"
    assert apart_s / (PAGE.wave_cm / f.crest_cm_s) == pytest.approx(2, rel=0.003)


def test_on_ripples_of_5_mm_the_group_is_the_faster():
    f = figures(RIPPLE)
    assert f"{f.crest_cm_s:.0f} {f.group_cm_s:.0f}" == "32 45"
    assert _share(RIPPLE, 0.05)[0] > 0.35 and _share(RIPPLE, 0.95)[0] < -0.35


def test_at_1_7_cm_both_run_at_23_cm_s_and_the_crest_stays_in_its_place():
    f = figures(Setup(wave_cm=1.7))
    assert f"{f.crest_cm_s:.0f} {f.group_cm_s:.0f}" == "23 23" and f.life_s is None
    assert f"{f.alike_cm:.1f} {f.alike_cm_s:.0f}" == "1.7 23"
    assert all(abs(_share(Setup(wave_cm=1.7), share)[0]) < 0.01 for share in (0.0, 0.3, 1.0))
    # No wave is slower.
    assert all(figures(Setup(wave_cm=w)).crest_cm_s >= f.alike_cm_s for w in (0.2, 1.0, 1.6, 1.8, 3.0, 1000.0))


def test_the_marked_crest_is_born_flat_at_the_back_and_dies_flat_at_the_front():
    # One life is a third of the run: the middle crest's from a third to two thirds of it.
    places = [_share(PAGE, 0.335 + 0.33 * i / 20) for i in range(21)]
    assert all(b[0] > a[0] for a, b in itertools.pairwise(places))
    assert places[0][0] == pytest.approx(-0.5, abs=0.02) and places[-1][0] == pytest.approx(0.5, abs=0.02)
    assert places[0][1] < 0.12 and places[-1][1] < 0.12 and places[10][1] == pytest.approx(1, abs=1e-9)


@pytest.mark.parametrize("setup", EVERY)
def test_a_marked_crest_is_a_crest_of_the_drawn_water(setup: Setup):
    f, rows = figures(setup), parts(setup)
    for share in (0.0, 0.21, 0.4, 0.5, 0.71, 0.97):
        now = share * f.run_s
        x = crest_m(setup, rows, now)
        level, outline = water(setup, rows, x, now)
        assert level == pytest.approx(outline, abs=1e-9)
        # The water is lower a fifth of a wave to either side.
        aside = setup.wave_cm / 500
        assert water(setup, rows, x - aside, now)[0] < level > water(setup, rows, x + aside, now)[0]


@pytest.mark.parametrize("setup", EVERY)
def test_each_wave_of_the_sum_obeys_the_wave_law(setup: Setup):
    k = 200 * math.pi / setup.wave_cm
    omega = k * figures(setup).crest_cm_s / 100
    for _, d_k, d_omega in parts(setup):
        assert k + d_k > 0
        assert (omega + d_omega) ** 2 == pytest.approx(9.81 * (k + d_k) + 0.0728 / 998 * (k + d_k) ** 3, rel=1e-9)


def test_the_group_ends_at_a_tenth_of_its_height_and_spreads_by_at_most_a_sixth_with_five_waves():
    for setup in EVERY:
        f, rows = figures(setup), parts(setup)
        assert water(setup, rows, f.group_m / 2, f.run_s / 2)[1] == pytest.approx(0.1, rel=2e-3)
        if setup.waves == 5:
            middle = water(setup, rows, group_m(setup, f.run_s), f.run_s)[1]
            # Its height falls as the root of its width grows.
            assert 1 / middle**2 < 7 / 6


def test_the_water_s_friction_leaves_ripples_a_good_third_after_0_3_s():
    # dA/dt = −2νk²A (arXiv 2507.00247, equation 5), water at 20 °C: ν = 1.0e-6 m²/s.
    def fade_s(wave_cm: float) -> float:
        return 1 / (2 * 1.0e-6 * (200 * math.pi / wave_cm) ** 2)

    assert f"{fade_s(0.5):.1f}" == "0.3" and 1 / 3 < math.exp(-1) < 0.4
    # Half a metre: 53 minutes, far longer than the page's run.
    assert f"{fade_s(50) / 60:.0f}" == "53"


def test_the_sum_has_49_waves_and_the_group_goes_three_of_its_lengths():
    rows = parts(PAGE)
    assert len(rows) == 49 and sum(weight for weight, _, _ in rows) == pytest.approx(1, rel=1e-12)
    way = group_m(PAGE, figures(PAGE).run_s) - group_m(PAGE, 0.0)
    assert way / figures(PAGE).group_m == pytest.approx(3, rel=1e-12)


def test_bad_settings_are_refused():
    for change in ({"wave_cm": 0.19}, {"wave_cm": 1001.0}, {"wave_cm": math.nan}):
        with pytest.raises(ValueError, match="cm long"):
            Setup(**change)
    for waves in (3, 9, 4.5):
        with pytest.raises(ValueError, match="whole number"):
            Setup(waves=waves)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a number"):
        crest_m(PAGE, parts(PAGE), math.inf)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("groupwave")}
    assert list(found) == ["half", "ripples", "alike", "slowest", "rule", "through"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["through"]
    shown = {key: r.measured for key, r in found.items()}
    assert f"{shown['half']:.1f} {shown['ripples']:.3f}" == "197.6 0.673"
    assert f"{shown['alike']:.2f} {shown['slowest']:.1f}" == "1.71 23.1"
    assert f"{shown['rule']:.1f} {shown['through']:.2f}" == "18.6 2.01"
    # At 3 cm a crest runs at 24.9 cm/s, a third faster than the group; at 1.7 cm the two differ by less than half a per cent.
    assert f"{figures(Setup(wave_cm=3.0)).crest_cm_s:.1f}" == "24.9"
    assert abs(figures(Setup(wave_cm=1.7)).ratio - 1) < 0.005
