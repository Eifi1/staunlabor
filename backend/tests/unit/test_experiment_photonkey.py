"""The eavesdropper who gives herself away: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: half of the photons kept, a
quarter of those wrong whoever reads them all and however her filter stands; three chances in a
thousand to stay unseen after 20 bits compared and one in a thousand million after 72; 85 of a
hundred readings right between the crosses; half a bit learned; the key's 66, 43 and 0 % at 2.5, 5
and 11 % of errors; a photon in some fifteen million through 421 km of glass. The closed shares are
held against photons drawn one by one and against every case counted through.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import product

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import photonkey_figures
from staunlabor.domain.experiments import quantum_key as q

pytestmark = pytest.mark.unit

PAGE = q.Setup()
PHOTONS = 40_000


def _photons(s: q.Setup, count: int = PHOTONS, seed: int = 7) -> list[q.Flash]:
    return [q.flash(s, seed, i) for i in range(count)]


def _wrong(s: q.Setup) -> float:
    kept = [f for f in _photons(s) if f.kept]
    return sum(f.wrong for f in kept) / len(kept)


def test_the_page_starts_with_every_photon_read_by_a_coin_on_a_perfect_line():
    assert (PAGE.read_pct, PAGE.filter, PAGE.filter_deg) == (100, "coin", 22.5)
    assert (PAGE.noise_pct, PAGE.compared) == (0, 20)


def test_a_photon_passes_the_same_cross_for_certain_and_the_other_by_a_coin():
    for bit in (0, 90):
        assert q.pass_share(bit, 0) == pytest.approx(1 - bit / 90, abs=1e-15)
        assert q.pass_share(45 + bit, 45) == pytest.approx(1 - bit / 90, abs=1e-15)
        assert q.pass_share(bit, 45) == pytest.approx(0.5) and q.pass_share(45 + bit, 0) == pytest.approx(0.5)
    assert q.pass_share(20, 50) == pytest.approx(math.cos(math.radians(30)) ** 2)


def test_half_of_the_photons_are_kept_and_without_a_listener_all_agree():
    photons = _photons(replace(PAGE, read_pct=0))
    kept = [f for f in photons if f.kept]
    assert len(kept) / PHOTONS == pytest.approx(0.5, abs=0.01)
    assert not any(f.wrong for f in kept)
    assert all(f.read_deg is None and f.read_bit is None and f.arrives_deg == f.sent_deg for f in photons)
    # The dropped ones agree by chance only.
    dropped = [f for f in photons if not f.kept]
    assert sum(f.bit == f.got_bit for f in dropped) / len(dropped) == pytest.approx(0.5, abs=0.015)


@pytest.mark.parametrize("angle", [None, 0.0, 10.0, 22.5, 37.0, 45.0])
def test_a_quarter_of_the_kept_bits_is_wrong_however_she_turns_her_filter(angle):
    s = PAGE if angle is None else replace(PAGE, filter="fixed", filter_deg=angle)
    assert photonkey_figures(s).error == pytest.approx(0.25, abs=1e-12)
    assert _wrong(s) == pytest.approx(0.25, abs=0.012)


def test_the_quarter_is_every_case_counted_through():
    """Two bits, two crosses of the sender and two of hers, two answers each: with the receiver on
    the sender's cross, two bits of eight are wrong."""
    wrong = sum(
        q.pass_share(45 * cross + 90 * bit, 45 * hers + 90 * answer)
        * q.pass_share(45 * hers + 90 * answer, 45 * cross + 90 * (1 - bit))
        for bit, cross, hers, answer in product((0, 1), repeat=4)
    )
    assert wrong / 8 == pytest.approx(0.25, abs=1e-12)


def test_upright_she_spoils_half_the_slanted_bits_and_none_of_the_upright_ones():
    assert q.spoiled(0) == pytest.approx((0, 0.5), abs=1e-15)
    assert q.spoiled(45) == pytest.approx((0.5, 0), abs=1e-15)
    assert q.spoiled(22.5) == pytest.approx((0.25, 0.25))
    for angle in range(46):
        assert sum(q.spoiled(angle)) == pytest.approx(0.5)
    kept = [f for f in _photons(replace(PAGE, filter="fixed", filter_deg=0.0)) if f.kept]
    assert not any(f.wrong for f in kept if not f.slanted)
    slanted = [f.wrong for f in kept if f.slanted]
    assert sum(slanted) / len(slanted) == pytest.approx(0.5, abs=0.02)


