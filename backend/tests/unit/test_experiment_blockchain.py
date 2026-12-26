"""The chain of blocks (``blockchain``): the fingerprint against NIST's examples, the blocks and their work, the crack that moves on as
the forger mends, his chance against the published tables and against races played out; every figure the page's prose states; the
checks; and the refusals."""

from __future__ import annotations

import json
import math
import random
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import blockchain_blocks_to_wait as blocks_to_wait
from staunlabor.domain.experiments import blockchain_catch_up as catch_up
from staunlabor.domain.experiments import blockchain_figures as figures
from staunlabor.domain.experiments import blockchain_stages as stages
from staunlabor.domain.experiments import hash_chain as e

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/blockchain"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = e.Setup()

# Cambridge Centre for Alternative Finance, 2025, as Wikipedia's "Environmental impact of bitcoin" has it.
BITCOIN_TWH, BITCOIN_SHARE_PCT = 138, 0.5


def _count(value: float, digits: int = 0) -> str:
    return f"{value:.{digits}f}"


def _worth(setup: e.Setup) -> e.Figures:
    return figures(setup, stages(setup))


def _nakamoto(q: float, z: int) -> float:
    """``AttackerSuccessProbability`` of Nakamoto's paper, § 11."""
    p = 1 - q
    lam = z * q / p
    return 1 - sum(math.exp(-lam) * lam**k / math.factorial(k) * (1 - (q / p) ** (z - k)) for k in range(z + 1))


def test_the_fingerprint_is_nists() -> None:
    whole = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    assert e.fingerprint("abc") == whole
    # The two-block sample of the same document.
    two = "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1"
    assert e.fingerprint("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq") == two


@pytest.mark.parametrize("bits", [0, 1, 5, 8, 12])
def test_every_block_names_the_one_before_and_has_its_zeros_at_the_first_nonce_that_gives_them(bits: int) -> None:
    (chain,) = stages(e.Setup(bits=bits))
    before = "0" * 64
    for number, (block, (payer, payee, amount)) in enumerate(zip(chain, e.ENTRIES, strict=True), start=1):
        assert block == e.Block(amount, before, block.nonce, block.own, linked=True, worked=True)
        made = [e.fingerprint(f"{number}|{payer} > {payee}: {amount}|{before}|{n}") for n in range(block.nonce + 1)]
        assert made[-1] == block.own
        zeros = [256 - int(own, 16).bit_length() for own in made]
        assert zeros[-1] >= bits
        assert all(some < bits for some in zeros[:-1])
        before = block.own


@pytest.mark.parametrize("altered", [1, 2, 3, 4, 5])
@pytest.mark.parametrize("bits", [0, 5, 8])
def test_the_crack_moves_on_block_by_block_and_leaves_another_end(bits: int, altered: int) -> None:
    honest, forged, *mended = stages(e.Setup(bits=bits, altered=altered))
    assert forged[altered - 1].amount == 10 * honest[altered - 1].amount
    assert len(mended) == 6 - altered
    for m, chain in enumerate((forged, *mended)):
        # The one crack is after the last block made anew; none is left once the last block is done.
        crack = altered + max(m, 1)
        assert [k for k, block in enumerate(chain, start=1) if not block.linked] == ([crack] if crack <= 5 else [])
        assert chain[: altered - 1] == honest[: altered - 1]
        assert all(block.worked for block in chain) or m == 0
    assert mended[-1][-1].own != honest[-1].own


@pytest.mark.parametrize("q", [0.01, 0.1, 0.3, 0.45, 0.49])
def test_the_chance_is_grunspan_and_perez_marcos_formula(q: float) -> None:
    p = 1 - q
    for z in range(1, 21):
        theirs = 1 - math.fsum((p**z * q**k - q**z * p**k) * math.comb(k + z - 1, k) for k in range(z))
        assert catch_up(q, z) == pytest.approx(theirs, abs=1e-13)
    assert catch_up(q, 0) == 1


def test_the_chance_is_that_of_races_played_out() -> None:
    draw = random.Random(775)
    q, z, won = 0.3, 4, 0
    games = 20_000
    for _ in range(games):
        his = others = 0
        while others < z:
            if draw.random() < q:
                his += 1
            else:
                others += 1
        # From forty behind he comes back once in 10¹⁴ times.
        while his < others < his + 40:
            if draw.random() < q:
                his += 1
            else:
                others += 1
        won += his >= others
    assert won / games == pytest.approx(catch_up(q, z), abs=0.01)


