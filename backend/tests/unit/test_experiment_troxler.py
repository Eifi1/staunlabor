"""The engine of the ring that vanishes against the sources and against the sentences of its page.

Every figure in the page's sentences is asserted here: the soft ring gone after 6.6 s with a still eye and 10.4 s with a jumping
one, the pause of 2.0 s that 16 of 100 jumps leave, 47 % brought back; the sharp ring's 7 minutes and 3 in 1000; the edge of 1.1
degrees; the study's 7.5 against the model's 7.3 s and its 9.1 against 25, or 10 s for the good half that end within the study's 20; the pauses 2.2 and 1.9 s; the distance to sit at. The mean wait
against stares thrown one by one, the drawn stare against its own rules, the refusals, and the checks with their sources.
"""

from __future__ import annotations

import math
import random
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import troxler as checks
from staunlabor.domain.experiments import troxler_fading as engine
from staunlabor.domain.experiments import troxler_figures, troxler_stare

pytestmark = pytest.mark.unit

PAGE = engine.Ring()
SHARP = replace(PAGE, edge_deg=0.1)
WIDE = replace(PAGE, edge_deg=1.2)
STUDY = engine.Ring(0.48, 4.0, 1.8, 0.89)


def test_the_page_starts_with_a_soft_ring_four_degrees_from_the_cross():
    assert (PAGE.edge_deg, PAGE.distance_deg, PAGE.strength, PAGE.jumps_per_s) == (0.8, 4.0, 3.0, 0.9)
    assert (engine.TAU_S, engine.JUMP_DEG, engine.LENGTH_S) == (6.0, 0.375, 60)
    assert engine.TAU_S == (4 + 8) / 2 and engine.JUMP_DEG == (0.25 + 0.5) / 2


def test_the_soft_ring_needs_a_pause_of_two_seconds():
    f = troxler_figures(PAGE)
    assert f"{f.still_s:.1f}" == "6.6" and f"{f.pause_s:.1f}" == "2.0"
    assert f"{100 * f.share:.0f}" == "47" and f"{f.pauses_pct:.0f}" == "16"
    assert f"{f.expected_s:.1f}" == "10.4"


def test_the_sharp_ring_takes_seven_minutes():
    f = troxler_figures(SHARP)
    assert f.share == 1 and f.pause_s == pytest.approx(f.still_s) and f"{f.pause_s:.1f}" == "6.6"
    assert f"{10 * f.pauses_pct:.0f}" == "3" and f"{f.expected_s / 60:.0f}" == "7"


def test_from_an_edge_of_about_one_degree_no_jump_brings_the_ring_back():
    f = troxler_figures(WIDE)
    assert f"{f.limit_deg:.1f}" == "1.1" and f.limit_deg == pytest.approx(3 * 0.375)
    assert f.pause_s == 0 and f.expected_s == f.still_s and f.pauses_pct == 100
    assert troxler_figures(replace(PAGE, edge_deg=1.12)).pause_s > 0


def test_with_a_steady_eye_the_edge_does_not_matter():
    assert len({troxler_figures(ring).still_s for ring in (PAGE, SHARP, WIDE)}) == 1


def test_a_softer_fainter_farther_ring_and_a_calmer_eye_make_it_go_sooner():
    wait = troxler_figures(PAGE).expected_s
    for change in ({"edge_deg": 0.9}, {"strength": 2.5}, {"distance_deg": 6.0}, {"jumps_per_s": 0.5}):
        assert troxler_figures(replace(PAGE, **change)).expected_s < wait


def _ends(ring: engine.Ring, count: int) -> list[float]:
    """When the ring first goes in ``count`` stares, thrown jump by jump."""
    draw = random.Random(575)
    f = troxler_figures(ring)
    ends = []
    for _ in range(count):
        jump, ready = 0.0, f.still_s
        while (later := jump + draw.expovariate(ring.jumps_per_s)) < ready:
            jump, ready = later, max(f.still_s, later + f.pause_s)
        ends.append(ready)
    return ends


@pytest.mark.parametrize(("edge", "ended", "mean"), [(0.02, "54", "10"), (0.48, "98", "7")])
def test_cut_at_20_s_as_in_the_study_only_the_sharp_edge_s_mean_changes_much(edge, ended, mean):
    ends = _ends(replace(STUDY, edge_deg=edge), 40_000)
    within = [end for end in ends if end < 20]
    assert abs(100 * len(within) / len(ends) - float(ended)) < 1
    assert f"{sum(within) / len(within):.0f}" == mean