def test_between_the_crosses_she_reads_85_of_a_hundred_right_and_still_spoils_a_quarter():
    s = replace(PAGE, filter="fixed", filter_deg=22.5)
    f = photonkey_figures(s)
    assert f"{100 * f.guess_right:.0f}" == "85" and f.guess_right == pytest.approx(math.cos(math.pi / 8) ** 2)
    kept = [x for x in _photons(s) if x.kept]
    assert sum(x.read_bit == x.bit for x in kept) / len(kept) == pytest.approx(f.guess_right, abs=0.01)
    # The receiver is right where both filters are right or both wrong: 0.85² + 0.15² = 3/4.
    assert f.guess_right**2 + (1 - f.guess_right) ** 2 == pytest.approx(0.75)
    # Yet she knows less than with one of the crosses: 0.40 bits against half a bit.
    assert f"{f.learned_bits:.2f}" == "0.40"
    assert photonkey_figures(PAGE).guess_right == pytest.approx(0.75)


def test_she_learns_half_a_bit_at_most():
    assert photonkey_figures(PAGE).learned_bits == pytest.approx(0.5)
    learned = [photonkey_figures(replace(PAGE, filter="fixed", filter_deg=a / 2)).learned_bits for a in range(91)]
    assert max(learned) == pytest.approx(0.5) and learned.index(max(learned)) in (0, 90)
    # What she learns costs: b bits spoil b/2 of the kept ones, whatever share of the photons she reads.
    for read in (10, 40, 100):
        f = photonkey_figures(replace(PAGE, read_pct=read))
        assert f.error == pytest.approx(f.learned_bits / 2)
    tenth = photonkey_figures(replace(PAGE, read_pct=10))
    assert (tenth.learned_bits, tenth.error) == pytest.approx((0.05, 0.025))


def test_twenty_bits_leave_her_three_chances_in_a_thousand_and_72_one_in_a_thousand_million():
    assert f"{1000 * photonkey_figures(PAGE).unseen:.1f}" == "3.2"
    assert f"{1 / photonkey_figures(PAGE).unseen:.0f}" == "315"
    assert f"{photonkey_figures(replace(PAGE, compared=72)).unseen:.1e}" == "1.0e-09"
    # Counted: 8000 runs of five kept bits each.
    kept = [f.wrong for f in _photons(replace(PAGE, read_pct=100), 90_000) if f.kept][:40_000]
    runs = [not any(kept[i : i + 5]) for i in range(0, 40_000, 5)]
    assert sum(runs) / len(runs) == pytest.approx(0.75**5, abs=0.015)
    # Reading a tenth of the photons only, she stays unseen in six cases of ten.
    assert f"{photonkey_figures(replace(PAGE, read_pct=10)).unseen:.1f}" == "0.6"


def test_no_key_is_left_from_11_per_cent_of_errors_on():
    assert q.key_left(0) == 1
    assert f"{100 * q.key_left(0.05):.0f}" == "43" and f"{100 * q.key_left(0.025):.0f}" == "66"
    assert 0 < q.key_left(q.ERROR_LIMIT - 1e-6) < 1e-5
    assert q.key_left(q.ERROR_LIMIT) == q.key_left(0.25) == q.key_left(0.5) == 0
    assert 1 - 2 * q.entropy(q.ERROR_LIMIT) == pytest.approx(0, abs=1e-14)
    assert (q.entropy(0), q.entropy(1), q.entropy(0.5)) == (0, 0, 1)
    # A listener to 44 of a hundred photons reaches the 11 %.
    assert f"{100 * 4 * q.ERROR_LIMIT:.0f}" == "44"
    with pytest.raises(ValueError, match="between 0 and 1"):
        q.entropy(1.1)


def test_the_lines_own_faults_add_to_hers():
    s = replace(PAGE, read_pct=40, noise_pct=5)
    assert photonkey_figures(s).error == pytest.approx(0.1 * 0.95 + 0.05 * 0.9)
    assert _wrong(s) == pytest.approx(photonkey_figures(s).error, abs=0.012)
    alone = replace(PAGE, read_pct=0, noise_pct=11)
    assert photonkey_figures(alone).error == pytest.approx(0.11) and photonkey_figures(alone).learned_bits == 0


