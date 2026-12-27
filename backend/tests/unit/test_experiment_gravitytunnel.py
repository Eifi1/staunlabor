"""Falling through the Earth: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 42.2 minutes through any straight tunnel of an evenly dense Earth
and for a satellite skimming the ground, 7.9 km/s in the middle; 38.2 minutes and 9.9 km/s through the layered Earth's
middle, 40.7 for 9000 km along the ground, 42.0 for 3000; the pull that grows to 1.09 of the ground's 2891 km down; the
tunnel of 350 km that goes 2.4 km deep; the two Earths' equal mass; the refusals; and the checks' figures held to their
words. Two values are the sources' own, not the model's: the deepest hole and the fall through air.
"""

from __future__ import annotations

import math
from dataclasses import asdict

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gravity_tunnel as tunnel
from staunlabor.domain.experiments import gravitytunnel_figures

OTHER_SIDE = tunnel.DISTANCE_KM[1]
DISTANCES = (100.0, 350.0, 3000.0, 9000.0, 15000.0, OTHER_SIDE)

#: "the deepest current bore hole is the Kola Superdeep Borehole with a true depth of 12,262 meters" (Wikipedia, "Gravity train").
KOLA_M = 12_262
#: "one can show that it takes 5.9 × 10⁷ seconds, or approximately 1.8 years, to reach the center of the Earth": nitrogen in
#: the tunnel, the size and shape of an Airbus A380 (T. G. Concannon, G. Giordano, arXiv 1606.01852).
AIR_TO_THE_MIDDLE_S = 5.9e7


def _minutes(distance: float, earth: str) -> str:
    return f"{gravitytunnel_figures(tunnel.Setup(distance, earth)).time_s / 60:.1f}"


def test_the_ground_pulls_with_9_82_metres_a_second_squared():
    assert f"{tunnel.GROUND_MS2:.2f}" == "9.82"


@pytest.mark.parametrize("distance", DISTANCES)
def test_every_straight_tunnel_of_an_even_earth_takes_42_2_minutes(distance: float):
    f = gravitytunnel_figures(tunnel.Setup(distance, "uniform"))
    assert f"{f.time_s / 60:.1f}" == "42.2"
    assert f.time_s == pytest.approx(f.satellite_s, rel=1e-9) == pytest.approx(f.centre_time_s, rel=1e-9)
    # The longer way is made up for by speed: the top speed grows as the tunnel's length does.
    assert f.top_speed_m_s / f.length_km == pytest.approx(math.pi / 2 * 1000 / f.time_s, rel=1e-9)


def test_through_the_middle_the_layered_earth_is_four_minutes_quicker():
    even, layered = (gravitytunnel_figures(tunnel.Setup(OTHER_SIDE, earth)) for earth in tunnel.EARTHS)
    assert divmod(round(layered.time_s), 60) == (38, 11)
    assert _minutes(OTHER_SIDE, "layered") == "38.2"
    assert f"{(even.time_s - layered.time_s) / 60:.1f}" == "4.0"
    assert f"{even.top_speed_m_s / 1000:.1f}" == "7.9" and f"{layered.top_speed_m_s / 1000:.1f}" == "9.9"
    assert f"{layered.deepest_km:.0f}" == "6371" and f"{layered.length_km:.0f}" == "12742"


def test_the_longer_a_tunnel_through_the_layered_earth_the_shorter_the_fall():
    assert (_minutes(3000.0, "layered"), _minutes(9000.0, "layered")) == ("42.0", "40.7")
    times = [tunnel.trip(tunnel.Setup(100.0 + 199.15 * i, "layered")).time_s for i in range(101)]
    assert times == sorted(times, reverse=True)
    assert f"{times[0] / 60:.1f}" == "42.2"


def test_the_pull_grows_on_the_way_to_the_core_and_fades_only_in_it():
    pulls = {r: tunnel.pull_g(float(r), "layered") for r in range(0, 6372)}
    assert max(pulls, key=pulls.__getitem__) == 3480
    assert f"{pulls[3480]:.2f}" == "1.09" and 6371 - 3480 == 2891
    # Everywhere outside the core it is at least the ground's; the deeper in the core, the less.
    assert all(pulls[r] > 0.999 for r in range(3480, 6372))
    assert [pulls[r] for r in range(0, 3481)] == sorted(pulls[r] for r in range(0, 3481))
    assert all(pulls[r] > tunnel.pull_g(float(r), "uniform") for r in range(1, 6371))
    assert tunnel.pull_g(3185.5, "uniform") == 0.5