def test_the_published_tables() -> None:
    ten = [1.0, 0.2, 0.056, 0.01712, 0.005456, 0.0017818, 0.0005914, 0.0001986, 0.0000673, 0.0000229, 0.0000079]
    # The table's own last place is one too high at z = 8: the formula beside it gives 0.00006725.
    assert [catch_up(0.1, z) for z in range(11)] == pytest.approx(ten, abs=6e-8)
    thirty = {5: 0.1976173, 10: 0.0651067, 15: 0.0233077, 20: 0.0086739, 25: 0.0033027, 30: 0.0012769}
    assert {z: round(catch_up(0.3, z), 7) for z in thirty} == thirty
    shares = (0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45)
    assert [blocks_to_wait(q) for q in shares] == [6, 9, 13, 20, 32, 58, 133, 539]
    assert catch_up(0.5, 30) == catch_up(0.6, 30) == 1


def test_the_figures_of_the_text() -> None:
    forged = _worth(replace(PAGE, altered=2))
    assert (forged.tries_mean, forged.to_remake, forged.tries_forged, forged.bits_turned) == (256, 4, 735, 132)
    assert forged.to_remake * forged.tries_mean == 1024
    assert _worth(replace(PAGE, bits=12)).tries_mean == 4096
    untouched = _worth(PAGE)
    assert (untouched.to_remake, untouched.tries_forged, untouched.bits_turned) == (0, 0, 0)


@pytest.mark.parametrize("code", CODES)
def test_the_prose_states_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["blockchain"]
    forged = _worth(replace(PAGE, altered=2))

    def written(value: float, digits: int) -> str:
        point = "," if code in ("es", "fr", "it", "hu") else "."
        return _count(value, digits).replace(".", point)

    model, computed = words["model"], words["computed"]
    assert str(forged.bits_turned) in model["intro"]
    assert str(e.FINGERPRINT_BITS) in model["intro"]
    assert "256" in model["work"]
    assert "4096" in model["work"]
    for value in (forged.to_remake, forged.to_remake * forged.tries_mean, forged.tries_forged):
        assert str(value) in model["remake"]
    assert str(BITCOIN_TWH) in model["energy"]
    assert written(BITCOIN_SHARE_PCT, 1) in model["energy"]
    for chance, digits in ((catch_up(0.1, 6), 3), (catch_up(0.3, 6), 1), (_nakamoto(0.1, 6), 3)):
        assert written(100 * chance, digits) in computed["numbers"]


def test_nakamotos_own_reckoning_is_too_low() -> None:
    assert round(_nakamoto(0.1, 6), 7) == 0.0002428
    assert round(_nakamoto(0.3, 10), 7) == 0.0416605
    assert _nakamoto(0.1, 6) < catch_up(0.1, 6)


def test_a_grown_share_of_half_never_waits_long_enough() -> None:
    for behind in range(31):
        assert _worth(replace(PAGE, share=0.5, behind=behind)).chance == 1


def test_the_checks_hold() -> None:
    held = {result.key: result for result in results("blockchain")}
    assert set(held) == {"abc", "half", "ten", "thirty", "wait", "tries"}
    for result in held.values():
        assert result.deviation <= result.tolerance, result.key
    assert held["half"].measured == 132


def test_it_refuses_what_it_cannot_do() -> None:
    for setup in (e.Setup(bits=13), e.Setup(bits=-1)):
        with pytest.raises(ValueError, match="0 to 12 zero bits"):
            stages(setup)
    for altered in (-1, 6):
        with pytest.raises(ValueError, match="one of 5"):
            stages(e.Setup(altered=altered))
    chains = stages(PAGE)
    for share in (0.0, 0.61, math.nan):
        with pytest.raises(ValueError, match=r"0\.01 to 0\.6"):
            figures(replace(PAGE, share=share), chains)
    for behind in (-1, 31):
        with pytest.raises(ValueError, match="0 to 30"):
            figures(replace(PAGE, behind=behind), chains)
    with pytest.raises(ValueError, match="between 0 and 1"):
        catch_up(1.0, 3)
    with pytest.raises(ValueError, match="counted from 0"):
        catch_up(0.1, -1)
    with pytest.raises(ValueError, match="half the computing power"):
        blocks_to_wait(0.5)