def test_the_model_meets_the_study_s_soft_edge_and_takes_longer_at_its_sharp_one():
    assert STUDY.edge_deg == pytest.approx(0.12 * 4)
    soft, sharp = troxler_figures(STUDY), troxler_figures(replace(STUDY, edge_deg=0.02))
    assert f"{soft.pause_s:.2f}" == "2.05" and f"{soft.expected_s:.1f}" == "7.3"
    assert f"{sharp.expected_s:.0f}" == "25"
    # Measured with the edge one pixel wide: 9.12 s.
    assert sharp.expected_s > 2.5 * 9.12


def test_the_measured_pauses_lie_on_the_line():
    assert [f"{pause:.1f}" for _, pause in engine.PAUSES] == ["2.2", "2.1", "1.9"]
    assert f"{engine.PAUSE_PER_DEG:.3f}" == "-0.079"
    for distance, measured in engine.PAUSES:
        assert troxler_figures(replace(STUDY, distance_deg=distance)).pause_s == pytest.approx(measured, rel=0.01)


def test_the_field_is_true_to_scale_from_3_3_times_its_width():
    assert f"{1 / (2 * math.tan(math.radians(17 / 2))):.1f}" == "3.3"


@pytest.mark.parametrize("ring", [PAGE, STUDY, engine.Ring(0.1, 4.0, 2.0, 0.5), engine.Ring(0.7, 2.0, 3.0, 0.6)])
def test_the_mean_wait_is_that_of_many_stares_thrown_one_by_one(ring):
    ends = _ends(ring, 20_000)
    assert sum(ends) / len(ends) == pytest.approx(troxler_figures(ring).expected_s, rel=0.03)


@pytest.mark.parametrize("ring", [PAGE, SHARP, WIDE, engine.Ring(0.02, 2.0, 5.0, 3.0), engine.Ring(2.0, 6.0, 1.5, 0.2)])
@pytest.mark.parametrize("seed", [1, 10, 2**32 - 1])
def test_a_stare_is_out_of_sight_exactly_while_it_is_too_weak(ring, seed):
    run = troxler_stare(ring, seed)
    assert list(run.jumps_s) == sorted(run.jumps_s) and all(0 < t < 60 for t in run.jumps_s)
    assert run.track[0] == (0.0, ring.strength) and run.track[-1][0] == 60
    weak = [t for t, strength in run.track if strength < 1 - 1e-9]
    if run.gone_s is None:
        assert not weak and run.hidden_s == 0
    else:
        assert not weak or min(weak) >= run.gone_s - 1e-9
        assert 0 < run.hidden_s <= 60 - run.gone_s + 1e-9


def test_the_page_s_first_example_goes_after_ten_seconds():
    run = troxler_stare(PAGE, 10)
    assert run.gone_s is not None and f"{run.gone_s:.1f}" == "10.4"
    assert len(run.jumps_s) == 58


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"edge_deg": 0.0}, "0.02 to 2 degrees wide"),
        ({"distance_deg": 7.0}, "2 to 6 degrees"),
        ({"strength": math.nan}, "1.5 to 5 times"),
        ({"jumps_per_s": 0.0}, "0.2 to 3 times"),
    ],
)
def test_a_ring_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("troxler")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"study": "7.51", "near": "2.22", "still": "6.59", "jump": "25.00", "limit": "1.12", "wait": "10.44"}
    assert {key: f"{r.expected:.2f}" for key, r in checked.items()} == said
    assert f"{checked['study'].measured:.1f}" == "7.3" and f"{checked['near'].measured:.2f}" == "2.20"
    assert checked["study"].tolerance == pytest.approx(2 * 0.48 / 7.51, abs=0.003)
    assert checked["near"].tolerance == pytest.approx(0.242 / 2.220, abs=0.003)


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "7.51 ± 0.48 seconds" in said["study"] and "0.89 ± 0.12 Hz" in said["study"] and "12%" in said["study"]
    assert "automatically after 20 seconds" in said["study"]
    assert all(f"{1000 * pause:,.0f} ±" in said["near"] for _, pause in engine.PAUSES)
    assert "4-8 s" in said["still"]
