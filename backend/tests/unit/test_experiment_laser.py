"""Light that makes light (``laser_threshold.py``): every figure the page ``laser``
states, the steady state against the equations stepped through time, the box of dice
against both, and what a source gives, kept here as named constants."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.experiments import laser_threshold as e

HALF, GOOD, GLASS = e.MIRRORS["half"], e.MIRRORS["good"], e.MIRRORS["glass"]
#: Nyman and Walker (arXiv 1706.09645): "standard lasers have β = 10⁻⁵ – 10⁻⁸".
USUAL_FROM, USUAL_TO = 1e-8, 1e-5
#: Glass's index, for what it throws back with no coating (Wikipedia, "Fresnel equations").
GLASS_INDEX = 1.5


def _stepped(laser: e.Laser, lifetimes: float, dt: float = 2e-3) -> tuple[float, float]:
    """The two rate equations stepped through time from the dark (Runge and Kutta), a
    second way to the steady state."""
    k = e.loss(laser)

    def change(up: float, n: float) -> tuple[float, float]:
        called = e.SHARE * up * n
        return laser.pump * (e.ATOMS - up) - up - called, called + e.SHARE * up - k * n

    up = n = 0.0
    for _ in range(round(lifetimes / dt)):
        a = change(up, n)
        b = change(up + dt / 2 * a[0], n + dt / 2 * a[1])
        c = change(up + dt / 2 * b[0], n + dt / 2 * b[1])
        d = change(up + dt * c[0], n + dt * c[1])
        up += dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
        n += dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
    return up, n


def test_the_box_is_24_columns_of_5_atoms_and_sends_6_of_100_flashes_along_the_axis():
    assert (e.COLUMNS, e.ROWS, e.ATOMS) == (24, 5, 120)
    assert e.CALL == 0.01
    assert e.TRIPS == 3
    assert pytest.approx(0.06) == e.SHARE
    assert e.LIFE_STEPS == 3 * 2 * 24


def test_the_page_starts_with_a_glimmer_mostly_to_the_sides():
    shown = e.figures(e.Laser())
    assert (e.Laser().pump, e.Laser().mirror) == (0.1, 0.5)
    assert not shown.lasing
    assert round(100 * shown.called_share) == 31
    assert shown.sideways > 10 * shown.beam


def test_each_mirror_asks_for_its_atoms_and_glass_for_more_than_there_are():
    needed = {name: e.threshold_atoms(e.Laser(1, mirror)) for name, mirror in e.MIRRORS.items()}
    assert needed["half"] == pytest.approx(34.7, abs=0.05)
    assert needed["good"] == pytest.approx(11.2, abs=0.05)
    assert needed["glass"] == pytest.approx(161, abs=0.5)
    assert needed["glass"] > e.ATOMS
    # There and back past so many atoms, the light grows by what the mirror then takes.
    assert HALF * math.exp(2 * e.CALL * needed["half"]) == pytest.approx(1)
    assert e.threshold_pump(e.Laser(1, HALF)) == pytest.approx(0.41, abs=0.005)
    assert e.threshold_pump(e.Laser(1, GLASS)) is None
    assert not e.figures(e.Laser(e.MOST_PUMP, GLASS)).lasing
    assert 1.5 / (e.threshold_pump(e.Laser(1, GOOD)) or 0) == pytest.approx(15, abs=0.5)
    # Plain glass throws back ((n − 1)/(n + 1))².
    assert pytest.approx(GLASS) == ((GLASS_INDEX - 1) / (GLASS_INDEX + 1)) ** 2


def test_past_the_threshold_the_atoms_stand_almost_still_and_the_beam_grows():
    low, high = e.figures(e.Laser(0.5, HALF)), e.figures(e.Laser(1.5, HALF))
    assert low.lasing and high.lasing
    assert (round(low.excited), round(high.excited)) == (31, 34)
    assert (round(low.beam), round(high.beam)) == (16, 97)


def test_past_the_threshold_most_of_what_is_pumped_more_goes_into_the_beam():
    # The status line says so at every setting of the two sliders.
    asked = 0
    for percent in range(4, 91):
        mirror = percent / 100
        at = e.threshold_pump(e.Laser(1, mirror))
        for pump in (0.01 * k for k in range(1, 151)):
            if at is None or pump < at:
                continue
            a, b = (e.figures(e.Laser(p, mirror)) for p in (pump, pump + 1e-4))
            lifted = (pump + 1e-4) * (e.ATOMS - b.excited) - pump * (e.ATOMS - a.excited)
            assert (b.beam - a.beam) / lifted > 0.6
            asked += 1
    assert asked > 7000


@pytest.mark.parametrize("mirror", [GLASS, HALF, GOOD])
@pytest.mark.parametrize("pump", [0.1, 0.4, 0.5, 1.0, 1.5])
def test_the_steady_state_is_where_the_equations_stepped_through_time_come_to_rest(pump: float, mirror: float):
    laser = e.Laser(pump, mirror)
    up, n = _stepped(laser, 90)
    shown = e.figures(laser)
    assert shown.excited == pytest.approx(up, rel=1e-6)
    assert shown.photons == pytest.approx(n, rel=1e-6)
    # What is lifted goes out: into the beam or to the sides.
    assert laser.pump * (e.ATOMS - shown.excited) == pytest.approx(shown.beam + shown.sideways, rel=1e-9)
    # The atoms never quite reach what the mirror asks for.
    assert shown.excited < shown.threshold_atoms


def test_one_photon_calls_as_many_as_come_by_themselves_and_a_hundred_99_of_100():
    assert e.called_share(1) == 0.5
    assert e.called_share(100) == pytest.approx(0.99, abs=0.001)
    assert e.called_share(0) == 0


def test_the_dice_agree_with_the_equation_far_above_the_threshold():
    laser = e.Laser(e.STRONG, HALF)
    shown, seen = e.figures(laser), e.average(laser, e.EXHIBIT_SEED, 30)
    assert round(shown.beam) == 55
    assert round(shown.photons) == 27
    assert round(100 * shown.called_share) == 96
    assert round(seen.beam) == 53
    assert seen.called_share == pytest.approx(shown.called_share, abs=0.02)
    assert seen.excited == pytest.approx(shown.excited, rel=0.05)


def test_called_photons_fly_in_bundles_with_the_ones_that_called_them():
    laser, box, fullest = e.Laser(e.STRONG, HALF), e.dark(e.EXHIBIT_SEED), []
    for k in range(20 * e.LIFE_STEPS):
        box = e.step(box, laser)
        if k > 5 * e.LIFE_STEPS and box.light:
            places = [place for place, _ in box.light]
            fullest.append(max(places.count(place) for place in set(places)) / len(places))
    # On average half of the light is in one of the 48 places of the way there and back.
    assert sum(fullest) / len(fullest) > 0.5


def test_near_the_threshold_one_run_of_the_dice_gave_a_fifth_less():
    laser = e.Laser(0.6, HALF)
    seen = e.average(laser, 7, 60)
    assert seen.beam / e.figures(laser).beam == pytest.approx(0.8, abs=0.03)


def test_an_ordinary_laser_leaps_from_1_to_10_million_photons_and_the_box_only_bends():
    assert USUAL_FROM < e.USUAL_SHARE < USUAL_TO
    assert e.photons_over(0.5, e.USUAL_SHARE) == pytest.approx(1, rel=1e-6)
    assert e.photons_over(2, e.USUAL_SHARE) == pytest.approx(1e7, rel=1e-6)
    assert e.photons_over(2, e.SHARE) / e.photons_over(0.5, e.SHARE) < 25
    # Both ways to write the root meet at the threshold.
    assert e.photons_over(1 - 1e-12, 0.06) == pytest.approx(e.photons_over(1 + 1e-12, 0.06))
    # With atoms to spare the box's own steady state is the same curve.
    n, r, b = e.photons_over(1.3, 0.06), 1.3, 0.06
    assert r * (n + 1) == pytest.approx(n * (1 + b * n))


def test_a_lamp_has_one_called_photon_in_some_3400_and_a_laser_holds_600_million():
    lamp = e.lamp_photons(e.LAMP_K, e.RED_NM)
    assert (e.LAMP_K, e.RED_NM) == (2800, 632.8)
    assert lamp == pytest.approx(0.0003, abs=0.00001)
    assert 1 / e.called_share(lamp) == pytest.approx(3400, rel=0.02)
    tube = e.tube_photons(e.TUBE_MW, e.TUBE_M, e.TUBE_MIRROR, e.RED_NM)
    assert (e.TUBE_MW, e.TUBE_M, e.TUBE_MIRROR) == (1, 0.3, 0.99)
    assert tube == pytest.approx(634e6, rel=0.001)


def test_the_box_keeps_its_atoms_and_photons_in_order_and_repeats_a_run():
    laser = e.Laser(3, HALF)
    box = again = e.dark(7)
    lifted_most = 0
    for _ in range(600):
        before = box
        box, again = e.step(box, laser), e.step(again, laser)
        # Each photon more came from an atom, each one less left through the mirror.
        assert len(box.light) == len(before.light) + box.called + box.own - len(box.out)
        fallen = box.called + box.own + len(box.flashes)
        assert sum(box.up) >= sum(before.up) - fallen
        assert all(0 <= place < e.TRIP_STEPS and 0 <= row < e.ROWS for place, row in box.light)
        assert all(0 <= turn < 1 for _, turn in box.flashes)
        lifted_most = max(lifted_most, sum(box.up))
    assert box == again
    assert lifted_most > e.threshold_atoms(laser)


def test_no_pump_leaves_the_box_dark():
    shown = e.figures(e.Laser(0, HALF))
    assert (shown.excited, shown.photons, shown.beam, shown.called_share) == (0, 0, 0, 0)
    box = e.dark(1)
    for _ in range(50):
        box = e.step(box, e.Laser(0, HALF))
    assert not any(box.up) and not box.light


@pytest.mark.parametrize(("pump", "mirror"), [(-0.1, 0.5), (3.1, 0.5), (math.nan, 0.5), (1, 0), (1, 1), (1, math.nan)])
def test_a_laser_outside_the_bounds_is_refused(pump: float, mirror: float):
    with pytest.raises(ValueError):
        e.Laser(pump, mirror)


def test_bad_questions_are_refused():
    for bad in (
        lambda: e.called_share(-1),
        lambda: e.photons_over(-1, 0.1),
        lambda: e.photons_over(1, 0),
        lambda: e.lamp_photons(0, 600),
        lambda: e.tube_photons(1, 0.3, 1, 600),
        lambda: e.dark(-1),
        lambda: e.average(e.Laser(), 1, 0),
    ):
        with pytest.raises(ValueError):
            bad()