def test_a_photon_in_fifteen_million_comes_through_421_km_of_glass():
    assert f"{q.FIBRE_KM:.0f}" == "421" and f"{q.FIBRE_DB:.1f}" == "71.9"
    one_in = 10 ** (q.FIBRE_DB / 10)
    assert 15e6 < one_in < 15.5e6
    assert f"{q.FIBRE_DB / q.FIBRE_KM:.2f}" == "0.17"
    # A bit every four seconds.
    assert 1 / q.FIBRE_BITS_S == 4


def test_the_first_twenty_bits_of_the_page_hold_five_wrong_ones():
    first = [q.flash(PAGE, q.EXHIBIT_SEED, i) for i in range(40)]
    assert q.tally(PAGE, first) == q.Tally(sent=40, kept=20, compared=20, wrong=5, secret=0)
    longer = [q.flash(PAGE, q.EXHIBIT_SEED, i) for i in range(60)]
    now = q.tally(PAGE, longer)
    assert now.compared == 20 and now.secret == now.kept - 20 > 0
    assert q.tally(PAGE, []) == q.Tally(0, 0, 0, 0, 0)


def test_the_visitor_reads_a_photon_or_lets_it_pass():
    for i in range(200):
        auto = q.flash(PAGE, 5, i)
        passed = q.flash(PAGE, 5, i, "pass")
        assert (passed.read_deg, passed.read_bit) == (None, None) and not passed.wrong
        upright, slanted = (q.flash(PAGE, 5, i, choice) for choice in ("upright", "slanted"))
        assert (upright.read_deg, slanted.read_deg) == (0, 45)
        # The same photon, the same receiver, whoever is in between.
        assert {(f.bit, f.slanted, f.asked_slanted) for f in (auto, passed, upright, slanted)} == {
            (auto.bit, auto.slanted, auto.asked_slanted)
        }
        # Read with the sender's cross nothing is lost.
        right = slanted if auto.slanted else upright
        assert right.read_bit == right.bit and right.arrives_deg == right.sent_deg and not right.wrong


def test_the_draws_are_mulberry32s():
    """The same generator stepped from the seed, as the other exhibits have it."""
    state = 182
    for n in range(1, 40):
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = (((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t) & 0xFFFFFFFF
        assert q._draw(182, n) == (t ^ (t >> 14)) / 4294967296


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"read_pct": 101}, "0 to 100 %"),
        ({"read_pct": math.nan}, "0 to 100 %"),
        ({"filter": "die"}, "coin or fixed"),
        ({"filter_deg": 46}, "0 to 45 degrees"),
        ({"noise_pct": 16}, "0 to 15 %"),
        ({"compared": 4}, "5 to 80 bits"),
        ({"compared": 20.5}, "5 to 80 bits"),
        ({"compared": True}, "5 to 80 bits"),
    ],
)
def test_a_set_up_out_of_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_a_photon_out_of_bounds_is_refused():
    for seed in (-1, 2**32, 0.5, True):
        with pytest.raises(ValueError, match="32 bits"):
            q.flash(PAGE, seed, 0)
    for index in (-1, q.MOST_FLASHES, 0.5, True):
        with pytest.raises(ValueError, match="has a number"):
            q.flash(PAGE, 1, index)
    with pytest.raises(ValueError, match="upright, slanted"):
        q.flash(PAGE, 1, 0, "sideways")


def test_the_checks_hold_and_say_what_their_words_say():
    checked = {case.key: case for case in results("photonkey")}
    assert list(checked) == ["half", "quarter", "learned", "seventytwo", "limit", "between"]
    assert all(case.deviation <= case.tolerance for case in checked.values())
    assert [key for key, case in checked.items() if case.derived] == ["between"]
    assert f"{100 * checked['half'].measured:.1f}" == "50.0" and f"{100 * checked['quarter'].measured:.1f}" == "24.6"
    assert f"{0.75**72:.2e}" == "1.01e-09"
    assert f"{checked['limit'].measured:.4f}" == "0.1100"
    assert f"{0.8536**2:.4f}" == "0.7286" and f"{0.1464**2:.4f}" == "0.0214"
