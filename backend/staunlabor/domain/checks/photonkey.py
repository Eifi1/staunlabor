"""The eavesdropper who gives herself away, checked: half of the photons meet the same cross; a
listener to every photon spoils a quarter of those, and learns half a bit of each; seventy-two
bits compared leave her one chance in a thousand million; the errors at which no key is left; and
that a filter held between the two crosses spoils just as many (derived).

Bennett and Brassard's paper was read in the authors' own scan and reprint, Shor and Preskill's
proof in its preprint. The expected values are worked by hand from the sources' numbers, never
taken from the engine.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quantum_key as engine

_PAPER = (
    "C. H. Bennett, G. Brassard, “Quantum cryptography: Public key distribution and coin tossing”, Proc. IEEE Int. "
    "Conf. on Computers, Systems & Signal Processing, Bangalore 1984, p. 175 (arXiv:2003.06557), §III"
)
_URL_PAPER = "https://arxiv.org/abs/2003.06557"

_HALF = Source(
    cite=_PAPER,
    url=_URL_PAPER,
    quote="Thus Bob obtains meaningful data from only half the photons he detects--those for which he guessed the "
    "correct polarization basis.",
)
_QUARTER = Source(
    cite=_PAPER,
    url=_URL_PAPER,
    quote="the eavesdropper measures and retransmits all intercepted photons in the rectilinear basis, thereby "
    "learning the correct polarizations of half the photons and inducing disagreements in 1/4 of those that are "
    "later re-measured in the original basis.",
)
_HALF_BIT = Source(
    cite=_PAPER,
    url=_URL_PAPER,
    quote="no measurement on a photon in transit, by an eavesdropper who is informed of the photon's original basis "
    "only after he has performed his measurement, can yield more than 1/2 expected bits of information about the key "
    "bit encoded by that photon",
)
_COMPARED = Source(
    cite="Wikipedia, “Quantum key distribution”, §Intercept and resend",
    url="https://en.wikipedia.org/wiki/Quantum_key_distribution",
    quote="So to detect an eavesdropper with probability P_d = 0.999999999 Alice and Bob need to compare n = 72 key "
    "bits.",
)
_LIMIT = Source(
    cite="P. W. Shor, J. Preskill, “Simple Proof of Security of the BB84 Quantum Key Distribution Protocol”, "
    "Phys. Rev. Lett. 85 (2000), p. 441 (arXiv:quant-ph/0003004)",
    url="https://arxiv.org/abs/quant-ph/0003004",
    quote="This can work as long as the measured bit and phase error rates are less than 11%, the point at which the "
    "Shannon rate 1 − 2H(δ) hits 0.",
)
_COSINE = Source(
    cite=f"{_PAPER.removesuffix('§III')}§II",
    url=_URL_PAPER,
    quote="if a light beam with polarization axis α is sent into a filter oriented at angle β, the individual photons "
    "behave dichotomously and probabilistically, being transmitted with probability cos²(α−β) and absorbed with the "
    "complementary probability sin²(α−β).",
)

_PHOTONS = 40_000


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: every photon read, + or × by a coin, a line without
    faults, twenty bits compared, and what the case changes."""
    out: dict[str, float | str] = {
        "read_pct": 100.0,
        "filter": "coin",
        "filter_deg": 22.5,
        "noise_pct": 0.0,
        "compared": 20,
    }
    out.update(values)
    return out


def _kept(s: engine.Setup) -> list[engine.Flash]:
    flashes = [engine.flash(s, engine.EXHIBIT_SEED, i) for i in range(_PHOTONS)]
    return [f for f in flashes if f.kept]


def _wrong_share(s: engine.Setup) -> float:
    kept = _kept(s)
    return sum(f.wrong for f in kept) / len(kept)


def _no_key_from() -> float:
    """The share of errors, halved in, at which the engine's key runs out."""
    low, high = 0.0, 0.25
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if engine.key_left(middle) > 0 else (low, middle)
    return high


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="",
        # Two crosses, chosen independently: the same one in two cases out of four.
        expected=lambda: 0.5,
        measured=lambda: len(_kept(engine.Setup(read_pct=0.0))) / _PHOTONS,
        # Forty thousand photons drawn: a half to 0.0025 for one standard deviation.
        tolerance=0.02,
        sources=(_HALF,),
        setting=_setting(read_pct=0.0),
    ),
    Case(
        key="quarter",
        unit="",
        # The wrong cross in one case of two, and then a wrong bit in one of two.
        expected=lambda: 0.25,
        measured=lambda: _wrong_share(engine.Setup(filter="fixed", filter_deg=0.0)),
        # Some twenty thousand kept: a quarter to 0.003 for one standard deviation.
        tolerance=0.04,
        sources=(_QUARTER,),
        setting=_setting(filter="fixed", filter_deg=0.0),
    ),
    Case(
        key="learned",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Setup()).learned_bits,
        tolerance=1e-12,
        sources=(_HALF_BIT,),
        setting=_setting(),
    ),
    Case(
        key="seventytwo",
        unit="",
        # 1 − 0.999999999.
        expected=lambda: 1e-9,
        measured=lambda: engine.figures(engine.Setup(compared=72)).unseen,
        # Seventy-two is a whole number of bits: (3/4)⁷² = 1.01·10⁻⁹.
        tolerance=0.02,
        sources=(_COMPARED,),
        setting=_setting(compared=72),
    ),
    Case(
        key="limit",
        unit="",
        expected=lambda: 0.11,
        measured=_no_key_from,
        # The source gives two digits.
        tolerance=0.005,
        sources=(_LIMIT,),
        setting=_setting(read_pct=0.0, noise_pct=11.0),
    ),
    Case(
        key="between",
        unit="",
        # Right with c = cos² 22.5° = 0.853553 at both filters, or wrong at both: 1 − c² − (1 − c)² = ¼.
        expected=lambda: 1 - 0.8535533905932737**2 - 0.1464466094067263**2,
        measured=lambda: engine.figures(engine.Setup(filter="fixed", filter_deg=22.5)).error,
        tolerance=1e-12,
        sources=(_COSINE,),
        setting=_setting(filter="fixed", filter_deg=22.5),
        derived=True,
    ),
)
