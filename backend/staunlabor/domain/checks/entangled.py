"""Two coins that made no agreement, checked: the best of the sixteen plans
against Cleve, Høyer, Toner and Watrous' 3/4; their quantum strategy's
cos²(π/8); the same as a sum of correlations against Tsirelson's 2√2; the
laboratory in Delft, 196 of 245 rounds won, against the 0.039 it reports for
the best plan; the least pure pair that still beats every plan, 1/√2; and
the coin of the partner who hears nothing (derived).

The expected values are written out from the sources' formulas; what is measured
is the engine's :func:`figures`, :func:`tally` and :func:`luck`, to which the
page's port is held. The page's own rounds for the case of Delft are drawn from a seed
chosen because it, too, comes out at 196 of 245: they stand in for Delft's rounds, they do not
predict them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bell_inequality as engine

_URL_CLEVE = "https://arxiv.org/abs/quant-ph/0404076"
_URL_CHSH = "https://en.wikipedia.org/wiki/CHSH_inequality"
_URL_DELFT = "https://arxiv.org/abs/1508.05949"
_CITE_CLEVE = (
    "R. Cleve, P. Høyer, B. Toner, J. Watrous, “Consequences and limits of nonlocal strategies” (2004), section 3.1"
)
_CITE_DELFT = (
    "B. Hensen et al., “Loophole-free Bell inequality violation using electron spins separated by 1.3 kilometres”, "
    "Nature 526 (2015) 682"
)

_CLASSICAL = Source(
    cite=_CITE_CLEVE,
    url=_URL_CLEVE,
    quote="The classical value of the game G = G(V, π) is ω_c(G) = 3/4, which is easily verified by considering all "
    "deterministic strategies.",
)
_MIXED = Source(
    cite="Wikipedia, “CHSH inequality”, §Optimal classical strategy",
    url=_URL_CHSH,
    quote="since every deterministic strategy has a success probability of at most 75%, this weighted sum cannot "
    "exceed 75% either.",
)
_QUANTUM = Source(
    cite=_CITE_CLEVE,
    url=_URL_CLEVE,
    quote="Using a quantum strategy, however, Alice and Bob can win this game with probability cos²(π/8) ≈ 0.85. This "
    "probability is optimal",
)
_ANGLES = Source(
    cite="Wikipedia, “CHSH inequality”, §Optimal quantum strategy",
    url=_URL_CHSH,
    quote="They could correspond, for example, to photons polarized at angles of 0°, 22.5°, 45°, ... 180° (with 180° "
    "and 0° being the same state).",
)
_SUM = Source(
    cite="Wikipedia, “CHSH inequality”, §Statement",
    url=_URL_CHSH,
    quote="The maximum violation predicted by quantum mechanics is 2√2 (Tsirelson's bound) and can be obtained from a "
    "maximal entangled Bell state.",
)
_BIAS = Source(
    cite="Wikipedia, “CHSH inequality”, §Tsirelson's inequality and CHSH rigidity",
    url=_URL_CHSH,
    quote="ω*_CHSH(S) ≤ cos²(π/8) = 1/2 + 1/(2√2)",
)
_DELFT = Source(
    cite=f"{_CITE_DELFT}, caption of fig. 4",
    url=_URL_DELFT,
    quote="Here I := 8(k/n − 1/2), with k the number of times (−1)^(a·b) x · y = 1. … In our experiment we find "
    "k = 196, resulting in a rejection of the null-hypothesis with a p-value ≤ 0.039.",
)
_TRIALS = Source(
    cite=f"{_CITE_DELFT}, abstract",
    url=_URL_DELFT,
    quote="We perform 245 trials testing the CHSH-Bell inequality S ≤ 2 and find S = 2.42 ± 0.20. A null hypothesis "
    "test yields a probability of p = 0.039 that a local-realist model for space-like separated sites produces data "
    "with a violation at least as large as observed, even when allowing for memory in the devices.",
)
_NOISE = Source(
    cite="A. Acín, N. Gisin, B. Toner, “Grothendieck's constant and local models for noisy entangled quantum states”, "
    "Phys. Rev. A 73 (2006) 062105",
    url="https://arxiv.org/abs/quant-ph/0606138",
    quote="It is known that Werner states are separable iff p ≤ 1/3 … and violate the CHSH inequality for p > 1/√2",
)
_SILENT = Source(
    cite="Wikipedia, “No-communication theorem”, §Informal overview",
    url="https://en.wikipedia.org/wiki/No-communication_theorem",
    quote="The question is: is there any action that Alice can perform on A that would be detectable by Bob making an "
    "observation of B? The theorem replies 'no'.",
)

#: The pair as noisy as Delft's S of 2.42 makes it, 2.42/(2√2), and the seed whose first 245 rounds win 196.
_DELFT_PURITY = 0.856
_DELFT_SEED = 1935
_THRESHOLD = 1 / math.sqrt(2)


def _setting(partners: str, purity: float, right_star_deg: float = -22.5) -> dict[str, float | str]:
    return {
        "partners": partners,
        "plan": "HHHH",
        "left_circle_deg": 0.0,
        "left_star_deg": 45.0,
        "right_circle_deg": 22.5,
        "right_star_deg": right_star_deg,
        "purity": purity,
        "rounds": 0,
    }


def _pair(purity: float = 1.0, right_star_deg: float = -22.5) -> engine.EntangledFigures:
    return engine.figures(engine.Game(partners="pair", purity=purity, right_star_deg=right_star_deg))


def _delft() -> float:
    game = engine.Game(partners="pair", purity=_DELFT_PURITY)
    counted = engine.tally(game, _DELFT_SEED, engine.DELFT_ROUNDS)
    return engine.luck(sum(counted.won), engine.DELFT_ROUNDS)


CASES: tuple[Case, ...] = (
    Case(
        key="plan",
        unit="",
        expected=lambda: 3 / 4,
        measured=lambda: max(engine.figures(engine.Game(plan=plan)).win for plan in engine.PLANS),
        tolerance=1e-9,
        sources=(_CLASSICAL, _MIXED),
        setting=_setting("plan", 1.0),
    ),
    Case(
        key="pair",
        unit="",
        expected=lambda: math.cos(math.pi / 8) ** 2,
        measured=lambda: _pair().win,
        tolerance=1e-9,
        sources=(_QUANTUM, _ANGLES),
        setting=_setting("pair", 1.0),
    ),
    Case(
        key="sum",
        unit="",
        expected=lambda: 2 * math.sqrt(2),
        measured=lambda: _pair().s,
        tolerance=1e-9,
        sources=(_SUM, _BIAS),
        setting=_setting("pair", 1.0),
    ),
    Case(
        key="delft",
        unit="",
        expected=lambda: 0.039,
        measured=_delft,
        # Half of the printed 0.039's last digit is 1.3 % of it.
        tolerance=0.013,
        sources=(_TRIALS, _DELFT),
        setting=_setting("pair", _DELFT_PURITY) | {"rounds": engine.DELFT_ROUNDS, "seed": _DELFT_SEED},
    ),
    Case(
        key="noise",
        unit="",
        expected=lambda: 3 / 4,
        measured=lambda: _pair(_THRESHOLD).win,
        tolerance=1e-9,
        sources=(_NOISE,),
        setting=_setting("pair", _THRESHOLD),
    ),
    Case(
        key="silent",
        unit="",
        expected=lambda: 1 / 2,
        measured=lambda: _pair(right_star_deg=70.0).left_heads,
        tolerance=1e-9,
        sources=(_SILENT, _QUANTUM),
        setting=_setting("pair", 1.0, right_star_deg=70.0),
        derived=True,
    ),
)
