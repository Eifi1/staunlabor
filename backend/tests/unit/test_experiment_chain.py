"""The chain fountain's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
chain, Biggins' α = 0.12 and β = 0.11, rising 15.6 cm over a beaker 1 m up at
3.57 m/s; the four balances it stands on; the pile's push of 52 mN, the weight
of the 5.3 g of rising chain; 64.9 % of the fall's energy kept, half without
push or pull, and α + β at most ½; no fountain without a push, and 3.13 m/s;
the three-bead link's α = 1/6 and a fifth of the drop; the start from rest, the
rising leg 9 % faster at first, nine tenths of the height after 2.2 s, the time
scale 0.32 s; the 50 m chain's beaker empty after 14.0 s, Biggins' 1.8 m after
10.4 s against his 12 s; the measured fountains, 0.14 and 0.12 of the drop, and
Pantaleone's 0.69 against the model's 0.748; the loop against an independent
integration; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chain_figures
from staunlabor.domain.experiments import chain_fountain as chain
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

PAGE = chain.Fountain()


def test_the_page_s_chain_rises_15_6_cm_over_a_beaker_1_m_up_at_3_57_m_s():
    assert PAGE.drop_m == 1.0 and PAGE.alpha == 0.12 and PAGE.beta == 0.11 and PAGE.chain_m == 50.0
    f = chain_figures(PAGE)
    assert f"{100 * f.height_m:.1f}" == "15.6" and f"{f.speed_m_s:.2f}" == "3.57"
    assert f"{f.height_m / PAGE.drop_m:.3f}" == "0.156"
    # The free fall's 4.43 m/s; the chain reaches four fifths of it.
    assert f"{f.free_fall_m_s:.2f}" == "4.43" and f"{f.speed_share:.3f}" == "0.806"


def test_the_steady_fountain_solves_biggins_and_warner_s_balances():
    """``T_C = λv²`` at the top, each leg's tension grown by its weight, and the
    pick-up's momentum from the tension and the push together."""
    for fountain in (PAGE, chain.Fountain(drop_m=3.0, alpha=0.3, beta=0.05), chain.Fountain(alpha=0.0, beta=0.2)):
        f = chain_figures(fountain)
        lam, v, h1, h2 = chain.LAMBDA_KG_M, f.speed_m_s, fountain.drop_m, f.height_m
        assert f.top_n == pytest.approx(lam * v * v, rel=1e-15)
        assert f.pot_n + lam * G * h2 == pytest.approx(f.top_n, rel=1e-12)
        assert f.floor_n + lam * G * (h1 + h2) == pytest.approx(f.top_n, rel=1e-12)
        assert f.pot_n + f.push_n == pytest.approx(lam * v * v, rel=1e-15)
        assert f.push_n == pytest.approx(fountain.alpha * lam * v * v, rel=1e-15)
        assert f.floor_n == pytest.approx(fountain.beta * lam * v * v, rel=1e-15)


def test_the_pile_pushes_with_52_mn_the_weight_of_the_rising_leg():
    f = chain_figures(PAGE)
    assert f"{1000 * f.push_n:.0f}" == "52"
    assert f.push_n == pytest.approx(f.rising_weight_n, rel=1e-12)
    assert f"{1000 * f.push_n / G:.1f}" == "5.3"
    assert chain.LAMBDA_KG_M == 0.034


def test_the_chain_keeps_64_9_percent_of_the_fall_s_energy_half_without_push_or_pull():
    assert f"{100 * chain.energy_share(PAGE):.1f}" == "64.9"
    assert chain.energy_share(chain.Fountain(alpha=0.0, beta=0.0)) == pytest.approx(0.5, rel=1e-15)
    # At α + β = ½ nothing is lost, and the chain falls as freely as a stone.
    edge = chain.Fountain(alpha=0.3, beta=0.2)
    assert chain.energy_share(edge) == pytest.approx(1.0, rel=1e-15)
    assert chain.speed_m_s(edge) == pytest.approx(chain.free_fall_m_s(edge), rel=1e-15)


def test_without_a_push_there_is_no_fountain_and_the_chain_runs_at_3_13_m_s():
    bare = chain.Fountain(alpha=0.0, beta=0.0)
    assert chain.height_m(bare) == 0.0 and f"{chain.speed_m_s(bare):.2f}" == "3.13"
    r = chain.run(bare)
    assert set(r.height_m) == {0.0} and r.rise_m_s == r.fall_m_s
    assert r.end.fall_m_s == pytest.approx(math.sqrt(G * 1.0), rel=1e-12)
    # A floor that pulls makes the chain faster, never a fountain.
    pulled = chain.run(chain.Fountain(alpha=0.0, beta=0.11))
    assert set(pulled.height_m) == {0.0}
    assert pulled.end.fall_m_s == pytest.approx(math.sqrt(G / 0.89), rel=1e-12)


