"""Always at a right angle: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 90° at every offset for
equal pucks, 60° and 30° at the page's; a quarter and three quarters of the
energy; 44° and 136° for a struck puck four times lighter and heavier; 85°, 76°
and 88° with a restitution of 0.9, and the right angle back at a struck puck 1.11
times as heavy; Blackett's three forks; the 84° of fast protons; the balance of
momentum and energy at the sliders' ends; and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import oblique_collision as c
from staunlabor.domain.experiments import rightangle_figures

pytestmark = pytest.mark.unit

PAGE = c.Hit()
#: Blackett's forks (Nobel lecture, p. 98): the alpha particle's and the nucleus' angle, degrees.
FORKS = {
    "oxygen": (76 + 6 / 60, 45 + 12 / 60),
    "hydrogen": (9 + 21 / 60, 65 + 39 / 60),
    "helium": (45 + 49 / 60, 43 + 56 / 60),
}


def of(**changes: float) -> c.RightangleFigures:
    return rightangle_figures(replace(PAGE, **changes))


def test_equal_pucks_part_at_a_right_angle_however_they_meet():
    for offset, speed in itertools.product((0.01, 0.1, 0.3, 0.5, 0.8, 0.95), c.SPEEDS_M_S):
        f = of(offset=offset, speed_m_s=speed)
        assert f.between_deg == pytest.approx(90, abs=1e-9) and f.outcome == "right"
        assert f.weighed == pytest.approx(1) and f.circle == 1


def test_the_page_s_hit_shares_the_energy_a_quarter_to_three():
    f = of()
    assert f.pushed_deg == pytest.approx(60) and f.struck_deg == pytest.approx(30)
    assert (f.pushed_energy, f.struck_energy) == (pytest.approx(0.25), pytest.approx(0.75))
    assert f.lost_energy == 0
    assert f.pushed_m_s == pytest.approx(0.25) and f.struck_m_s == pytest.approx(0.433, abs=5e-4)


def test_a_lighter_struck_puck_narrows_the_angle_and_a_heavier_one_widens_it():
    light, heavy = of(ratio=0.25), of(ratio=4.0)
    assert round(light.between_deg or 0) == 44 and light.outcome == "narrow"
    assert round(heavy.between_deg or 0) == 136 and heavy.outcome == "wide"
    for offset in (0.05, 0.5, 0.95):
        assert (of(offset=offset, ratio=0.9).between_deg or 0) < 90 < (of(offset=offset, ratio=1.1).between_deg or 0)


def test_a_loss_narrows_the_angle_most_where_the_hit_is_fullest():
    lossy = {offset: of(offset=offset, restitution=0.9) for offset in (0.2, 0.5, 0.8)}
    assert [round(f.between_deg or 0) for f in lossy.values()] == [76, 85, 88]
    # Its own formula for the angle, and the right angle back where e·µ = 1.
    for offset, ratio, e in itertools.product((0.2, 0.7), (0.3, 1.0, 2.5), (0.5, 0.9)):
        f = of(offset=offset, ratio=ratio, restitution=e)
        lean = offset / math.sqrt(1 - offset**2)
        assert math.radians(f.between_deg or 0) == pytest.approx(math.atan2((1 + ratio) * lean, 1 - e * ratio))
    assert f"{1 / 0.9:.2f}" == "1.11"
    for offset in (0.1, 0.5, 0.9):
        assert of(offset=offset, restitution=0.9, ratio=1 / 0.9).between_deg == pytest.approx(90)


def test_a_full_hit_stops_the_puck_sends_it_on_or_back_and_has_no_right_angle():
    stopped = of(offset=0.0)
    assert (stopped.outcome, stopped.pushed_deg, stopped.between_deg, stopped.weighed) == ("stops", None, None, None)
    assert stopped.pushed_m_s == 0 and stopped.struck_m_s == 0.5
    assert (of(offset=0.0, ratio=0.25).outcome, of(offset=0.0, ratio=0.25).between_deg) == ("ahead", 0)
    assert (of(offset=0.0, ratio=4.0).outcome, of(offset=0.0, ratio=4.0).between_deg) == ("back", 180)
    # Running on ahead, the struck one is the faster: the two never meet again.
    for ratio, e in itertools.product((0.2, 0.9), (0.5, 1.0)):
        f = of(offset=0.0, ratio=ratio, restitution=e)
        assert f.struck_m_s > f.pushed_m_s


ENDS = [c.Hit(*ends) for ends in itertools.product((*c.OFFSETS, 0.4), (*c.RATIOS, 1.0), c.RESTITUTIONS, c.SPEEDS_M_S)]


@pytest.mark.parametrize("hit", ENDS)
def test_momentum_is_kept_the_energy_adds_up_and_the_corner_lies_on_its_circle(hit: c.Hit):
    f = rightangle_figures(hit)
    at = c.place(hit, 0.0)
    later = c.place(hit, 1.0)
    x1, y1, x2, y2 = (b - a for a, b in zip(at, later, strict=True))
    assert x1 + hit.ratio * x2 == pytest.approx(hit.speed_m_s)
    assert y1 + hit.ratio * y2 == pytest.approx(0, abs=1e-12)
    assert f.pushed_energy + f.struck_energy + f.lost_energy == pytest.approx(1)
    assert math.hypot(x1, y1) == pytest.approx(f.pushed_m_s, abs=1e-12)
    assert math.hypot(x2, y2) == pytest.approx(f.struck_m_s)
    # The corner of the triangle of momenta, against the circle that ends where the arrow before ends.
    middle = 1 - f.circle / 2
    assert math.hypot(x1 / hit.speed_m_s - middle, y1 / hit.speed_m_s) == pytest.approx(f.circle / 2)


@pytest.mark.parametrize("hit", ENDS)
def test_the_pucks_touch_at_the_hit_and_only_then(hit: c.Hit):
    def apart(t: float) -> float:
        x1, y1, x2, y2 = c.place(hit, t)
        return math.hypot(x1 - x2, y1 - y2)

    assert apart(0.0) == pytest.approx(2 * c.RADIUS_M)
    span = c.RUN_M / hit.speed_m_s
    assert all(apart(share * span) > 2 * c.RADIUS_M for share in (-1.0, -0.1, 0.1, 1.0))


def test_the_angles_weigh_the_nucleus():
    weights = {name: c.weighed(*angles) for name, angles in FORKS.items()}
    assert f"{weights['oxygen']:.2f}" == "4.16"
    assert f"{weights['hydrogen']:.3f}" == "0.256"
    assert f"{weights['helium']:.2f}" == "0.99"
    # The known ones: 16, 1.008 and 4 over the alpha particle's 4 in his table.
    assert f"{1.008 / 4:.3f}" == "0.252" and 16 / 4 == 4
    sums = {name: sum(angles) for name, angles in FORKS.items()}
    assert round(sums["oxygen"]) == 121 and round(sums["hydrogen"]) == 75
    assert sums["helium"] == pytest.approx(89.75)
    # With a loss the angles alone take the struck puck for lighter than it is.
    for ratio, offset in itertools.product((0.3, 1.0, 4.0), (0.1, 0.9)):
        assert of(ratio=ratio, offset=offset).weighed == pytest.approx(ratio)
        assert (of(ratio=ratio, offset=offset, restitution=0.9).weighed or 9) < ratio


def test_fast_protons_part_at_84_degrees():
    # R. B. Sutton et al., "Proton-Proton Scattering at 437 MeV" (1954): "For 437 Mev this angle is 84°".
    # Two equal particles leaving alike: cos ψ = T/(T + 4·mc²).
    assert round(math.degrees(math.acos(437 / (437 + 4 * 938.272)))) == 84


def test_the_engine_refuses_what_the_page_does_not_offer():
    for offset in (-0.1, 0.96, math.nan):
        with pytest.raises(ValueError, match=r"over both radii, is 0 to 0\.95"):
            of(offset=offset)
    for ratio in (0.1, 5.1):
        with pytest.raises(ValueError, match=r"masses' ratio is 0\.2 to 5"):
            of(ratio=ratio)
    for restitution in (0.4, 1.1):
        with pytest.raises(ValueError, match=r"restitution is 0\.5 to 1"):
            of(restitution=restitution)
    for speed in (0.1, 1.1):
        with pytest.raises(ValueError, match=r"speed, m/s, is 0\.2 to 1"):
            of(speed_m_s=speed)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rightangle")}
    assert list(found) == ["right", "keeps", "heavy", "hydrogen", "oxygen", "loss"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["loss"]
    assert f"{found['keeps'].expected:.3f}" == "0.400"
    assert found["heavy"].expected == pytest.approx(90)
    assert (f"{found['hydrogen'].expected:.2f}", f"{found['hydrogen'].measured:.2f}") == ("9.35", "9.21")
    assert (f"{found['oxygen'].expected:.1f}", f"{found['oxygen'].measured:.1f}") == ("76.1", "75.6")
    assert f"{found['loss'].expected:.2f}" == "85.05"
    # The sums by hand: 0.05 · cos 30° left along the centres, sin 30° across them.
    assert f"{0.05 * math.cos(math.radians(30)):.4f}" == "0.0433"
    assert f"{0.5 / 0.0433:.2f}" == "11.55"
    assert f"{math.sin(math.radians(65.65)):.3f}" == "0.911" and f"{math.sin(math.radians(45.2)):.3f}" == "0.710"
