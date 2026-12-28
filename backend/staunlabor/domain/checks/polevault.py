"""The pole vault, checked: the bare estimate against a physicist's round sum; the energy after the take-off, the pole's shortest chord, what the
arms add and the highest point against one athlete's 17 measured vaults; and, derived, the push of a pole bent as far as his.

The pole's force and the swing of the page's vault are chosen so that it comes near this athlete, so ``chord``, ``arms`` and ``peak`` show that the
model can do what he does, not that it foretells it. ``run`` and ``bent`` hang on no choice.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pole_vault as engine

_CITE = (
    "N. P. Linthorne, A. H. G. Weetman, “Effects of run-up velocity on performance, kinematics, and energy exchanges in the pole vault”, "
    "Journal of Sports Science and Medicine 11, 245–254 (2012)"
)
_URL = "https://bura.brunel.ac.uk/handle/2438/7055"

_TREINER = Source(
    cite="J. Treiner, “Pole vault: what is the physical limit?” (The Conversation, reprinted by Techno-Science, 16 September 2024)",
    url="https://www.techno-science.net/en/news/pole-vault-what-is-the-physical-limit-25577",
    quote="So, we can write directly ½ Mv2 = MgH, which gives H = v2/(2g). […] Assuming a speed of 10 m/s (22.4 mph), we find H = 5.10 m (16.7 ft)",
)
_TAKEOFF = Source(
    cite=f"{_CITE}, table 1",
    url=_URL,
    quote="Energy at take-off […] y = mx + c […] m s .379 (.021) […] c m .59 (.15)",
)
_CHORD = Source(
    cite=f"{_CITE}, Results",
    url=_URL,
    quote="the pole chord length at the instant of maximum pole bend remained almost the same at about 3.0 m. The percentage shortening of the "
    "pole chord length at the instant of maximum pole bend initially increased rapidly with increasing run-up velocity, but was almost "
    "constant at about 29% for the jumps from 8, 12, and 16 steps.",
)
_ARMS = Source(
    cite=f"{_CITE}, table 1",
    url=_URL,
    quote="Energy gain in pole support […] y = mx + c […] m s .200 (.024) […] c m –.28 (.17)",
)
_PEAK = Source(
    cite=f"{_CITE}, table 1",
    url=_URL,
    quote="Peak height […] y = mx + c […] m s .540 (.017) […] c m .21 (.12)",
)
_ELASTICA = Source(
    cite="D. P. Holmes, “Elasticity and Stability of Shape Changing Structures”, arXiv:1809.04620, equation (15)",
    url="https://arxiv.org/abs/1809.04620",
    quote="where k = sin α/2, α is the angle of rotation at the inflection point […] and Λ(k) = 2mK[k] which for a mode one deformation m = 1, "
    "K[·] is the complete elliptic integral of the first kind",
)

_PAGE = engine.Vault()
_TEN = replace(_PAGE, run_m_s=10.0)
#: The study's shortest chord over the pole's length.
_SHORT = 1 - 0.29


def _push_by_sums() -> float:
    """The push over Euler's load of a pole shortened by 29 %, with both elliptic integrals as plain sums over a thousand strips."""
    angles = [(i + 0.5) * math.pi / 2000 for i in range(1000)]

    def integrals(k: float) -> tuple[float, float]:
        roots = [math.sqrt(1 - (k * math.sin(a)) ** 2) for a in angles]
        return sum(1 / r for r in roots) * math.pi / 2000, sum(roots) * math.pi / 2000

    low, high = 0.0, 0.9
    for _ in range(50):
        k = (low + high) / 2
        big_k, big_e = integrals(k)
        low, high = (k, high) if 2 * big_e / big_k - 1 > _SHORT else (low, k)
    return (2 * integrals(low)[0] / math.pi) ** 2


def _after_takeoff() -> float:
    shown = engine.figures(_PAGE)
    return shown.bare_m - shown.lost_m


CASES: tuple[Case, ...] = (
    Case(
        key="run",
        unit="m",
        expected=lambda: 5.10,
        measured=lambda: engine.figures(_TEN).run_m,
        # The source rounds to a centimetre.
        tolerance=1e-3,
        sources=(_TREINER,),
        setting=dict(asdict(_TEN)),
    ),
    Case(
        key="takeoff",
        unit="m",
        expected=lambda: 0.379 * 8.4 + 0.59,
        measured=_after_takeoff,
        # The study's line has a scatter of 0.11 m; the page reckons from its fitted speed.
        tolerance=0.02,
        sources=(_TAKEOFF,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="chord",
        unit="m",
        expected=lambda: 3.0,
        measured=lambda: engine.figures(_PAGE).chord * _PAGE.grip_m,
        tolerance=0.03,
        sources=(_CHORD,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="arms",
        unit="m",
        expected=lambda: 0.2 * 8.4 - 0.28,
        measured=lambda: engine.figures(_PAGE).work_m - engine.figures(_PAGE).heat_m,
        # The study's gain is what is left after the pole's heat; its line has a scatter of 0.12 m.
        tolerance=0.15,
        sources=(_ARMS,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="peak",
        unit="m",
        expected=lambda: engine.measured_peak(_PAGE.run_m_s),
        # On the pole that fits this run, which is the page's.
        measured=lambda: engine.figures(replace(_PAGE, pole_pct=engine.matching_pole(_PAGE))).peak_m,
        tolerance=0.05,
        sources=(_PEAK,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="bent",
        unit="",
        expected=_push_by_sums,
        measured=lambda: engine.bent(_SHORT)[1],
        tolerance=1e-9,
        sources=(_ELASTICA, _CHORD),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