def test_three_beads_to_a_link_push_with_a_sixth_and_raise_a_fifth_of_the_drop():
    assert pytest.approx(1 / 6, rel=1e-15) == chain.THREE_BEADS
    assert chain.link_alpha(chain.THREE_BEADS) == pytest.approx(1 / 6, rel=1e-15)
    # A thin rod, I = mb²/12, pushes with a third; two beads at the ends, I = mb²/4, not at all.
    assert chain.link_alpha(1 / 12) == pytest.approx(1 / 3, rel=1e-15) and chain.link_alpha(0.25) == 0.0
    beads = chain.Fountain(alpha=1 / 6, beta=0.0)
    assert f"{100 * chain.height_m(beads):.0f}" == "20"
    assert chain.height_m(beads) == pytest.approx(PAGE.drop_m / 5, rel=1e-14)


def test_the_rising_leg_starts_9_percent_faster_by_eq_11_s_leading_order():
    """``v₂ = gt``, ``v₁ = Kgt``, ``h₂ = ¼(K − 1)gt²`` in eq. 11: both sides are
    of order ``t²``, ``HK = −H + ¼(K + 1)² − (1 − α)K²``."""
    for alpha in (0.01, 0.12, 1 / 6, 0.5):
        k = chain.lead(alpha)
        h = 0.25 * (k - 1)
        assert h * k == pytest.approx(-h + 0.25 * (k + 1) ** 2 - (1 - alpha) * k * k, abs=1e-14)
    assert chain.lead(0.0) == 1.0
    assert f"{100 * (chain.lead(0.12) - 1):.0f}" == "9"
    first = chain.step(PAGE, chain.START)
    assert first.t_s == chain.STEP_S and first.fall_m_s == pytest.approx(G * chain.STEP_S, rel=1e-15)
    assert first.rise_m_s == pytest.approx(chain.lead(0.12) * G * chain.STEP_S, rel=1e-15)


def _independent(f: chain.Fountain, until_s: float, h: float) -> tuple[float, float, float]:
    """Biggins' eqs. 10–12 by the midpoint rule in steps of ``h``, from the
    leading order at ``10h``, written apart from the engine."""
    k = chain.lead(f.alpha)
    t = 10 * h
    h2, v1, v2 = 0.25 * (k - 1) * G * t * t, k * G * t, G * t

    def rates(h2: float, v1: float, v2: float) -> tuple[float, float, float]:
        turn = (v1 + v2) ** 2 / 4
        return (
            (v1 - v2) / 2,
            (turn - (1 - f.alpha) * v1**2 - G * h2) / h2,
            G - (turn - f.beta * v2**2) / (f.drop_m + h2),
        )

    while t < until_s - h / 2:
        a = rates(h2, v1, v2)
        b = rates(h2 + h / 2 * a[0], v1 + h / 2 * a[1], v2 + h / 2 * a[2])
        h2, v1, v2 = h2 + h * b[0], v1 + h * b[1], v2 + h * b[2]
        t += h
    return h2, v1, v2


def test_the_loop_follows_an_independent_integration_of_biggins_equations():
    r = chain.run(PAGE, 2.0)
    other = _independent(PAGE, 2.0, 2e-6)
    assert r.t_s[-1] == pytest.approx(2.0, abs=1e-12)
    assert r.height_m[-1] == pytest.approx(other[0], rel=1e-5)
    assert r.rise_m_s[-1] == pytest.approx(other[1], rel=1e-5)
    assert r.fall_m_s[-1] == pytest.approx(other[2], rel=1e-5)


def test_the_fountain_grows_to_nine_tenths_in_2_2_s_and_settles_on_the_closed_form():
    f = chain_figures(PAGE)
    r = chain.run(PAGE)
    nine = next(t for t, h in zip(r.t_s, r.height_m, strict=True) if h >= 0.9 * f.height_m)
    assert f"{nine:.1f}" == "2.2"
    assert f"{f.time_scale_s:.2f}" == "0.32"
    # The height only grows; both legs end at the steady speed.
    assert all(b >= a for a, b in zip(r.height_m, r.height_m[1:], strict=False))
    assert r.end.height_m == pytest.approx(f.height_m, rel=1e-6)
    long = chain.run(chain.Fountain(chain_m=200.0)).end
    assert long.height_m == pytest.approx(f.height_m, rel=1e-12)
    assert long.rise_m_s == pytest.approx(f.speed_m_s, rel=1e-12)
    assert long.fall_m_s == pytest.approx(f.speed_m_s, rel=1e-12)


