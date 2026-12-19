"""The ballistic pendulum's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's box
of 1 kg on rods of 1 m and its tennis ball of 57.7 g at 15 m/s (the ITF's 56.0
to 59.4 g); stuck in the sand, 0.818 m/s, 15.0°, 3.41 cm, a ribbon of 26.1 cm,
5.5 % of the energy kept and 94.5 % turned into heat; off the hard face with
e = 0.75 (the ITF's 0.73 to 0.76), back at 9.82 m/s, 1.43 m/s, 26.4°, 10.5 cm,
(1 + e)² = 3.06 times as high, 15.8 % in the swing, 42.8 % flying off, 41.4 %
heat, read as 26.25 m/s; the momentum kept in the hit; over the top from
115 m/s, or 65.6 m/s bounced; Robins' pendulum: 42 lb ½ oz at the wood, his
1/505, 17¼ inches drawn out at 510.0 m/s, 1673 ft/s, Hutton's rule's 1672 and
his 1669, Robins' own 1641, 13.9°, 253.1 s for 200 swings; Wikipedia's 1 m
swing to 10° in 2.0102 s; the swing against a stepped one, below and over the
top; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ballistic, ballistic_figures

pytestmark = pytest.mark.unit

PAGE = ballistic.box()
STUCK = ballistic.Shot()
BOUNCED = ballistic.Shot(restitution=ballistic.HARD_RESTITUTION)
G = 9.80665
FOOT = 0.3048


def _stepped(p: ballistic.Pendulum, s: ballistic.Shot, until: float, step: float = 1e-4) -> list[float]:
    """``J·θ'' = −μ·g·sin θ`` from ``θ = 0`` at ``ω``, stepped by classical
    Runge–Kutta: the angle in degrees every millisecond."""
    w0 = ballistic.small_rate(p, s) ** 2
    y = (0.0, ballistic.hit(p, s).rate_rad_s)

    def f(state: tuple[float, float]) -> tuple[float, float]:
        return state[1], -w0 * math.sin(state[0])

    out = [0.0]
    every = round(1e-3 / step)
    for k in range(1, round(until / step) + 1):
        k1 = f(y)
        k2 = f((y[0] + step / 2 * k1[0], y[1] + step / 2 * k1[1]))
        k3 = f((y[0] + step / 2 * k2[0], y[1] + step / 2 * k2[1]))
        k4 = f((y[0] + step * k3[0], y[1] + step * k3[1]))
        y = (
            y[0] + step / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
            y[1] + step / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        )
        if k % every == 0:
            out.append(math.degrees(y[0]))
    return out


def test_the_page_s_box_and_tennis_ball():
    assert ballistic.Pendulum(1.0, 1.0, 1.0, 1.0, 1.0) == PAGE
    assert ballistic.START_MASS_KG == 1.0 and ballistic.START_LENGTH_M == 1.0
    assert STUCK.ball_kg == ballistic.START_BALL_KG == 0.0577 and STUCK.speed_m_s == ballistic.START_SPEED_M_S == 15.0
    # The ITF's masses, 56.0 to 59.4 g: the page's ball is their middle.
    assert f"{(56.0 + 59.4) / 2:.1f}" == "57.7"
    # The ITF's drop, 254 cm to a bounce of 135 to 147 cm: e = √(h/H) from 0.73 to 0.76.
    low, high = math.sqrt(135 / 254), math.sqrt(147 / 254)
    assert f"{low:.2f}" == "0.73" and f"{high:.2f}" == "0.76"
    assert low < ballistic.HARD_RESTITUTION == 0.75 < high
    assert ballistic.START_PENDULUM == "box" and ballistic.START_FACE == "soft"
    # The box as one point at the rods' length: struck there, its whole mass there.
    assert ballistic.struck_kg(PAGE) == 1.0


def test_stuck_in_the_sand_the_box_swings_to_15_degrees():
    f = ballistic_figures(PAGE, STUCK)
    assert f"{f.point_m_s:.3f}" == "0.818" and f.ball_m_s == f.point_m_s
    assert f"{f.top_deg:.1f}" == "15.0"
    assert f"{100 * f.rise_m:.2f}" == "3.41"
    assert f"{100 * f.chord_m:.1f}" == "26.1"
    assert not f.over and f.higher == 1.0
    # The swing's energy, ½V² = gh, and its angle, h = L(1 − cos θ).
    assert f.rise_m == pytest.approx(f.point_m_s**2 / (2 * G), rel=1e-12)
    assert f.rise_m == pytest.approx(1 - math.cos(math.radians(f.top_deg)), rel=1e-12)
    # A swing of 2.015 s, against a small one's 2.006 s.
    assert f"{f.period_s:.3f}" == "2.015" and f"{f.small_period_s:.3f}" == "2.006"


def test_momentum_is_kept_in_the_hit_and_nearly_all_the_energy_lost():
    stuck, bounced = ballistic_figures(PAGE, STUCK), ballistic_figures(PAGE, BOUNCED)
    m, v = STUCK.ball_kg, STUCK.speed_m_s
    assert (m + 1.0) * stuck.point_m_s == pytest.approx(m * v, rel=1e-14)
    assert 1.0 * bounced.point_m_s + m * bounced.ball_m_s == pytest.approx(m * v, rel=1e-14)
    # Kept in the swing: m/(m + M); the rest into heat.
    assert stuck.kept == pytest.approx(m / (m + 1.0), rel=1e-12)
    assert f"{100 * stuck.kept:.1f}" == "5.5" and f"{100 * stuck.lost:.1f}" == "94.5"
    assert f"{stuck.ball_j:.2f}" == "6.49"
    for f in (stuck, bounced):
        assert f.kept + f.flown + f.lost == pytest.approx(1.0, rel=1e-12)
    # A perfect bounce turns nothing into heat.
    perfect = ballistic_figures(PAGE, ballistic.Shot(restitution=1.0))
    assert perfect.lost == pytest.approx(0.0, abs=1e-12)


def test_bounced_back_the_box_swings_three_times_as_high_to_26_degrees():
    f = ballistic_figures(PAGE, BOUNCED)
    assert f"{f.ball_m_s:.2f}" == "-9.82"
    assert f"{f.point_m_s:.2f}" == "1.43"
    assert f"{f.top_deg:.1f}" == "26.4"
    assert f"{100 * f.rise_m:.1f}" == "10.5"
    # Momentum, not energy: (1 + e)² as high though less energy is lost.
    assert f.higher == pytest.approx((1 + 0.75) ** 2, rel=1e-12)
    assert f"{f.higher:.2f}" == "3.06"
    assert f"{100 * f.kept:.1f}" == "15.8" and f"{100 * f.flown:.1f}" == "42.8" and f"{100 * f.lost:.1f}" == "41.4"
    # The restitution's loss, (1 − e²)·M/(m + M).
    assert f.lost == pytest.approx((1 - 0.75**2) * 1.0 / 1.0577, rel=1e-12)
    # The momenta: 0.87 kg·m/s before; the box moves off with 1.43, the ball takes 0.57 back.
    assert f"{0.0577 * 15:.2f}" == "0.87" and f"{1.0 * f.point_m_s:.2f}" == "1.43"
    assert f"{-0.0577 * f.ball_m_s:.2f}" == "0.57"
    assert 1.0 * f.point_m_s == pytest.approx(0.0577 * 15 - 0.0577 * f.ball_m_s, rel=1e-14)
    # Read from the ribbon as if it had stayed in: 1 + e times too fast.
    assert f.read_m_s == pytest.approx(1.75 * 15.0, rel=1e-12)
    assert f"{f.read_m_s:.2f}" == "26.25"
    # At every restitution the box rises (1 + e)² as high as with the ball in the sand.
    for e in (0.1, 0.5, 0.9, 1.0):
        assert ballistic_figures(PAGE, ballistic.Shot(restitution=e)).higher == pytest.approx((1 + e) ** 2, rel=1e-12)


def test_the_speed_read_from_the_ribbon_is_german_wikipedia_s_and_the_ball_s():
    for v in (1.0, 15.0, 60.0):
        f = ballistic_figures(PAGE, ballistic.Shot(speed_m_s=v))
        assert f.read_m_s == pytest.approx(v, rel=1e-12)
        german = (1.0 / 0.0577 + 1) * math.sqrt(2 * G * 1.0 * (1 - math.cos(math.radians(f.top_deg))))
        assert german == pytest.approx(v, rel=1e-12)
    assert ballistic.speed_from_chord(PAGE, 0.0577, 0.0) == 0.0


def test_over_the_top_from_115_m_s_stuck_or_65_6_bounced():
    stuck = 2 * math.sqrt(G * 1.0) * 1.0577 / 0.0577
    bounced = stuck / 1.75
    assert f"{stuck:.0f}" == "115" and f"{bounced:.1f}" == "65.6"
    below = ballistic_figures(PAGE, ballistic.Shot(speed_m_s=stuck * 0.999))
    above = ballistic_figures(PAGE, ballistic.Shot(speed_m_s=stuck * 1.001))
    assert not below.over and below.top_deg is not None and below.top_deg > 170
    assert above.over and above.top_deg is None and above.chord_m is None and above.rise_m is None
    assert above.read_m_s is None and above.period_s is not None
    assert ballistic_figures(PAGE, ballistic.Shot(speed_m_s=bounced * 1.001, restitution=0.75)).over
    assert not ballistic_figures(PAGE, ballistic.Shot(speed_m_s=bounced * 0.999, restitution=0.75)).over
    # Exactly at the top's energy it creeps up for ever: no period.
    edge = ballistic.Pendulum(1.0, 1.0, 1.0, 1.0, 1.0)
    shot = ballistic.Shot(ball_kg=1.0, speed_m_s=4 * math.sqrt(G))
    assert ballistic.modulus(edge, shot) == pytest.approx(1.0, rel=1e-15)


def test_the_swing_is_the_stepped_one_below_and_over_the_top():
    for v in (15.0, 100.0, 114.0, 120.0, 300.0):
        for e in (0.0, 0.75):
            s = ballistic.Shot(speed_m_s=v, restitution=e)
            stepped = _stepped(PAGE, s, 3.0)
            exact = [ballistic.angle_deg(PAGE, s, k / 1000) for k in range(len(stepped))]
            assert max(abs(a - b) for a, b in zip(exact, stepped, strict=True)) < 1e-6, (v, e)
    # A minute in as exact as a second: the argument taken modulo the period.
    s = STUCK
    period = ballistic.period_s(PAGE, s)
    assert period is not None
    assert ballistic.angle_deg(PAGE, s, 30 * period + 0.4) == pytest.approx(ballistic.angle_deg(PAGE, s, 0.4), abs=1e-9)
    # A quarter period up to the top, and the top is θ_max.
    top = ballistic_figures(PAGE, s).top_deg
    assert ballistic.angle_deg(PAGE, s, period / 4) == pytest.approx(top, rel=1e-12)
    # Over the top a turn takes the period, and the angle runs on.
    fast = ballistic.Shot(speed_m_s=300.0)
    turn = ballistic.period_s(PAGE, fast)
    assert turn is not None
    assert ballistic.angle_deg(PAGE, fast, turn) == pytest.approx(360.0, rel=1e-9)
    assert ballistic.angle_deg(PAGE, fast, 2.5 * turn) == pytest.approx(900.0, rel=1e-9)


def test_wikipedia_s_one_metre_pendulum_swings_to_10_degrees_in_2_0102_s():
    v = 2 * math.sqrt(G) * math.sin(math.radians(5)) * 1.0577 / 0.0577
    f = ballistic_figures(PAGE, ballistic.Shot(speed_m_s=v))
    assert f.top_deg == pytest.approx(10.0, rel=1e-12)
    assert f"{f.period_s:.4f}" == "2.0102" and f"{f.small_period_s:.4f}" == "2.0064"
    assert f"{v:.1f}" == "10.0"


def test_robins_pendulum_resists_as_42_lb_half_an_ounce_at_the_wood():
    lb = ballistic.POUND_KG
    assert ballistic.ROBINS.mass_kg == pytest.approx((56 + 3 / 16) * lb, rel=1e-15)
    assert f"{ballistic.struck_kg(ballistic.ROBINS) / lb:.2f}" == "42.03"
    assert abs(ballistic.struck_kg(ballistic.ROBINS) / lb - (42 + 0.5 / 16)) < 0.005
    shot = ballistic.Shot(ballistic.ROBINS_BALL_KG, ballistic.ROBINS_SPEED_M_S)
    f = ballistic_figures(ballistic.ROBINS, shot)
    # The ball's 1/12 lb is the 1/504 of it, the wood moves off at the 1/505 of the ball's speed.
    assert f"{ballistic.struck_kg(ballistic.ROBINS) / ballistic.ROBINS_BALL_KG:.0f}" == "504"
    assert f"{ballistic.ROBINS_SPEED_M_S / f.point_m_s:.0f}" == "505"
    assert f.kept == pytest.approx(f.point_m_s / ballistic.ROBINS_SPEED_M_S, rel=1e-12)
    assert f"{100 * f.kept:.1f}" == "0.2"


def test_robins_ribbon_drawn_out_17_inches_and_a_quarter_reads_510_m_s():
    shot = ballistic.Shot(ballistic.ROBINS_BALL_KG, ballistic.ROBINS_SPEED_M_S)
    f = ballistic_figures(ballistic.ROBINS, shot)
    assert f.chord_m == pytest.approx(17.25 * 0.0254, rel=1e-12)
    assert f"{ballistic.ROBINS_SPEED_M_S:.1f}" == "510.0"
    assert f"{ballistic.ROBINS_SPEED_M_S / FOOT:.0f}" == "1673"
    assert f"{f.top_deg:.1f}" == "13.9"
    # Robins' versed sine at the wood, 1.94 inches (his 1.93939 from a chord of 16).
    assert f"{f.rise_m / 0.0254:.2f}" == "1.94" and f"{16**2 / (2 * 66):.5f}" == "1.93939"
    # Hutton's rule, 1672 ft/s; his note's 1669 and Robins' first 1641 (3¼ · 505).
    n = 200 * 60 / 253
    hutton = 614.58 * 52 * 17.25 * (56.1875 + 1 / 12) / (1 / 12 * 66 * 71.125 * n)
    assert f"{hutton:.0f}" == "1672"
    assert f"{100 * (ballistic.ROBINS_SPEED_M_S / FOOT / 1669 - 1):.2f}" == "0.26"
    assert pytest.approx(1641.25) == 3.25 * 505
    # Robins' first rule took the point struck to rise as the centre of oscillation: √(i/ℓ) too slow.
    loaded = ballistic.inertia_kg_m2(ballistic.ROBINS, shot) / ballistic.moment_kg_m(ballistic.ROBINS, shot)
    first = math.sqrt(2 * G * f.rise_m) * (1 + ballistic.struck_kg(ballistic.ROBINS) / ballistic.ROBINS_BALL_KG)
    assert ballistic.ROBINS_SPEED_M_S / first == pytest.approx(math.sqrt(66 * 0.0254 / loaded), rel=1e-12)
    assert f"{math.sqrt(66 * 0.0254 / loaded):.3f}" == "1.026"
    # 200 small swings, each half a period, in 253.1 s: Robins timed 253.
    assert f"{100 * f.small_period_s:.1f}" == "253.1"
    # His ball, 1/12 lb, is 37.8 g; with today's gravity his 253 s put the centre of oscillation at 62.60 in.
    assert f"{1000 * ballistic.ROBINS_BALL_KG:.1f}" == "37.8"
    assert f"{G * (253 / 200 / math.pi) ** 2 / 0.0254:.2f}" == "62.60"


def test_hutton_s_rule_and_the_page_part_by_0_08_percent_for_three_reasons():
    """The page takes Robins' 62⅔ in, the rule his 253 s (62.60 in with today's
    gravity): +0.05 %; the rule counts the ball at the centre of gravity: +0.04 %;
    its 614.58 is 60/π times 32.18 ft/s²: −0.02 %."""
    lb, inch, ft_g = ballistic.POUND_KG, 0.0254, G / FOOT
    n = 200 * 60 / 253
    p, b, a, i, r, c = 56.1875, 1 / 12, 52.0, 66.0, 71.125, 17.25
    timed = ballistic.Pendulum(p * lb, i * inch, a * inch, G * (253 / 200 / math.pi) ** 2, r * inch)
    page = ballistic.speed_from_chord(ballistic.ROBINS, b * lb, c * inch)
    o_part = page / ballistic.speed_from_chord(timed, b * lb, c * inch) - 1
    rule_today = 60 * ft_g / math.pi * a * c * (p + b) / (b * i * r * n)
    ball_part = (60 * ft_g / math.pi * (p * a + b * i) * c / (b * i * r * n)) / rule_today - 1
    constant_part = 614.58 / (60 * ft_g / math.pi) - 1
    assert f"{100 * o_part:.2f}" == "0.05" and f"{100 * ball_part:.2f}" == "0.04"
    assert f"{100 * constant_part:.2f}" == "0.02"
    rule = 614.58 * a * c * (p + b) / (b * i * r * n)
    assert f"{100 * (page / FOOT / rule - 1):.2f}" == "0.08"
    assert f"{614.58 * math.pi / 60:.2f}" == "32.18"


def test_the_box_resists_as_its_whole_mass_a_compound_pendulum_as_less():
    assert ballistic.struck_kg(ballistic.box(3.0, 0.4)) == 3.0
    rod = ballistic.Pendulum(mass_kg=2.0, impact_m=1.0, gravity_m=0.5, oscillation_m=2 / 3, ribbon_m=1.0)
    # A rod from its end, struck at its foot: a third of its mass (I = ML²/3).
    assert ballistic.struck_kg(rod) == pytest.approx(2.0 / 3, rel=1e-15)
    # The swinging body's equivalent length is its centre of oscillation, ℓ = I/(M·a).
    empty = ballistic.Shot(speed_m_s=1.0, restitution=0.5)
    assert ballistic.inertia_kg_m2(rod, empty) / ballistic.moment_kg_m(rod, empty) == pytest.approx(2 / 3)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match=r"0\.05 to 200 kg"):
        ballistic.box(mass_kg=0.01)
    with pytest.raises(ValueError, match=r"0\.05 to 5 m"):
        ballistic.box(length_m=6.0)
    with pytest.raises(ValueError, match="no nearer the axis"):
        ballistic.Pendulum(oscillation_m=0.5)
    with pytest.raises(ValueError, match=r"0\.1 g to 10 kg"):
        ballistic.Shot(ball_kg=0.0)
    with pytest.raises(ValueError, match="naught to 2000 m/s"):
        ballistic.Shot(speed_m_s=-1.0)
    with pytest.raises(ValueError, match="naught to one"):
        ballistic.Shot(restitution=1.5)
    with pytest.raises(ValueError, match="naught or more"):
        ballistic.angle_deg(PAGE, STUCK, math.nan)
    with pytest.raises(ValueError, match="twice its distance"):
        ballistic.speed_from_chord(PAGE, 0.0577, 2.5)
    # No speed, no swing.
    still = ballistic_figures(PAGE, ballistic.Shot(speed_m_s=0.0))
    assert still.top_deg == 0.0 and still.kept == 0.0 and still.higher == 1.0
    assert ballistic.angle_deg(PAGE, ballistic.Shot(speed_m_s=0.0), 1.0) == 0.0


def test_the_six_checks_hold():
    found = results("ballistic")
    assert [r.key for r in found] == ["textbook", "bounce", "lost", "reduced", "hutton", "period"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("ballistic")}
    assert f"{100 * found['textbook'].expected:.3f}" == "3.414"
    assert f"{0.0577 * 15:.4f}" == "0.8655" and f"{0.8655 / 1.0577:.5f}" == "0.81828"
    assert f"{100 * found['bounce'].expected:.2f}" == "10.46" and f"{found['bounce'].expected:.5f}" == "0.10455"
    assert f"{1.75 * 0.8655 / 1.0577:.4f}" == "1.4320"
    assert f"{100 * found['lost'].expected:.2f}" == "94.54"
    assert f"{found['reduced'].expected:.3f}" == "19.066"
    assert f"{found['reduced'].expected / ballistic.POUND_KG:.3f}" == "42.033"
    assert f"{found['hutton'].expected / FOOT:.1f}" == "1671.9" and f"{found['hutton'].expected:.2f}" == "509.59"
    assert f"{found['hutton'].measured:.2f}" == "510.01"
    assert f"{100 * found['hutton'].deviation:.2f}" == "0.08"
    assert f"{200 * 60 / 253:.2f}" == "47.43" and f"{56.1875 + 1 / 12:.2f}" == "56.27"
    assert f"{math.sqrt(1 / G):.5f}" == "0.31933" and f"{math.sin(math.radians(5)):.5f}" == "0.08716"
    assert f"{found['period'].expected:.4f}" == "2.0102"
    assert f"{100 * (found['period'].expected / (2 * math.pi / math.sqrt(G)) - 1):.2f}" == "0.19"
    assert found["bounce"].setting["face"] == "hard" and found["textbook"].setting["face"] == "soft"
    assert found["hutton"].setting["pendulum"] == found["reduced"].setting["pendulum"] == "robins"
    for r in found.values():
        assert r.setting["restitution"] == 0.75 and r.setting["mass_kg"] == 1.0
