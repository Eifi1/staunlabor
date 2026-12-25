"""The shrimp with the bang (``pistolshrimp``): every figure the page, its checks and its section in the docs state, and
the model's behaviour behind them."""

from __future__ import annotations

import functools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import pistolshrimp as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cavitation_shrimp as engine
from staunlabor.domain.experiments import pistolshrimp_figures as figures
from staunlabor.domain.experiments import pistolshrimp_run as run
from staunlabor.domain.experiments.cavitation_shrimp import Figures, Moment, Snap

pytestmark = pytest.mark.unit

PAGE = Snap()
#: The paper's film (Versluis et al. 2000): from the shut claw to the collapse, the collapse alone, µs; the shrimp and its
#: claw, cm; pictures a second; how closely bang and collapse agree, µs; how many snaps.
SHUT_TO_BANG_US = 650
FALL_US = 300
SHRIMP_CM, CLAW_CM = 5.5, 2.8
PICTURES = 40_500
AGREE_US = 25
SNAPS = 108
#: The peak the paper's own model gives at 4 cm, Pa.
PAPER_PEAK_PA = 2e8


@functools.cache
def _snapped(snap: Snap) -> tuple[list[Moment], Figures]:
    moments = run(snap)
    return moments, figures(snap, moments)


def _shown(snap: Snap) -> Figures:
    return _snapped(snap)[1]


def test_the_page_s_snap_makes_a_bubble_of_3_6_mm_that_falls_in_within_a_third_of_a_millisecond():
    f = _shown(PAGE)
    assert (PAGE.speed_m_s, PAGE.width_us, PAGE.depth_m) == (21.0, 360.0, 0.0)
    assert f.ending == "bang"
    assert f.largest_m and f.fall_s and f.lasts_s and f.rayleigh_s and f.wall_m_s
    assert f"{f.largest_m * 1000:.2f}" == "3.63"
    assert f"{f.fall_s * 1e6:.0f}" == "337" and f"{f.rayleigh_s * 1e6:.0f}" == "336"
    assert f"{f.lasts_s * 1e6:.0f}" == "981"
    # The film's bubble fell in faster and was gone sooner.
    assert f.fall_s * 1e6 > FALL_US and f.lasts_s * 1e6 > SHUT_TO_BANG_US
    # Half the speed of sound in water, where the model stops.
    assert f"{f.wall_m_s:.0f}" == "723" and f"{f.wall_m_s / engine.SOUND_M_S:.1f}" == "0.5"


def test_the_jet_pulls_at_the_water():
    f = _shown(PAGE)
    assert f"{f.drop_pa / 1000:.1f}" == "220.5" and f"{f.lowest_pa / 1000:.1f}" == "-120.5"
    # At the surface it takes 14 m/s, and at exactly that there is none yet.
    assert math.sqrt(2 * (engine.SURFACE_PA - engine.VAPOUR_PA) / engine.RHO) == pytest.approx(14.0, abs=1e-12)
    assert _shown(replace(PAGE, speed_m_s=14.0)).ending == "none"
    assert _shown(replace(PAGE, speed_m_s=14.5)).ending == "bang"


def test_the_bubble_goes_on_growing_when_the_pull_is_over():
    moments, _ = _snapped(PAGE)
    top = max(moments, key=lambda m: m.radius_m)
    begun = engine.onset_s(PAGE)
    assert begun is not None and top.t_s > -begun
    assert top.jet_pa > 0.97 * engine.SURFACE_PA
    # The bang comes at the end: up to the largest radius the sound at 4 cm stays under a tenth of the measured peak.
    assert max(abs(m.sound_pa) for m in moments if m.t_s <= top.t_s) < 0.11 * engine.SNAP_PA
    assert moments[-1].sound_pa == max(m.sound_pa for m in moments) > engine.SNAP_PA
    assert PAPER_PEAK_PA / engine.SNAP_PA == 2500


def test_too_slow_or_too_deep_there_is_no_bubble_and_no_bang():
    slow = _shown(replace(PAGE, speed_m_s=12.0))
    assert slow.ending == "none" and slow.largest_m is None and f"{slow.lowest_pa / 1000:.1f}" == "28.0"
    assert slow.deepest_m is None
    deep = _shown(replace(PAGE, depth_m=15.0))
    assert deep.ending == "none" and deep.deepest_m is not None and f"{deep.deepest_m:.1f}" == "12.5"
    assert f"{deep.lowest_pa / 1000:.1f}" == "26.6"
    fast = _shown(replace(PAGE, speed_m_s=25.0))
    assert fast.largest_m and fast.deepest_m
    assert f"{fast.largest_m * 1000:.1f}" == "5.9" and f"{fast.deepest_m:.1f}" == "21.9"
    # Ten metres of water press about as hard as the air at the sea.
    assert f"{engine.RHO * engine.G0 * 10 / 1000:.0f}" == "98"
    five = _shown(replace(PAGE, depth_m=5.0))
    assert five.largest_m and f"{five.largest_m * 1000:.1f}" == "1.9"


def test_a_bubble_that_hardly_grows_is_caught_by_its_air():
    f = _shown(replace(PAGE, speed_m_s=14.1))
    assert f.ending == "gentle" and f.largest_m and f"{f.largest_m * 1000:.2f}" == "0.02"
    assert f.lasts_s is None and f.energy_j is None


