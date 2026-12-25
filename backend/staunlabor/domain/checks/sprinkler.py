"""The sprinkler in reverse, checked: how much lower the pressure is in a sucking tube, against Jenkins; the push of the
jets on arms at rest, against Euler's turbine equation; the steady turning while it blows, the jerk's start and the least
flow that turns the sucking sprinkler, each against the balance worked by hand; and how much slower it turns backwards,
against the measurement of 2024.

That last case is a fit, not a prediction: the inner jets' offset is chosen so that the page's sprinkler gives the measured
ratio, and the case's words say so.

Read on 2026-12-25: Jenkins' two papers (arXiv), the abstract of Wang et al. (PubMed's, through Europe PMC), New York
University's release (ScienceDaily), Physics World's and the American Physical Society's reports, Wikipedia's articles.
**Not read:** the text of Wang et al. itself (the publisher checks for robots), so no size, flow or speed of theirs stands
here. The expected values are the sources' formulas worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import reverse_sprinkler as engine

_CANCEL = Source(
    cite="A. Jenkins, “Sprinkler Head Revisited: Momentum, Forces, and Flows in Machian Propulsion”, Eur. J. Phys. 32, "
    "1213 (2011), arXiv:0908.3190, § V (its eq. 10: P0 − PP = ρvP²)",
    url="https://arxiv.org/abs/0908.3190",
    quote="It also follows from Eq. 10 that, in the steady state, there is no net horizontal force on the tube wall, "
    "because the force associated with the pressure difference on either side of the wall, A(PP − P0), is cancelled by "
    "the rate AρvP2 at which the flow is transferring momentum to the wall as it impinges on it.",
)
_START = Source(
    cite="A. Jenkins, “Sprinkler Head Revisited”, Eur. J. Phys. 32, 1213 (2011), arXiv:0908.3190, § II",
    url="https://arxiv.org/abs/0908.3190",
    quote="As the pump is turned on and the flow of water is established, the water in the tank begins to acquire angular "
    "momentum, and the sprinkler must therefore experience a corresponding torque in the opposite direction, which makes "
    "it accelerate towards the incoming fluid.",
)
_EULER = Source(
    cite="Wikipedia, “Euler's pump and turbine equation”, § Conservation of angular momentum "
    "(eq. 1.13: ρQ(c2u·r2 − c1u·r1) = M + Mτ)",
    url="https://en.wikipedia.org/wiki/Euler%27s_pump_and_turbine_equation",
    quote="Accordingly, the change of the angular momentum is equal to the sum of the external moments.",
)
_DRAG = Source(
    cite="Wikipedia, “Drag coefficient”, table (wires and cables: 1.0–1.3)",
    url="https://en.wikipedia.org/wiki/Drag_coefficient",
    quote="1.0–1.3",
)
_SLOWER = Source(
    cite="New York University, news release of January 2024, at ScienceDaily",
    url="https://www.sciencedaily.com/releases/2024/01/240129122359.htm",
    quote="The results showed that a reverse sprinkler rotates much more slowly than does a conventional one -- about 50 "
    "times slower -- but the mechanisms are fundamentally similar.",
)
_FLUX = Source(
    cite="K. Wang, B. Sprinkle, M. Zuo, L. Ristroph, “Centrifugal Flows Drive Reverse Rotation of Feynman's Sprinkler”, "
    "Phys. Rev. Lett. 132, 044003 (2024), abstract",
    url="https://doi.org/10.1103/PhysRevLett.132.044003",
    quote="Flow measurements reveal a rocketlike mechanism shared by the reverse and forward modes that involves angular "
    "momentum flux, whose subtle manifestation in the reverse case stems from centrifugal effects for flows in curved "
    "conduits.",
)

#: The numbers, written out again by hand: the water, the tube, the page's sprinkler.
_RHO = 1000.0
_ARM = 0.10
_TIP = 0.03
_BORE = math.pi * 0.004**2
_OUTER = math.pi * 0.005**2
_FLOW = 100e-6
_SPEED = _FLOW / (2 * _BORE)
_FRICTION = 1e-6
_OFFSET = 0.031e-3

_BLOW = engine.Run()
_SUCK = engine.Run(mode="suck")


def _expected_blow() -> float:
    """k·ω² + ρQ(R² + l²)·ω = ρQwR − friction, solved for ω."""
    k = _RHO * 1.15 * 0.010 * _ARM**4 / 4
    b = _RHO * _FLOW * (_ARM**2 + _TIP**2)
    c = _RHO * _FLOW * _SPEED * _ARM - _FRICTION
    return (-b + math.sqrt(b * b + 4 * k * c)) / (2 * k) * 60 / (2 * math.pi)


def _expected_start() -> float:
    """What the tips' water gains the arms lose: ρRlQ over the moment of inertia of tubes, water and displaced water."""
    tube = 1180 * (_OUTER - _BORE) + _RHO * _BORE
    inertia = 2 * ((tube + _RHO * _OUTER) * _ARM**3 / 3 + tube * (_ARM**2 * _TIP + _TIP**3 / 3))
    return _RHO * _ARM * _TIP * _FLOW / inertia * 60 / (2 * math.pi)


def _setting(run: engine.Run) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "mode": run.mode,
        "flow_ml_s": run.flow_ml_s,
        "arm_m": run.arm_m,
        "friction_unm": run.friction_unm,
        "offset_mm": run.offset_mm,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="suction",
        unit="Pa",
        # 50 mL/s through 0.5027 cm² is 0.995 m/s; 1000 · 0.995² = 989 Pa.
        expected=lambda: _RHO * _SPEED**2,
        measured=lambda: engine.figures(_SUCK).suction_pa,
        # The same formula by another hand: only the last bits may differ. So below, but for the measured ratio.
        tolerance=1e-9,
        sources=(_CANCEL,),
        setting=_setting(_SUCK),
    ),
    Case(
        key="jets",
        unit="µN·m",
        # 0.1 kg/s · 0.995 m/s · 0.1 m = 9947 µN·m.
        expected=lambda: 1e6 * _RHO * _FLOW * _SPEED * _ARM,
        measured=lambda: engine.figures(_BLOW).jets_unm,
        tolerance=1e-9,
        sources=(_EULER,),
        setting=_setting(_BLOW),
    ),
    Case(
        key="blowing",
        unit="1/min",
        expected=_expected_blow,
        measured=lambda: engine.figures(_BLOW).blow_rpm,
        tolerance=1e-9,
        sources=(_EULER, _DRAG),
        derived=True,
        setting=_setting(_BLOW),
    ),
    Case(
        key="start",
        unit="1/min",
        expected=_expected_start,
        measured=lambda: engine.figures(_SUCK).start_rpm,
        tolerance=1e-9,
        sources=(_START,),
        derived=True,
        setting=_setting(_SUCK),
    ),
    Case(
        key="slower",
        unit="",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_SUCK).slower or 0.0,
        # Fitted with an offset of whole micrometres to a source that says "about".
        tolerance=0.02,
        sources=(_SLOWER, _FLUX),
        setting=_setting(_SUCK),
    ),
    Case(
        key="least",
        unit="mL/s",
        # ρQ²e/(2A) = friction, solved for Q.
        expected=lambda: 1e6 * math.sqrt(_FRICTION * 2 * _BORE / (_RHO * _OFFSET)),
        measured=lambda: engine.figures(_SUCK).least_ml_s or 0.0,
        tolerance=1e-9,
        sources=(_FLUX,),
        derived=True,
        setting=_setting(_SUCK),
    ),
)
