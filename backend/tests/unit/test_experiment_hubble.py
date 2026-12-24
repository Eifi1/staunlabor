"""Everything flies away from us, the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the law from
every home alike, 674 and 1348 km/s at 10 and 20 Mpc, some 7 % in a thousand
million years; the red line of hydrogen shifted by 4.4 nm from 30 Mpc; ``1/H₀``
14.5 and the age 13.8 thousand million years, faster again for some 6 of them,
half the distances 8 ago; Planck's 67.4 and the Cepheids' 73.0, five standard
errors apart; Hubble's 24 nebulae, 424 against his 465, 513 and 500, five of
them coming nearer, Virgo at 2 Mpc and today at 16.5; the light-years; the field
that fills the picture from every home; the chart that holds every dot; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import expanding_universe as u
from staunlabor.domain.experiments import hubble_figures, hubble_seen

pytestmark = pytest.mark.unit

PAGE = u.Look()
#: A parsec in light-years (IAU: 3.0857e16 m over 9.4607e15 m).
LIGHT_YEARS = 3.2616
#: The red line of hydrogen, nm (Wikipedia, "Balmer series": Hα 656.279 in air).
H_ALPHA_NM = 656.3
#: The Virgo cluster's distance today, Mpc (Wikipedia, "Virgo Cluster": 16.5 ± 0.1).
VIRGO_MPC = 16.5


def test_every_home_sees_every_other_galaxy_recede_by_the_same_law():
    assert len(u.homes()) == 25
    for home in u.homes():
        look = u.Look(home=home)
        sky = hubble_seen(look)
        assert len(sky) > 60 and home not in {s.index for s in sky}
        for s in sky:
            assert s.v_km_s > 0 and s.v_km_s == pytest.approx(67.4 * s.d_mpc)
        f = hubble_figures(look)
        assert f.slope == pytest.approx(67.4) and f.nearing == 0


def test_at_every_time_the_law_holds_with_the_constant_of_the_time():
    for ago in (0.05, 3.0, 8.0):
        f = hubble_figures(u.Look(home=312, ago_gyr=ago))
        assert f.slope == pytest.approx(u.rate(67.4, f.scale)) and f.slope > 67.4
        # The rate is the growth itself, differenced by hand.
        step = 1e-4
        grown = (u.scale(67.4, ago - step) - u.scale(67.4, ago + step)) / (2 * step)
        assert grown / f.scale * u.HUBBLE_GYR == pytest.approx(f.slope, rel=1e-6)


def test_the_speeds_and_the_growth_the_page_names():
    assert f"{u.speed_km_s(10, u.PLANCK):.0f}" == "674" and f"{u.speed_km_s(20, u.PLANCK):.0f}" == "1348"
    assert f"{100 * (1 / u.scale(u.PLANCK, 1.0) - 1):.0f}" == "7"
    # Ahead, at today's rate.
    assert f"{100 / u.hubble_gyr(u.PLANCK):.0f}" == "7"


def test_the_red_line_of_hydrogen_is_shifted_by_4_4_nm_from_30_mpc():
    assert f"{H_ALPHA_NM * u.redshift(u.speed_km_s(30, u.PLANCK)):.1f}" == "4.4"


def test_the_age_is_13_8_though_one_over_the_constant_is_14_5():
    f = hubble_figures(PAGE)
    assert f"{f.hubble_gyr:.1f}" == "14.5" and f"{f.today_gyr:.1f}" == "13.8" == f"{f.age_gyr:.1f}"
    assert u.scale(u.PLANCK, 0) == pytest.approx(1)
    assert f"{u.scale(u.PLANCK, 8):.1f}" == "0.5"
    # Slowed until matter was twice the dark energy: a³ = Ωm / 2(1 − Ωm).
    turned = (u.OMEGA_M / (2 * (1 - u.OMEGA_M))) ** (1 / 3)
    assert u.scale(u.PLANCK, 6.1) == pytest.approx(turned, rel=0.01)


def test_planck_and_the_cepheids_are_further_apart_than_their_errors():
    assert (u.PLANCK, u.CEPHEIDS, u.OMEGA_M) == (67.4, 73.04, 0.315)
    assert (u.CEPHEIDS - u.PLANCK) / math.hypot(0.5, 1.04) > 4.8


def test_hubble_s_nebulae_give_424_and_five_of_them_come_nearer():
    points = u.hubbles()
    assert len(points) == 24 == len({name for name, _, _ in u.NEBULAE})
    slope = u.fit(points)
    assert f"{slope:.0f}" == "424"
    assert all(u.misfit(points, slope) < u.misfit(points, slope + by) for by in (-5, -0.1, 0.1, 5))
    assert sum(v < 0 for _, v in points) == 5
    assert {name: v for name, _, v in u.NEBULAE}["224"] < 0
    # His rounded value lies between his two, some seven times today's.
    assert 465 < u.HUBBLE_1929 < 513 and 6.5 < u.HUBBLE_1929 / u.CEPHEIDS < u.HUBBLE_1929 / u.PLANCK < 7.5
    # The four dots at the right are Virgo's.
    assert [d for d, _ in points if d >= 2] == [2.0] * 4 and VIRGO_MPC / 2 > 8


def test_hubble_s_line_would_make_the_nebulae_younger_than_the_earth():
    assert u.EARTH_GYR == 4.54
    assert f"{u.hubble_gyr(424):.1f}" == "2.3" and u.hubble_gyr(424) < u.EARTH_GYR < u.hubble_gyr(200)


def test_the_picture_s_light_years():
    assert f"{LIGHT_YEARS:.2f}" == "3.26"
    assert round(2 * u.HALF_MPC * LIGHT_YEARS, -1) == 130 and round(10 * LIGHT_YEARS) == 33
    assert 95 < u.REACH_MPC * LIGHT_YEARS < 100


def test_from_every_home_the_field_fills_the_picture_however_far_back():
    assert len(u.field()) == 529
    edge = u.CELLS * u.CELL_MPC / 2
    least = min(u.scale(h, u.MOST_AGO) for h in (u.LEAST_H0, u.PLANCK, u.MOST_H0))
    # The picture's edge, as far from home as it can be, in today's distances.
    assert (u.HALF_MPC + u.HOME_MPC) / least - u.HOME_MPC < edge


def test_no_dot_ever_leaves_the_chart():
    # The chart of `hubble-views.tsx` runs from −900 to 3500 km/s.
    speeds = [
        s.v_km_s
        for home in u.homes()
        for h0 in (u.LEAST_H0, u.MOST_H0)
        for ago in (0.0, u.MOST_AGO)
        for s in hubble_seen(u.Look(home=home, h0=h0, own_km_s=u.MOST_OWN, ago_gyr=ago))
    ]
    assert min(speeds) > -900 and max(speeds) < 3500


def test_with_motions_of_their_own_some_come_nearer_from_some_homes():
    seen = [hubble_figures(u.Look(home=home, own_km_s=300)) for home in u.homes()]
    assert {f.nearing > 0 for f in seen} == {True, False}
    assert all(60 < f.slope < 70 for f in seen)


@pytest.mark.parametrize(
    ("wrong", "words"),
    [
        ({"home": 0}, "near the middle"),
        ({"h0": 49.9}, "between 50 and 80"),
        ({"h0": math.nan}, "between 50 and 80"),
        ({"own_km_s": 301.0}, "between 0 and 300"),
        ({"ago_gyr": -0.1}, "goes back 0 to 8"),
        ({"line": 701.0}, "between 50 and 700"),
    ],
)
def test_what_the_page_cannot_ask_is_refused(wrong, words):
    with pytest.raises(ValueError, match=words):
        u.Look(**wrong)


def test_the_checks_hold_and_their_words_have_the_right_figures():
    found = {r.key: r for r in results("hubble")}
    assert list(found) == ["far", "table", "time", "age", "other", "half"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{100 * found['far'].deviation:.1f}" == "0.3"
    assert f"{100 * found['table'].deviation:.0f}" == "9" and f"{100 * found['table'].tolerance:.0f}" == "11"
    assert f"{found['other'].expected:.0f}" == "1223"
    assert f"{found['other'].expected / 67.4:.1f}" == "18.1"
    assert f"{u.HUBBLE_GYR:.1f}" == "977.8"
    assert found["half"].setting["ago_gyr"] == 7.95
    assert [key for key, r in found.items() if r.derived] == ["other", "half"]