@pytest.mark.parametrize("speed", engine.SPEEDS_M_S)
@pytest.mark.parametrize("width", engine.WIDTHS_US)
@pytest.mark.parametrize("depth", [0.0, 12.0, 35.0, 50.0])
def test_every_corner_of_the_sliders_comes_to_an_end(speed: float, width: float, depth: float):
    moments, f = _snapped(Snap(speed, width, depth))
    assert (f.ending == "none") == (f.lowest_pa >= engine.VAPOUR_PA)
    assert len(moments) < 1000 and all(math.isfinite(m.sound_pa) for m in moments)
    assert moments[-1].t_s + engine.BEFORE * width * 1e-6 < 3.3e-3


def test_the_nucleus_matters_little(monkeypatch: pytest.MonkeyPatch):
    at_ten = _shown(PAGE).largest_m
    monkeypatch.setattr(engine, "NUCLEUS_M", 5e-5)
    at_fifty = figures(PAGE, run(PAGE)).largest_m
    assert at_ten and at_fifty and f"{100 * (at_fifty / at_ten - 1):.0f}" == "2"


def test_finer_steps_change_nothing_that_is_shown(monkeypatch: pytest.MonkeyPatch):
    coarse = _shown(PAGE)
    monkeypatch.setattr(engine, "STEP_SHARE", 0.004)
    monkeypatch.setattr(engine, "SWING_SHARE", 0.03)
    fine = figures(PAGE, run(PAGE))
    assert coarse.largest_m and coarse.lasts_s
    assert fine.largest_m == pytest.approx(coarse.largest_m, rel=1e-5)
    assert fine.lasts_s == pytest.approx(coarse.lasts_s, rel=1e-4)


def test_rayleigh_s_factor_and_the_course_of_his_collapse():
    assert pytest.approx(math.sqrt(1.5 * math.pi) * math.gamma(5 / 6) / math.gamma(1 / 3), rel=1e-9) == engine.RAYLEIGH
    # Nine tenths of the time gone and still half as wide; the first tenth of the radius takes nearly half the time.
    assert f"{engine.time_share(0.5):.2f}" == "0.90" and f"{engine.time_share(0.9):.2f}" == "0.47"
    assert engine.time_share(1.0) == 0 and engine.time_share(0.001) == pytest.approx(1, abs=1e-5)
    # Obreschkow's approximation r = (1 − t²)^(2/5) holds it to a hundredth of the radius.
    for share in (0.9, 0.7, 0.5, 0.3, 0.1):
        assert (1 - engine.time_share(share) ** 2) ** 0.4 == pytest.approx(share, abs=0.01)


def test_the_wall_gets_faster_the_smaller_the_bubble():
    speed = [math.sqrt(2 / 3 * 98_000 / 1000 * (r**-3 - 1)) for r in (0.5, 0.1, 0.05)]
    assert [f"{v:.0f}" for v in speed] == ["21", "255", "723"]
    # The loop, which has the gas and the pressure's return, comes to the same at its end.
    assert _shown(PAGE).wall_m_s == pytest.approx(speed[-1], rel=1e-3)


def test_the_bang_beside_a_ship():
    loud, f = engine.loudness(), _shown(PAGE)
    assert f"{loud.near_db:.0f}" == "218" and f"{loud.metre_db:.0f}" == "190" and f"{loud.air_db:.0f}" == "129"
    assert f"{loud.metre_pa / 1000:.1f}" == "3.2" and f"{loud.ship_pa / 1000:.1f}" == "2.5"
    assert f"{loud.near_db - loud.metre_db:.0f}" == "28" and 1 / engine.NEAR_M == 25
    assert f"{loud.ship_w:.0f}" == "54"
    assert f.energy_j and f.ship_s
    assert f"{f.energy_j * 1000:.1f}" == "19.7" and f"{f.ship_s * 1000:.2f}" == "0.37"
    # The same intensity in air: the reference pressures, 20 µPa for 1, and the two media's ρc.
    assert f"{20 * math.log10(20) + 10 * math.log10(1000 * 1480 / (1.21 * 343)):.1f}" == "61.5"


def test_the_shrimp_as_the_paper_has_it():
    assert f"{CLAW_CM / SHRIMP_CM:.1f}" == "0.5"
    # Bang and collapse agree to within a picture of the film.
    assert f"{1e6 / PICTURES:.0f}" == str(AGREE_US)
    assert SNAPS > 100


def test_the_drops_the_checks_words_state():
    assert engine.drop_pa(Snap(speed_m_s=25.0)) == 312_500 == 98_000 + 214_500
    assert f"{engine.RHO * engine.G0:.0f}" == "9807"


def test_the_checks_hold():
    cases = results("pistolshrimp")
    assert [c.key for c in cases] == ["radius", "drop", "fall", "near", "metre", "deepest"]
    assert [c.derived for c in cases] == [False, False, False, False, False, True]
    for case in cases:
        assert abs(case.measured / case.expected - 1) <= case.tolerance, case.key
    assert len(checks.CASES) == 6


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"speed_m_s": 4.0}, "5 to 30 m/s"),
        ({"speed_m_s": math.nan}, "5 to 30 m/s"),
        ({"width_us": 501.0}, "100 to 500"),
        ({"depth_m": -1.0}, "0 to 50 m"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Snap(**change)


def test_a_share_of_naught_is_refused():
    with pytest.raises(ValueError, match="above naught"):
        engine.time_share(0.0)


def test_the_page_s_bubble_is_half_as_wide_after_nine_tenths_of_rayleigh_s_time():
    snap = engine.Snap()
    figures = engine.figures(snap, engine.run(snap))
    assert figures.half_s is not None and figures.rayleigh_s is not None
    assert f"{figures.half_s / figures.rayleigh_s:.2f}" == "0.90"
