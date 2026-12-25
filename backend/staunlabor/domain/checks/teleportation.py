"""Sent, not copied, checked: each of the four results comes once in four times, and after
the call the state that arrives is the one sent (Wikipedia's account of Bennett et al.'s
protocol); without the call half of the atoms answer the same (derived); half a pair and
half noise still carry the state with Barrett's 3/4; a third of a pair carries it no
better than measuring and phoning would, 2/3 (derived); and the least time of a call over
the 1400 km to the satellite (derived).

The expected values are written out from the sources; what is measured is the engine's
:func:`figures`, which works them out from the three atoms' state and to which the page's
port is held.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quantum_teleportation as engine

_URL = "https://en.wikipedia.org/wiki/Quantum_teleportation"
_URL_BARRETT = "https://arxiv.org/abs/quant-ph/0103105"

_QUARTER = Source(
    cite="Wikipedia, “Quantum teleportation”, §Formal presentation",
    url=_URL,
    quote="The result of Alice's (local) measurement is a collection of two classical bits (00, 01, 10 or 11) related "
    "to one of the following four states (with equal probability of 1/4)",
)
_ARRIVES = Source(
    cite="Wikipedia, “Quantum teleportation”, §Protocol",
    url=_URL,
    quote="The Bell state qubit at location B is then modified in one of three ways, or not at all, which results in a "
    "qubit identical to |ϕ⟩, the state of the qubit that was chosen for teleportation.",
)
_TURNS = Source(
    cite="Wikipedia, “Quantum teleportation”, §Formal presentation",
    url=_URL,
    quote="The above-mentioned three gates correspond to rotations of π radians (180°) about appropriate axes (X, Y "
    "and Z) in the Bloch sphere picture of a qubit.",
)
_HALF = Source(
    cite="J. Barrett, “Implications of teleportation for nonlocality”, Phys. Rev. A 64 (2001) 042305, abstract",
    url=_URL_BARRETT,
    quote="We also investigate teleportation using `Werner states' of the form x P + (1-x) I/4, where P is the "
    "projector corresponding to a singlet state and I is the identity. … Thus teleportation using this state does not "
    "involve nonlocality even though the fidelity achieved is 3/4 which is greater than the `classical limit' of 2/3.",
)
_LIMIT = Source(
    cite="Wikipedia, “Quantum teleportation”, §Certifying quantum teleportation",
    url=_URL,
    quote="When teleportation involves qubit states, the maximal classical average fidelity is 2/3.",
)
_BITS = Source(
    cite="Wikipedia, “Quantum teleportation”, §Protocol",
    url=_URL,
    quote="Using the classical channel, the two bits are sent from A to B. (This is the only potentially "
    "time-consuming step after step 1 since information transfer is limited by the speed of light.)",
)
_SATELLITE = Source(
    cite="J.-G. Ren et al., “Ground-to-satellite quantum teleportation”, Nature 549 (2017) 70, abstract",
    url="https://arxiv.org/abs/1707.00934",
    quote="we report the first quantum teleportation of independent single-photon qubits from a ground observatory to "
    "a low Earth orbit satellite - through an up-link channel - with a distance up to 1400 km.",
)
_LIGHT = Source(
    cite="NIST, CODATA value: speed of light in vacuum",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?c",
    quote="speed of light in vacuum … Numerical value 299 792 458 m s⁻¹ … Standard uncertainty (exact)",
)


def _setting(
    tilt_deg: float = 60.0,
    turn_deg: float = 40.0,
    purity: float = 1.0,
    distance_km: float = 143.0,
    phone: str = "call",
) -> dict[str, float | str]:
    return {
        "tilt_deg": tilt_deg,
        "turn_deg": turn_deg,
        "purity": purity,
        "distance_km": distance_km,
        "phone": phone,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="",
        expected=lambda: 1 / 4,
        measured=lambda: engine.figures(engine.Sending(tilt_deg=20.0, turn_deg=0.0)).outcomes[3].chance,
        tolerance=1e-9,
        sources=(_QUARTER,),
        setting=_setting(tilt_deg=20.0, turn_deg=0.0),
    ),
    Case(
        key="arrives",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Sending(tilt_deg=110.0, turn_deg=250.0)).fidelity,
        tolerance=1e-9,
        sources=(_ARRIVES, _TURNS),
        setting=_setting(tilt_deg=110.0, turn_deg=250.0),
    ),
    Case(
        key="silent",
        unit="",
        expected=lambda: 1 / 2,
        measured=lambda: engine.figures(engine.Sending(phone="silent")).fidelity,
        tolerance=1e-9,
        sources=(_QUARTER, _TURNS),
        setting=_setting(phone="silent"),
        derived=True,
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 3 / 4,
        measured=lambda: engine.figures(engine.Sending(purity=0.5)).fidelity,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting(purity=0.5),
    ),
    Case(
        key="limit",
        unit="",
        expected=lambda: 2 / 3,
        measured=lambda: engine.figures(engine.Sending(purity=1 / 3)).fidelity,
        tolerance=1e-9,
        sources=(_LIMIT, _HALF),
        setting=_setting(purity=1 / 3),
        derived=True,
    ),
    Case(
        key="light",
        unit="ms",
        expected=lambda: 1_400_000 / 299_792_458 * 1000,
        measured=lambda: engine.figures(engine.Sending(distance_km=1400.0)).call_ms,
        tolerance=1e-9,
        sources=(_BITS, _SATELLITE, _LIGHT),
        setting=_setting(distance_km=1400.0),
        derived=True,
    ),
)