def test_the_shells_join_and_give_the_reference_model_s_mass():
    """The table's own mass: 5.974·10²⁴ kg, summed here shell by shell in steps."""
    mass, inner = 0.0, 0.0
    for outer, c in tunnel.SHELLS:
        for i in range(2000):
            r = inner + (outer - inner) * (i + 0.5) / 2000
            x = r / tunnel.RADIUS_KM
            density = 1000 * (c[0] + c[1] * x + c[2] * x**2 + c[3] * x**3)
            mass += 4 * math.pi * (1000 * r) ** 2 * density * 1000 * (outer - inner) / 2000
        assert mass / (4 * math.pi * 1000 * (1000 * tunnel.RADIUS_KM) ** 3) == pytest.approx(
            tunnel._inside(outer / tunnel.RADIUS_KM)[0], rel=1e-6
        )
        inner = outer
    assert mass == pytest.approx(5.974e24, rel=5e-4)


def test_the_speed_is_the_pull_summed_over_the_way_down():
    """``v² = 2·∫ g dr``, the integral summed here from the pull alone, across every shell's edge."""
    n = 200_000
    step = tunnel.RADIUS_KM / n
    gained = sum(tunnel.pull_g((i + 0.5) * step, "layered") for i in range(n)) * step * 1000 * tunnel.GROUND_MS2
    f = gravitytunnel_figures(tunnel.Setup(OTHER_SIDE, "layered"))
    assert f.top_speed_m_s == pytest.approx(math.sqrt(2 * gained), rel=1e-6)


def test_the_steps_are_fine_enough(monkeypatch: pytest.MonkeyPatch):
    coarse = [tunnel.trip(tunnel.Setup(d, "layered")).time_s for d in DISTANCES]
    monkeypatch.setattr(tunnel, "STEPS", 20 * tunnel.STEPS)
    assert coarse == pytest.approx([tunnel.trip(tunnel.Setup(d, "layered")).time_s for d in DISTANCES], rel=1e-7)


def test_a_tunnel_of_350_km_goes_2_4_km_deep_and_dips_by_1_57_degrees():
    f = gravitytunnel_figures(tunnel.Setup(350.0))
    assert (f"{f.deepest_km:.1f}", f"{f.dip_deg:.2f}") == ("2.4", "1.57")
    assert f.angle_deg == pytest.approx(2 * f.dip_deg)


@pytest.mark.parametrize("earth", tunnel.EARTHS)
def test_the_capsule_starts_at_one_mouth_passes_the_middle_at_half_time_and_ends_at_the_other(earth: str):
    fall = tunnel.trip(tunnel.Setup(9000.0, earth))
    assert [tunnel.place(fall, t) for t in (-1.0, 0.0, fall.time_s, fall.time_s + 9)] == pytest.approx([-1, -1, 1, 1])
    assert tunnel.place(fall, fall.time_s / 2) == pytest.approx(0, abs=1e-12)
    places = [tunnel.place(fall, fall.time_s * i / 500) for i in range(501)]
    assert places == sorted(places)
    assert places == pytest.approx([-p for p in reversed(places)], abs=1e-12)


def test_in_the_even_earth_the_capsule_is_the_satellite_s_shadow():
    fall = tunnel.trip(tunnel.Setup(OTHER_SIDE, "uniform"))
    for share in (0.1, 0.25, 1 / 3, 0.8):
        assert tunnel.place(fall, share * fall.time_s) == pytest.approx(-math.cos(share * math.pi), abs=1e-6)


def test_the_sources_own_figures_as_the_page_rounds_them():
    assert f"{KOLA_M / 1000:.1f}" == "12.3"
    assert 1.8 < AIR_TO_THE_MIDDLE_S / (365.25 * 86_400) < 2


def test_what_no_tunnel_is_is_refused():
    for change, words in (
        ({"distance_km": 99.0}, "distance, km, must be 100 to 20015"),
        ({"distance_km": 20016.0}, "distance, km, must be 100 to 20015"),
        ({"distance_km": math.nan}, "distance, km"),
        ({"earth": "hollow"}, "uniform or layered"),
    ):
        with pytest.raises(ValueError, match=words):
            tunnel.Setup(**{**asdict(tunnel.Setup()), **change})


def test_the_checks_agree_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("gravitytunnel")}
    assert list(by_key) == ["even", "layered", "paris", "pull", "orbit", "stepped"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert f"{by_key['even'].measured:.1f}" == "2530.4"
    assert f"{by_key['layered'].measured:.1f}" == "2290.8"
    assert f"{by_key['paris'].measured:.2f}" == "2.40"
    assert f"{by_key['pull'].measured:.3f}" == "1.088"
    assert f"{by_key['orbit'].measured:.2f}" == "7.91"
    assert f"{by_key['stepped'].measured:.0f}" == "-1713"
