"""The engine of the particles going round against the physics its page states.

Every figure in the page's sentences is asserted here: the small machine's 8.0 million rounds a second, 44 pushes, 176 keV and
2.7 µs, its three protons side by side after 62 ns; the large machine's 29 MeV on a circle of 1.4 m in an even field, with 3 %
fewer rounds a second, its 70 MeV with the beat 3 % slower, its 595 MeV and 79 % of the speed of light in the growing one;
four times the voltage for twice the energy; the patent's radius that does not fit its energy. The pushes against a particle
moved in small steps of time, the refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import cyclotron as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cyclotron as engine
from staunlabor.domain.experiments import cyclotron_figures, cyclotron_place

pytestmark = pytest.mark.unit

SMALL = engine.Machine()
LARGE = replace(SMALL, field_t=0.55, radius_m=4.5, gap_kv=1400.0)
GROWING = replace(LARGE, field="growing")
CORNERS = [
    engine.Machine(*corner)
    for corner in itertools.product(
        engine.REST_MEV,
        engine.FIELD_T,
        engine.RADIUS_M,
        engine.GAP_KV,
        (*engine.TUNED_PERCENT, 0.0),
        ("uniform", "growing"),
    )
]


def test_the_small_machine_brings_a_proton_to_the_edge_with_44_pushes_of_4_kv():
    shown = cyclotron_figures(SMALL)
    assert (SMALL.field_t, SMALL.radius_m, SMALL.gap_kv) == (0.525, 0.115, 4.0)
    assert (shown.outcome, shown.top_pushes) == ("edge", 44)
    assert (f"{1000 * shown.top_mev:.0f}", f"{shown.top_us:.1f}", f"{shown.beat_mhz:.1f}") == ("176", "2.7", "8.0")
    assert f"{shown.swing_ns:.0f}" == "125"


def test_a_push_of_4_kv_gives_at_most_4_kev_and_an_alpha_particle_with_two_charges_8():
    for particle, kev in (("proton", 4.0), ("deuteron", 4.0), ("alpha", 8.0)):
        energies = [0.0, *(c.energy_mev for c in engine.crossings(replace(SMALL, particle=particle)).crossings)]
        gains = [1000 * (after - before) for before, after in itertools.pairwise(energies)]
        assert gains[0] == pytest.approx(kev) and max(gains) <= kev + 1e-9


def test_three_protons_on_three_circles_need_62_ns_for_half_a_round():
    swing_s = cyclotron_figures(SMALL).swing_ns * 1e-9
    speeds = []
    for third in (1, 2, 3):
        radius = SMALL.radius_m * third / 3
        speed = engine.share("proton", engine.energy_at_mev(SMALL, radius)) * engine.LIGHT_M_S
        assert f"{math.pi * radius / speed * 1e9:.0f}" == f"{swing_s / 2 * 1e9:.0f}" == "62"
        speeds.append(speed)
    assert speeds[2] / speeds[0] == pytest.approx(3, rel=1e-3)


def test_the_large_machine_with_an_even_field_loses_its_proton_at_29_mev():
    shown = cyclotron_figures(LARGE)
    assert shown.outcome == "slipped"
    assert (f"{shown.top_mev:.0f}", f"{shown.top_radius_m:.1f}") == ("29", "1.4")
    assert f"{100 * (1 - shown.top_turn_mhz / shown.beat_mhz):.0f}" == "3"
    # The last pushes brake it back almost to rest.
    last = engine.crossings(LARGE).crossings[-1]
    assert last.push < -0.99 and last.energy_mev < LARGE.gap_kv / 1000


def test_a_beat_3_per_cent_slower_brings_70_mev_first_too_early_then_too_late():
    tuned = replace(LARGE, tuned_percent=-3.0)
    assert f"{cyclotron_figures(tuned).top_mev:.0f}" == "70"
    # Late against the voltage, in swings: the push's own number is taken off.
    late = [c.swings - k / 2 for k, c in enumerate(engine.crossings(tuned).crossings)]
    turning = late.index(min(late))
    assert min(late) < 0 < late[-1] and 0 < turning < len(late) - 1


def test_a_field_that_grows_outwards_keeps_every_round_as_long_and_reaches_595_mev():
    shown = cyclotron_figures(GROWING)
    assert (shown.outcome, f"{shown.top_mev:.0f}", f"{100 * shown.top_share:.0f}") == ("edge", "595", "79")
    assert shown.top_turn_mhz == shown.beat_mhz and shown.ceiling_mev is None
    assert all(c.push == 1 for c in engine.crossings(GROWING).crossings)
    # PSI's 186 rounds from 72 to 590 MeV are what the page's 1.4 MV would take, two pushes a round.
    assert (590 - 72) / (2 * LARGE.gap_kv / 1000) == pytest.approx(186, abs=1.5)
    # And its 0.55 T put 72 MeV at 2.1 m.
    assert f"{engine.radius_at_m(GROWING, 72.0):.1f}" == "2.1"


def test_the_circle_of_an_energy_has_that_energy():
    for machine, energy in itertools.product((SMALL, LARGE, GROWING), (0.01, 1.0, 100.0)):
        assert engine.energy_at_mev(machine, engine.radius_at_m(machine, energy)) == pytest.approx(energy, rel=1e-9)
    assert engine.energy_at_mev(replace(GROWING, field_t=2.0), 4.5) is None


def test_four_times_the_voltage_gives_twice_the_energy():
    for kv in (10.0, 100.0):
        less, more = (cyclotron_figures(replace(LARGE, gap_kv=v)) for v in (kv, 4 * kv))
        assert more.ceiling_mev == pytest.approx(2 * less.ceiling_mev)
        assert more.top_mev == pytest.approx(2 * less.top_mev, rel=2e-3)


@pytest.mark.parametrize(
    "machine", [SMALL, LARGE, replace(LARGE, tuned_percent=-3.0), replace(SMALL, particle="alpha")]
)
def test_the_half_circles_and_pushes_are_what_small_steps_of_time_find(machine):
    """A particle turned step by step at the frequency of its energy, pushed whenever half a turn is done."""
    rest, charge = engine.REST_MEV[machine.particle], engine.CHARGES[machine.particle]
    omega = charge * engine.LIGHT_M_S**2 * machine.field_t / (rest * 1e6)
    drive = omega * (1 + machine.tuned_percent / 100)
    energy = charge * machine.gap_kv / 1000
    dt, time, turned = 1e-3 / omega, 0.0, 0.0
    found = engine.crossings(machine).crossings
    for crossing in found[1:20]:
        rate = omega / (1 + energy / rest)
        while turned + rate * dt < math.pi:
            turned += rate * dt
            time += dt
        time += (math.pi - turned) / rate
        turned = 0.0
        # Seen from the gap the voltage turns round between two crossings: its size counts, with the sign of the way.
        side = 1 if found.index(crossing) % 2 == 0 else -1
        energy += side * charge * machine.gap_kv / 1000 * math.cos(drive * time)
        assert energy == pytest.approx(crossing.energy_mev, rel=1e-9)
        assert drive * time / (2 * math.pi) == pytest.approx(crossing.swings, rel=1e-9)


def test_the_particle_runs_on_its_half_circles_from_crossing_to_crossing():
    run = engine.crossings(SMALL)
    for k in (0, 1, 20, 42):
        here, after = run.crossings[k], run.crossings[k + 1]
        middle = cyclotron_place(run, (here.swings + after.swings) / 2)
        assert middle.pushes == k + 1
        assert abs(middle.across_m) == pytest.approx(here.radius_m)
        assert (middle.across_m > 0) == (k % 2 == 0)
        assert middle.along_m == pytest.approx((here.along_m + after.along_m) / 2)
    assert cyclotron_place(run, -1.0) == engine.Place(1, run.crossings[0].along_m, 0.0)
    assert cyclotron_place(run, 1e6) == engine.Place(44, run.crossings[-1].along_m, 0.0)
    # The spiral lies about the middle: the last crossings are as far out as their circles are wide.
    assert abs(run.crossings[-1].along_m) == pytest.approx(run.crossings[-1].radius_m, rel=0.01)


def test_every_machine_the_sliders_allow_has_a_run_and_figures():
    seen = set()
    for machine in CORNERS:
        run, shown = engine.crossings(machine), cyclotron_figures(machine)
        seen.add(run.outcome)
        assert 1 <= len(run.crossings) <= engine.MOST_PUSHES
        assert all(c.energy_mev > 0 and -1 <= c.push <= 1 for c in run.crossings)
        assert 0 < shown.top_share < 1
        if run.outcome == "edge":
            assert run.crossings[-1].radius_m >= machine.radius_m and shown.top_pushes == len(run.crossings)
        if run.outcome == "still":
            assert len(run.crossings) == engine.MOST_PUSHES
    assert seen == {"edge", "slipped", "still"}


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"particle": "electron"}, "a proton, a deuteron or an alpha"),
        ({"field": "falling"}, "uniform or growing"),
        ({"field_t": 0.2}, "0.3 to 2 T"),
        ({"radius_m": 6.0}, "5 cm to 5 m"),
        ({"gap_kv": math.nan}, "1 kV to 2 MV"),
        ({"tuned_percent": -5.1}, "at most 5 %"),
    ],
)
def test_a_machine_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(SMALL, **change)


def test_a_time_that_is_no_number_is_refused():
    with pytest.raises(ValueError, match="a number"):
        cyclotron_place(engine.crossings(SMALL), math.nan)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("cyclotron")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert f"{checked['wave'].measured:.2f}" == "37.46" and checked["wave"].expected == 37.5
    assert 0.9e-4 < 1 - checked["edge"].measured / checked["edge"].expected < 1e-4
    assert f"{checked['slower'].measured:.2f}" == "8.13" and f"{engine.beat_mhz(LARGE):.2f}" == "8.38"
    assert f"{100 * checked['injected'].measured:.1f}" == "37.1"
    assert f"{checked['ring'].measured:.0f}" == "595" and 0.005 < checked["ring"].deviation < 0.01
    assert f"{checked['ceiling'].measured:.2f}" == f"{checked['ceiling'].expected:.2f}" == "2.44"
    weak = cyclotron_figures(replace(LARGE, gap_kv=10.0))
    assert weak.top_pushes == 320


def test_the_patent_s_radius_does_not_fit_its_energy_but_11_5_cm_do():
    for radius, kv in ((0.045, 26.7), (0.115, 174.6)):
        energy = (
            engine.CHARGES["proton"] * (0.525 * radius * engine.LIGHT_M_S) ** 2 / (2 * engine.REST_MEV["proton"] * 1e6)
        )
        assert energy / 1000 == pytest.approx(kv, abs=0.05)


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "5250 and 10,500 gauss" in said["wave"] and "37.5 meters" in said["wave"]
    assert "37% of the speed of light (72 MeV)" in said["injected"]
    assert "eight sector magnets and four accelerator cavities" in said["ring"]
    assert "proton kinetic energies of roughly 10 MeV" in said["ceiling"]
    assert "radius of 2.1 m" in said["ring"] and "radius of 4.5 m" in said["ring"] and "590 MeV" in said["ring"]
