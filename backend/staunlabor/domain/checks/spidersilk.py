"""The web that swallows an impact, checked: the silk's strength in Cranford's supplement, the work it takes to break in Agnarsson's review of
spider silks and an impact's energy in Harmer's simulations (sourced); how far the thread gives, how fast the insect comes back and how many
pulls a rubber-like thread would need (derived).

The toughness is held to a rounded "∼150" for spider draglines as such, not for this one: 15 %. No source reckons just this catch.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import orb_web as engine

_CURVE = Source(
    cite="S. W. Cranford, A. Tarakanova, N. M. Pugno, M. J. Buehler, “Nonlinear material behaviour of spider silk yields robust webs”, "
    "Nature 482, 72 (2012), Supplementary Information, tables S2 and S4",
    url="https://doi.org/10.1038/nature10739",
    quote="Empirically parameterized dragline (radial) silk (Model C) … Initial stiffness, E1 (empirical, ref.1) 10,000 MPa … Yield "
    "strain, εy (empirical, ref.1) 0.02 … Ultimate (breaking) strain, εb (empirical, ref.1) 0.27 … Radial thread diameter 3.93 μm … "
    "1200 MPa",
)
_TOUGH = Source(
    cite="I. Agnarsson, M. Kuntner, T. A. Blackledge, “Bioprospecting Finds the Toughest Biological Material”, PLoS ONE 5, e11234 (2010)",
    url="https://doi.org/10.1371/journal.pone.0011234",
    quote="Spider dragline silk is already deservedly renowned for its high toughness of ∼150 MJm∧-3, which outperforms both steel and Kevlar",
)
_IMPACT = Source(
    cite="A. M. T. Harmer, P. D. Clausen, S. Wroe, J. S. Madin, “Large orb-webs adapted to maximise total biomass not rare, large prey”, "
    "Scientific Reports 5, 14121 (2015), Methods",
    url="https://doi.org/10.1038/srep14121",
    quote="An initial velocity of 2 m s−1 was applied to the mass. Prey impacts were simulated across masses from 50–750 mg (in 100 mg "
    "increments), corresponding to kinetic energies of 100–1500 μJ",
)
_RADIAL = Source(
    cite="A. M. T. Harmer et al., Scientific Reports 5, 14121 (2015), Results",
    url="https://doi.org/10.1038/srep14121",
    quote="As radials absorb the majority of prey energy, the longer radial threads in larger webs account for increases in the amount of "
    "kinetic energy that can be absorbed compared to smaller webs.",
)
_DAMPING = Source(
    cite="A. T. Sensenig, K. A. Lorentz, S. P. Kelly, T. A. Blackledge, “Spider orb webs rely on radial threads to absorb prey kinetic "
    "energy”, J. R. Soc. Interface 9, 1880 (2012)",
    url="https://doi.org/10.1098/rsif.2011.0851",
    quote="we used a damping capacity of 0.5 for all webs to reconstruct energy dissipation",
)
_RUBBER = Source(
    cite="A. T. Sensenig et al., J. R. Soc. Interface 9, 1880 (2012), Introduction",
    url="https://doi.org/10.1098/rsif.2011.0851",
    quote="like rubber or mammalian hamstring that lose less than 5 per cent of energy in a cycle",
)

_START = engine.Setup()
_HEAVY = engine.Setup(mass_mg=750.0)
_RUBBERY = engine.Setup(loss_pct=5.0)


def _reach_by_steps() -> float:
    """The insect's way out from the pull alone: ``v·dv = −(F/m)·dy`` in small steps, the curve written out anew."""
    half, area, taut = 0.183 / 2, math.pi / 4 * 3.93e-6**2, 0.33e-3 / (math.pi / 4 * 3.93e-6**2) / 1e10
    foot = 199.0
    knee = math.exp(43.1 * 0.15) + 1000 * 0.15 + foot

    def pull(y: float) -> float:
        strain = (1 + taut) * math.hypot(half, y) / half - 1
        past = strain - 0.02
        if past < 0:
            stress = 1e4 * strain
        else:
            stress = math.exp(43.1 * past) + 1000 * past + foot if past < 0.15 else 2087.4 * (past - 0.15) + knee
        return 2 * area * 1e6 * stress * y / math.hypot(half, y)

    y, left, step = 0.0, 91e-6 * 2.0**2 / 2, 1e-5
    while True:
        work = pull(y + step / 2) * step
        if work >= left:
            return y + step * left / work
        y, left = y + step, left - work


CASES: tuple[Case, ...] = (
    Case(
        key="strength",
        unit="MPa",
        expected=lambda: 1200.0,
        measured=lambda: engine.stress_mpa(engine.BREAK),
        tolerance=1e-4,
        sources=(_CURVE,),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="toughness",
        unit="MJ/m³",
        expected=lambda: 150.0,
        measured=lambda: engine.work_mj_m3(engine.BREAK),
        tolerance=0.15,
        sources=(_TOUGH, _CURVE),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="impact",
        unit="µJ",
        expected=lambda: 1500.0,
        measured=lambda: engine.figures(engine.flight(_HEAVY)).energy_uj,
        tolerance=1e-9,
        sources=(_IMPACT,),
        setting=dict(asdict(_HEAVY)),
    ),
    Case(
        key="reach",
        unit="m",
        expected=_reach_by_steps,
        measured=lambda: engine.figures(engine.flight(_START)).reach_m,
        tolerance=1e-6,
        sources=(_CURVE, _RADIAL),
        setting=dict(asdict(_START)),
        derived=True,
    ),
    Case(
        key="back",
        unit="m/s",
        expected=lambda: 2.0 * math.sqrt(0.5),
        measured=lambda: engine.figures(engine.flight(_START)).after_m_s,
        tolerance=1e-9,
        sources=(_DAMPING,),
        setting=dict(asdict(_START)),
        derived=True,
    ),
    Case(
        key="rubber",
        unit="",
        expected=lambda: math.ceil(math.log(0.01) / math.log(0.95)),
        measured=lambda: engine.figures(engine.flight(_RUBBERY)).pulls,
        tolerance=1e-9,
        sources=(_RUBBER,),
        setting=dict(asdict(_RUBBERY)),
        derived=True,
    ),
)
