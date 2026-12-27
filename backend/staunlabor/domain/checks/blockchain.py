"""The chain of blocks: its fingerprint against NIST's own example, one more digit against the half of all bits that ought to turn
over, the forger's chance and the wait for safety against Grunspan and Pérez-Marco's tables, and the mean tries against their sum."""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hash_chain as engine

_RACES = "C. Grunspan and R. Pérez-Marco, “Double spend races”, 2017"
_RACES_URL = "https://arxiv.org/abs/1702.02867"

_ABC = Source(
    cite="NIST, “Secure Hash Algorithm, Message Digest Length = 256”, the example for FIPS 180-4, One Block Message Sample",
    url="https://csrc.nist.gov/CSRC/media/Projects/Cryptographic-Standards-and-Guidelines/documents/examples/SHA256.pdf",
    quote='Input Message: "abc" … Message Digest is BA7816BF 8F01CFEA 414140DE 5DAE2223 B00361A3 96177A9C '
    "B410FF61 F20015AD",
)
_AVALANCHE = Source(
    cite="Wikipedia, “Avalanche effect”, §Strict avalanche criterion",
    url="https://en.wikipedia.org/wiki/Avalanche_effect",
    quote="It is satisfied if, whenever a single input bit is flipped, each of the output bits changes with a 50% probability.",
)
_TABLE_10 = Source(
    cite=f"{_RACES}, § 5, table 2, “Probabilities for q = 0.1”", url=_RACES_URL, quote="6 0.0005914 0.0002428"
)
_TABLE_30 = Source(
    cite=f"{_RACES}, § 5, table 3, “Probabilities for q = 0.3”", url=_RACES_URL, quote="10 0.0651067 0.0416605"
)
_FORMULA = Source(
    cite=f"{_RACES}, proposition 5.3",
    url=_RACES_URL,
    quote="The probability of success by the attackers after z blocks have been mined by the honest miners is "
    "P(z) = 1 − Σ_{k=0}^{z−1} (p^z q^k − q^z p^k) (k+z−1 choose k).",
)
_WAIT = Source(
    cite=f"{_RACES}, § 5, table 4, “Solving for P less than 0.1%”",
    url=_RACES_URL,
    quote="q 0.10 0.15 0.20 0.25 0.30 0.35 0.40 0.45 / z 6 9 13 20 32 58 133 539",
)
_WORK = Source(
    cite="S. Nakamoto, “Bitcoin: A Peer-to-Peer Electronic Cash System”, 2008, § 4",
    url="https://bitcoin.org/bitcoin.pdf",
    quote="The average work required is exponential in the number of zero bits required and can be verified by executing a single "
    "hash.",
)
_LOT = Source(
    cite="Wikipedia, “Cryptographic hash function”",
    url="https://en.wikipedia.org/wiki/Cryptographic_hash_function",
    quote="the probability of a particular n-bit output result (hash value) for a random input string (“message”) is 2⁻ⁿ (as for "
    "any good hash), so the hash value can be used as a representative of the message",
)

_FORGED = engine.Setup(altered=2)
_TEN = engine.Setup()
_THIRTY = engine.Setup(share=0.3, behind=10)
#: So many tries that the rest of the sum, (1 − 1/256)^20000, is below 10⁻³³.
_TRIES = 20_000


def _figures(setup: engine.Setup) -> engine.Figures:
    return engine.figures(setup, engine.stages(setup))


CASES: tuple[Case, ...] = (
    Case(
        key="abc",
        unit="",
        # BA7816BF, the first eight of the 64 digits, as a number; the whole of it is in the unit test.
        expected=lambda: float(0xBA7816BF),
        measured=lambda: float(int(engine.fingerprint("abc")[:8], 16)),
        tolerance=0.0,
        sources=(_ABC,),
        setting={"altered": 0.0},
    ),
    Case(
        key="half",
        unit="bit",
        expected=lambda: 0.5 * engine.FINGERPRINT_BITS,
        measured=lambda: float(_figures(_FORGED).bits_turned),
        # 256 tosses of a coin scatter by √256/2 = 8, a sixteenth of 128: two such steps.
        tolerance=0.125,
        sources=(_AVALANCHE,),
        setting={"bits": 8.0, "altered": 2.0},
    ),
    Case(
        key="ten",
        unit="",
        expected=lambda: 0.0005914,
        measured=lambda: _figures(_TEN).chance,
        # The table's seven places: half of the last is 0.00000005/0.0005914 = 8.5·10⁻⁵.
        tolerance=8.5e-5,
        sources=(_TABLE_10, _FORMULA),
        setting={"share": 0.1, "behind": 6.0},
    ),
    Case(
        key="thirty",
        unit="",
        expected=lambda: 0.0651067,
        measured=lambda: _figures(_THIRTY).chance,
        tolerance=8e-7,
        sources=(_TABLE_30, _FORMULA),
        setting={"share": 0.3, "behind": 10.0},
    ),
    Case(
        key="wait",
        unit="",
        # Whole blocks, so exactly.
        expected=lambda: 133.0,
        measured=lambda: float(engine.blocks_to_wait(0.4)),
        tolerance=0.0,
        sources=(_WAIT,),
        setting={"share": 0.4, "behind": 30.0},
    ),
    Case(
        key="tries",
        unit="",
        # Σ k·(1/256)·(255/256)^(k−1): each number of tries times its chance.
        expected=lambda: sum(k * (255 / 256) ** (k - 1) / 256 for k in range(1, _TRIES + 1)),
        measured=lambda: float(_figures(_TEN).tries_mean),
        tolerance=1e-9,
        sources=(_LOT, _WORK),
        derived=True,
        setting={"bits": 8.0},
    ),
)