def test_a_50_m_chain_empties_the_beaker_after_14_0_s_biggins_1_8_m_after_10_4_s():
    r = chain.run(PAGE)
    assert r.empty_s is not None and f"{r.empty_s:.1f}" == "14.0"
    # Picked up: what lies on the floor and both legs' growth, all the chain over the drop.
    assert chain.picked_m(r.end) >= PAGE.chain_m - PAGE.drop_m
    assert r.end.t_s - chain.STEP_S < r.empty_s <= r.end.t_s
    assert r.t_s[-1] == r.end.t_s and len(r.t_s) == len(r.fallen_m)
    biggins = chain.run(chain.Fountain(drop_m=1.8))
    assert biggins.empty_s is not None and f"{biggins.empty_s:.1f}" == "10.4"
    assert biggins.empty_s < 12.0
    # A run cut short has no empty beaker.
    assert chain.run(PAGE, 1.0).empty_s is None


def test_the_measured_fountains_lie_under_the_model():
    f = chain_figures(chain.Fountain(chain_m=200.0))
    assert f"{100 * (f.height_m / 0.14 - 1):.0f}" == "11"
    pantaleone = chain_figures(chain.Fountain(drop_m=2.35, alpha=0.12 / 1.12, beta=0.0, chain_m=30.0))
    assert f"{pantaleone.height_m / 2.35:.2f}" == "0.12" and f"{pantaleone.speed_share:.3f}" == "0.748"


def test_the_cuts_keep_the_stiff_start_steady():
    first = chain.step(PAGE, chain.START)
    assert chain.cuts(PAGE, first) == 78
    # Cut ever less as the rising leg grows, and whole from 78 ms on.
    moments = [first]
    while chain.cuts(PAGE, moments[-1]) > 1:
        moments.append(chain.step(PAGE, moments[-1]))
    assert f"{1000 * moments[-1].t_s:.0f}" == "78"
    counts = [chain.cuts(PAGE, m) for m in moments]
    assert counts == sorted(counts, reverse=True)
    later = chain.run(PAGE, 1.0).end
    assert chain.cuts(PAGE, later) == 1
    # The least push the loop takes still settles on the closed form.
    weak = chain.Fountain(alpha=0.01, beta=0.0)
    assert chain.run(weak).end.height_m == pytest.approx(chain.height_m(weak), rel=1e-9)
    assert chain.cuts(chain.Fountain(alpha=0.0), first) == 1


def test_the_engine_refuses_what_no_chain_can_be():
    with pytest.raises(ValueError, match=r"0\.25 to 10 m"):
        chain.Fountain(drop_m=0.1)
    with pytest.raises(ValueError, match=r"naught or 0\.01 to 0\.5"):
        chain.Fountain(alpha=0.005)
    with pytest.raises(ValueError, match=r"naught to 0\.5"):
        chain.Fountain(beta=-0.1)
    with pytest.raises(ValueError, match=r"at most ½"):
        chain.Fountain(alpha=0.4, beta=0.2)
    with pytest.raises(ValueError, match="10 to 200 m"):
        chain.Fountain(drop_m=9.5, chain_m=10.0)
    with pytest.raises(ValueError, match="10 to 200 m"):
        chain.Fountain(chain_m=math.nan)
    with pytest.raises(ValueError, match="naught to ¼"):
        chain.link_alpha(0.3)
    with pytest.raises(ValueError, match="at most 300 s"):
        chain.run(PAGE, 301.0)


def test_the_six_checks_hold():
    found = results("chain")
    keys = ["steady", "speed", "classical", "three_beads", "linear_fit", "measured_speed"]
    assert [r.key for r in found] == keys
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("chain")}
    assert f"{found['steady'].expected:.6f}" == "0.155844"
    assert f"{found['speed'].expected:.5f}" == "4.78797"
    assert found["classical"].expected == 0.5
    assert f"{found['three_beads'].expected:.4f}" == "0.2000"
    assert found["linear_fit"].expected == pytest.approx(0.14) and f"{100 * found['linear_fit'].deviation:.0f}" == "11"
    assert found["linear_fit"].tolerance == 0.15
    assert f"{found['measured_speed'].measured:.3f}" == "0.747"
    assert f"{100 * found['measured_speed'].deviation:.0f}" == "8"
    assert f"{100 * found['measured_speed'].tolerance:.0f}" == "13"
    assert found["measured_speed"].setting["drop_m"] == 2.35 and found["measured_speed"].setting["chain_m"] == 30.0
    for key in ("steady", "speed", "three_beads", "linear_fit"):
        assert found[key].setting["chain_m"] == 200.0
