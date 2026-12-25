"""The race with the soup can (``souprace``): every figure the page, its checks and its catalogue text state.

The page's race on 2 m at 10°; the shares of ball, cylinder and ring; the can's at the start, at the foot and
once its soup keeps up; the soups that tie with the ball and the cylinder; where the solid ones begin to slide;
the liquid's sums against the diffusion equation stepped on a grid; the source's instability, for water almost at
once; the refusals; and the six checks with the numbers their words carry.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rolling_race as engine
from staunlabor.domain.experiments import souprace_figures
from staunlabor.domain.experiments.rolling_race import Setup

pytestmark = pytest.mark.unit

PAGE = Setup()
#: The viscosity a liquid's hint is worked out from: mPa·s at 20 °C, 26 °C and 20 °C (Wikipedia, "Viscosity" and
#: "List of viscosities": water 1.0016, olive oil 56.2, honey about 2000 to 10,000), and densities assumed, kg/L.
WATER, OLIVE_OIL, HONEY = 1.0016 / 0.998, 56.2 / 0.91, 2000 / 1.4
#: Supekar and Panchagnula's critical Reynolds number, Ω·R²/ν.
CRITICAL = 5.6


def _of(setup: Setup, who: str) -> engine.Finish:
    return next(f for f in souprace_figures(setup).finishes if f.who == who)


def test_on_the_page_s_ramp_the_can_of_broth_is_down_first_then_ball_cylinder_ring() -> None:
    assert (PAGE.angle_deg, PAGE.length_m, PAGE.contents, PAGE.viscosity_mm2_s) == (10.0, 2.0, "liquid", 1.0)
    f = souprace_figures(PAGE)
    assert [x.who for x in f.finishes] == ["can", "ball", "cylinder", "ring"]
    assert [f"{x.time_s:.2f}" for x in f.finishes] == ["1.66", "1.81", "1.88", "2.17"]
    assert [f"{100 * x.forward:.0f}" for x in f.finishes] == ["84", "71", "67", "50"]
    assert f"{f.drop_m:.3f}" == "0.347"
    # Full contents: down after both, ahead of the ring only.
    solid = souprace_figures(replace(PAGE, contents="solid"))
    assert [x.who for x in solid.finishes] == ["ball", "cylinder", "can", "ring"]


def test_the_can_is_the_source_s_and_starts_with_89_percent_and_ends_with_64() -> None:
    assert 2 * PAGE.can_radius_m == 0.065 and PAGE.side_kg == 0.0385 and PAGE.soup_kg == 0.296
    assert PAGE.lids_kg == 2 * 0.00625 and PAGE.side_kg + PAGE.lids_kg == pytest.approx(0.051)
    f = souprace_figures(PAGE)
    assert f"{100 * f.can_start:.0f}" == "89" and f"{100 * f.can_end:.0f}" == "64"
    assert f.can_end < f.can_foot < f.can_start
    assert souprace_figures(replace(PAGE, contents="free")).can_foot == f.can_start
    assert souprace_figures(replace(PAGE, contents="solid")).can_foot == f.can_end


def test_size_changes_no_time_and_a_share_is_one_over_one_plus_beta() -> None:
    for size in (0.01, 0.1):
        assert souprace_figures(replace(PAGE, size_m=size)) == souprace_figures(PAGE)
    assert engine.BETAS == {"ball": 0.4, "cylinder": 0.5, "ring": 1.0}
    assert [engine.solid_share(b) for b in engine.BETAS.values()] == pytest.approx([5 / 7, 2 / 3, 1 / 2])


def test_the_can_ties_with_the_ball_at_79_and_the_cylinder_at_316_and_always_beats_the_ring() -> None:
    ball, cylinder = engine.tie_mm2_s(PAGE, "ball"), engine.tie_mm2_s(PAGE, "cylinder")
    assert ball is not None and cylinder is not None
    assert f"{ball:.0f}" == "79" and f"{cylinder:.0f}" == "316"
    assert engine.tie_mm2_s(PAGE, "ring") is None
    tied = replace(PAGE, viscosity_mm2_s=ball)
    assert engine.finish_s(tied, "can") == pytest.approx(engine.finish_s(PAGE, "ball"), rel=1e-9)
    assert engine.finish_s(replace(PAGE, contents="solid"), "can") < engine.finish_s(PAGE, "ring")
    # The thicker, the later, between the two limits.
    times = [engine.finish_s(replace(PAGE, viscosity_mm2_s=v), "can") for v in (1.0, 10.0, 100.0, 1e3, 1e4, 1e5)]
    assert times == sorted(times)
    assert engine.finish_s(replace(PAGE, contents="free"), "can") < times[0]
    assert times[-1] < engine.finish_s(replace(PAGE, contents="solid"), "can")


def test_with_50_the_can_is_down_before_the_ball_though_slower_at_the_foot() -> None:
    setup = replace(PAGE, viscosity_mm2_s=50.0)
    can, ball = _of(setup, "can"), _of(setup, "ball")
    assert f"{can.time_s:.2f} {ball.time_s:.2f}" == "1.79 1.81"
    assert f"{100 * can.forward:.0f} {100 * ball.forward:.0f}" == "69 71"
    foot = [engine.speed_m_s(setup, who, x.time_s) for who, x in (("can", can), ("ball", ball))]
    assert 0.98 * foot[1] < foot[0] < foot[1]
    # Its lead in speed is from the start, and gone at the foot.
    assert engine.speed_m_s(setup, "can", 0.5) > engine.speed_m_s(setup, "ball", 0.5)
    # Among solid bodies the share does decide.
    solid = souprace_figures(replace(PAGE, contents="solid")).finishes
    assert [f.forward for f in solid] == sorted((f.forward for f in solid), reverse=True)


def test_water_oil_and_honey_are_as_thick_as_the_hint_says_and_take_so_long_to_be_dragged_along() -> None:
    assert f"{WATER:.0f}" == "1" and f"{round(OLIVE_OIL, -1):.0f}" == "60" and HONEY > 1000
    spread = [PAGE.can_radius_m**2 / (v * 1e-6) for v in (1.0, 100.0)]
    assert f"{spread[0] / 60:.0f}" == "18" and f"{spread[1]:.0f}" == "11"


def test_with_a_friction_coefficient_of_a_half_the_ring_slides_from_45_degrees_cylinder_56_ball_60() -> None:
    slides = {who: math.degrees(math.atan(0.5 * (1 + b) / b)) for who, b in engine.BETAS.items()}
    assert {who: f"{a:.0f}" for who, a in slides.items()} == {"ball": "60", "cylinder": "56", "ring": "45"}
    # The page's formula: at the engine's steepest the ring needs half the slope's tangent, the most of the four.
    steep = replace(PAGE, angle_deg=30.0)
    assert engine.grip(steep, "ring") == pytest.approx(math.tan(math.radians(30)) / 2)
    assert souprace_figures(steep).grip == engine.grip(steep, "ring") < 0.3
    for contents in engine.CONTENTS:
        assert engine.grip(replace(steep, contents=contents), "can") < engine.grip(steep, "ring")
    assert engine.grip(steep, "can") == engine.grip(replace(steep, contents="solid"), "can")


def _grid(setup: Setup, seconds: float, rings: int, steps: int) -> tuple[float, list[float]]:
    """The way and each ring's turning, by the paper's equation of the liquid: ``rings`` rings, each step implicit."""
    radius, soup = setup.can_radius_m, setup.soup_kg
    nu, dt, dr = setup.viscosity_mm2_s * 1e-6, seconds / steps, radius / rings
    steel = engine.can_kg(setup) + engine.steel_inertia_kg(setup)
    force = engine.can_kg(setup) * engine.pull(setup)
    # Ring i's angular inertia over R²; the friction between it and the next one out, the wall last.
    heavy = [soup * (((i + 1) ** 4 - i**4) * dr**4) / (2 * radius**4) for i in range(rings)]
    # Torque 2π·r³·h·ρ·ν·dω/dr with soup = ρ·π·R²·h, over R².
    rub = [2 * soup * nu * ((i + 1) * dr) ** 3 / (radius**4 * dr) for i in range(rings)]
    rub[-1] *= 2  # half a ring to the wall
    turn, w, way, spun = [0.0] * rings, 0.0, 0.0, [0.0] * rings
    for _ in range(steps):
        # Tridiagonal, eliminated from the middle outwards; unknown: the angular speeds times R.
        ratio, rest = [0.0] * rings, [0.0] * rings
        before_c, before_d = 0.0, 0.0
        for i in range(rings):
            inner = rub[i - 1] if i else 0.0
            diag = heavy[i] / dt + inner + rub[i] - inner * before_c
            before_d = (heavy[i] / dt * turn[i] + inner * before_d) / diag
            before_c = rub[i] / diag
            ratio[i], rest[i] = before_c, before_d
        w = (steel / dt * w + force + rub[-1] * rest[-1]) / (steel / dt + rub[-1] * (1 - ratio[-1]))
        out = w
        for i in reversed(range(rings)):
            out = turn[i] = rest[i] + ratio[i] * out
            spun[i] += out * dt
        way += w * dt
    return way, [s / way for s in spun]


def test_the_sums_are_the_liquid_s_equation_stepped_on_a_grid() -> None:
    for viscosity in (100.0, 1000.0):
        setup = replace(PAGE, viscosity_mm2_s=viscosity)
        way, spun = _grid(setup, 1.5, 60, 3000)
        assert way == pytest.approx(engine.way_m(setup, "can", 1.5), rel=2e-3)
        for ring in (12, 30, 48):
            at = (ring + 0.5) / 60
            assert spun[ring] == pytest.approx(engine.turned_part(setup, at, 1.5), abs=4e-3)


def test_the_roots_solve_their_equation_and_the_sums_begin_at_rest() -> None:
    setup = replace(PAGE, viscosity_mm2_s=100.0)
    kappa = (engine.can_kg(PAGE) + engine.steel_inertia_kg(PAGE)) / (2 * PAGE.soup_kg)
    found = engine.roots(kappa)
    assert len(found) == engine.POLES == 100
    for k in found[:20]:
        j1 = engine.bessel_j1(k)
        j2 = sum(math.cos(2 * t - k * math.sin(t)) for t in (math.pi * (j + 0.5) / 200 for j in range(200))) / 200
        assert kappa * k + j2 / j1 == pytest.approx(0, abs=1e-9)
    assert engine.way_m(setup, "can", 0.0) == 0.0
    assert engine.speed_m_s(setup, "can", 0.0) == pytest.approx(0, abs=1e-6)
    # Speed is the way's slope, the share the speed's.
    d = 1e-4
    way = [engine.way_m(setup, "can", 1 + s * d) for s in (-1, 1)]
    speed = [engine.speed_m_s(setup, "can", 1 + s * d) for s in (-1, 1)]
    assert (way[1] - way[0]) / (2 * d) == pytest.approx(engine.speed_m_s(setup, "can", 1), rel=1e-7)
    share = (speed[1] - speed[0]) / (2 * d * engine.pull(setup))
    assert share == pytest.approx(engine.share_now(setup, "can", 1), rel=1e-6)


def test_the_soup_turns_with_the_wall_at_the_wall_and_less_further_in() -> None:
    oil = replace(PAGE, viscosity_mm2_s=100.0)
    parts = [engine.turned_part(oil, at, 1.5) for at in (0.3, 0.5, 0.7, 0.9, 1.0)]
    assert parts == sorted(parts) and parts[-1] == pytest.approx(1)
    assert engine.turned_part(replace(PAGE, contents="solid"), 0.3, 1.0) == 1.0
    assert engine.turned_part(replace(PAGE, contents="free"), 0.8, 1.0) == 0.0
    assert engine.turned_part(oil, 0.8, 0.0) == 0.0
    # Water on the page's ramp: at 0.8 of the radius it has all but stayed where it was.
    assert engine.turned_part(PAGE, 0.8, 1.66) < 0.01


def test_water_passes_the_paper_s_critical_reynolds_number_within_a_thousandth_of_a_second() -> None:
    speed = CRITICAL * PAGE.viscosity_mm2_s * 1e-6 / PAGE.can_radius_m
    assert engine.speed_m_s(replace(PAGE, contents="free"), "can", 1e-3) > speed


def test_the_engine_refuses_what_no_race_can_be() -> None:
    for change, words in (
        ({"angle_deg": 0.5}, "1 to 30 degrees"),
        ({"length_m": 6.0}, r"0\.5 to 5 m"),
        ({"size_m": 0.0}, "5 mm to 20 cm"),
        ({"can_radius_m": math.nan}, "5 mm to 20 cm"),
        ({"side_kg": -0.1}, "naught to 5 kg"),
        ({"soup_kg": 0.0}, "10 g to 5 kg"),
        ({"contents": "gas"}, "one of free, liquid, solid"),
        ({"viscosity_mm2_s": 0.5}, "1 to 100000"),
    ):
        with pytest.raises(ValueError, match=words):
            Setup(**change)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="racer"):
        engine.finish_s(PAGE, "egg")
    with pytest.raises(ValueError, match="naught or more"):
        engine.way_m(PAGE, "can", -1.0)
    with pytest.raises(ValueError, match="naught or more"):
        engine.solid_share(-0.1)
    with pytest.raises(ValueError, match="a half or more"):
        engine.roots(0.4)
    with pytest.raises(ValueError, match=r"0\.05 to 1"):
        engine.turned_part(PAGE, 0.0, 1.0)


def test_the_six_checks_hold_with_the_figures_their_words_state() -> None:
    found = {r.key: r for r in results("souprace")}
    assert list(found) == ["ball", "ring", "broth", "tomato", "settled", "oil"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["oil"]
    assert [f"{r.expected:.3f}" for r in found.values()] == ["2.206", "1.845", "1.331", "1.134", "0.636", "1.827"]
    assert f"{engine.solid_share(0.4) * engine.pull(PAGE):.3f}" == "1.216"
    assert f"{found['broth'].expected ** 2:.2f}" == "1.77" == f"{(25 + 77 + 592) / (18.75 + 77 + 296):.2f}"
    assert f"{found['tomato'].expected ** 2:.2f}" == "1.29" == f"{(25 + 77 + 606) / (18.75 + 77 + 454.5):.2f}"
    assert f"{2 + 2 * 51 / 296:.3f}" == "2.345" and f"{3 + 4 * 51 / 296:.3f}" == "3.689"
    assert f"{100 * found['settled'].expected:.1f}" == "63.6"


def test_the_figures_tie_the_can_with_the_others_and_turn_the_soup_near_the_middle() -> None:
    f = souprace_figures(replace(PAGE, viscosity_mm2_s=100.0))
    assert f.ties == tuple(engine.tie_mm2_s(PAGE, who) for who in ("ball", "cylinder", "ring"))
    assert 0 < f.inner_turned < 1
    assert souprace_figures(replace(PAGE, contents="solid")).inner_turned == 1.0
