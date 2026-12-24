"""The click at the dark exit, checked: with both ways free every photon comes to exit 1; with one way blocked a
quarter of the photons drawn comes to exit 2; a third of the things found unhit if one goes on until it is decided;
95 photons at the dark exit for a hundred that hit, with mirrors that let 95 % through; and the quarter at exit 2
that a sixth of a wavelength gives with both ways free. The mean number of photons a round takes is derived.

Elitzur and Vaidman's paper was read in its preprint (arXiv:hep-th/9305002), whose text layer breaks the fractions:
they were read against the paper's own equation 5. Kwiat and others' paper of 1995 in Physical Review Letters stands
behind a paywall and was not read; what the page says of the real experiments is from Kwiat and others 1999
(arXiv:quant-ph/9909083) and Grangier, Roger and Aspect 1986.

The page draws the browser port (``simulate/twoways.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mach_zehnder as engine

_PAPER = (
    "A. C. Elitzur, L. Vaidman, “Quantum mechanical interaction-free measurements”, Found. Phys. 23, 987 (1993), "
    "arXiv:hep-th/9305002"
)
_URL_PAPER = "https://arxiv.org/abs/hep-th/9305002"
_WIKI = "Wikipedia, “Mach–Zehnder interferometer”, §Quantum treatment"
_URL_WIKI = "https://en.wikipedia.org/wiki/Mach%E2%80%93Zehnder_interferometer"

_DARK = Source(
    cite=f"{_PAPER}, §1",
    url=_URL_PAPER,
    quote="We can arrange the positions of the beam splitters and the mirrors so that, due to the destructive "
    "interference, no particles are detected by one of the detectors, say D2 (but all are detected by D1).",
)
_QUARTER = Source(
    cite=f"{_PAPER}, §2",
    url=_URL_PAPER,
    quote="Finally, in the third case, when the detector D2 clicks (the probability for which is 1/4), we have "
    "achieved our goal: we know that there is an object inside the interferometer without having “touched” the object.",
)
_THIRD = Source(
    cite=f"{_PAPER}, the section on testing a bomb",
    url=_URL_PAPER,
    quote="The total probability that a good bomb will be found by this method without being destroyed is, then, "
    "∑ 1/4ⁿ = 1/3.",
)
_ALMOST = Source(
    cite=f"{_PAPER}, equation 12 and after it",
    url=_URL_PAPER,
    quote="probability of hitting detector D2 / probability of hitting the bomb = a². Since a is close to 1, we can "
    "test without destroying about a half out of the good bombs.",
)
_TURN = Source(
    cite=_WIKI,
    url=_URL_WIKI,
    quote="the probabilities that it will be detected at the right or at the top are given respectively by "
    "p(u) = |⟨ψ_u|BPB|ψ_l⟩|² = cos²(ΔΦ/2), p(l) = |⟨ψ_l|BPB|ψ_l⟩|² = sin²(ΔΦ/2).",
)
_AGAIN = Source(
    cite=f"{_PAPER}, the section on testing a bomb",
    url=_URL_PAPER,
    quote="Thus, if the bomb is good, we have the following probabilities: 1/4 to learn that it is good without "
    "destroying it, 1/2 to explode it, and 1/4 to leave it without getting decisive information. In the latter case we "
    "should continue and send the next photon. The probabilities for the next photon are the same.",
)

_PHOTONS = 40_000


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: half-silvered mirrors, ways of one length, nothing in them, and what
    the case changes."""
    out: dict[str, float | str] = {"through_pct": 50.0, "phase_deg": 0.0, "blocked": "none"}
    out.update(values)
    return out


def _share(s: engine.Setup, end: str) -> float:
    """The share of the photons drawn that end at ``end``."""
    return sum(engine.photon(s, engine.EXHIBIT_SEED, i) == end for i in range(_PHOTONS)) / _PHOTONS


def _ratio() -> float:
    f = engine.figures(engine.Setup(through_pct=95.0, blocked="two"))
    return f.exit_two / f.hit


CASES: tuple[Case, ...] = (
    Case(
        key="dark",
        unit="",
        # All of them: no photon drawn may come to the dark exit.
        expected=lambda: 1.0,
        measured=lambda: _share(engine.Setup(), "exit_one"),
        tolerance=1e-12,
        sources=(_DARK,),
        setting=_setting(),
    ),
    Case(
        key="quarter",
        unit="",
        expected=lambda: 0.25,
        measured=lambda: _share(engine.Setup(blocked="two"), "exit_two"),
        # Forty thousand photons drawn: a quarter to 0.0022, or 0.9 %, for one standard deviation.
        tolerance=0.03,
        sources=(_QUARTER,),
        setting=_setting(blocked="two"),
    ),
    Case(
        key="third",
        unit="",
        # The paper's sum, term by term.
        expected=lambda: sum(0.25**n for n in range(1, 40)),
        measured=lambda: engine.figures(engine.Setup(blocked="one")).found or 0.0,
        tolerance=1e-12,
        sources=(_THIRD,),
        setting=_setting(blocked="one"),
    ),
    Case(
        key="almost",
        unit="",
        # a² is what the first mirror lets through.
        expected=lambda: 0.95,
        measured=_ratio,
        tolerance=1e-12,
        sources=(_ALMOST,),
        setting=_setting(through_pct=95.0, blocked="two"),
    ),
    Case(
        key="turn",
        unit="",
        # sin² 30°.
        expected=lambda: 0.25,
        measured=lambda: engine.figures(engine.Setup(phase_deg=60.0)).exit_two,
        tolerance=1e-12,
        sources=(_TURN,),
        setting=_setting(phase_deg=60.0),
    ),
    Case(
        key="photons",
        unit="",
        # Decided by photon number n after n − 1 that told nothing: 1·3/4 + 2·3/16 + 3·3/64 + …
        expected=lambda: sum(n * 0.25 ** (n - 1) * 0.75 for n in range(1, 60)),
        measured=lambda: engine.figures(engine.Setup(blocked="two")).photons or 0.0,
        tolerance=1e-12,
        sources=(_AGAIN,),
        setting=_setting(blocked="two"),
        derived=True,
    ),
)
