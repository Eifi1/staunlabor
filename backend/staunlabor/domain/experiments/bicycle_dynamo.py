"""Light from the wheel: a bicycle's hub dynamo, its lamp, and why twice the speed is not twice the voltage.

The exhibit is a dynamo built into the front hub. Magnets run round a coil that stands still; the faster they pass, the
higher the voltage they induce, but also the faster it alternates, and the coil's own inductance opposes a quick current
the more. Both grow in step, so the current runs into a limit and with it the voltage at the lamp.

**The circuit** is Wullkopf's, as W. Schmidt gives it ("Aufbau und Wirkungsweise von Fahrradlichtmaschinen",
Fahrradzukunft 1, 2006): a sine source whose voltage and frequency go with the speed, in series with the coil's
inductance and its copper; with Müller-Skrypski's resistance across it for what the iron loses. **The numbers** are
M. Magdowski's, fitted to his own measurements of a Novatec EDH-1 hub (6 V, 3 W, 28 poles) in a wheel of 0.318 m
radius ("Modellierung eines Nabendynamos", University of Magdeburg, 2006/07): 0.0861 V·s, 107.6 mH, 76.581 Ω, 7.3633 Ω.

**The steady alternating current** (:func:`figures`): ``I = U_q/√(R² + X²)`` with ``X = ω·L`` and ``R`` the iron's
resistance beside copper and lamp in series. For a high speed ``I → k/L``, whatever the speed. What the rider gives is
``I²·R``, the heat in copper, iron and lamp; the inductance takes nothing on the average.

Left out: the voltage is no pure sine; bearings; iron losses that grow faster with the speed than the circuit's; a
filament whose resistance rises as it heats; lamps with electronics. With the lamp switched off the circuit's iron would
take 10 W at 30 km/h, where good hubs were measured at 1 W, so the page gives no loss for that case.
With the light on it brakes rather too much as well: good hubs passed 60 to 70 % on to 24 Ω at 30 km/h, the circuit 54 %. All voltages and currents are root mean squares.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Magdowski's fit: the source's volts per rad/s, the coil's inductance, the iron's and the copper's resistance.
SOURCE_VS = 0.0861
COIL_MH = 107.6
IRON_OHM = 76.581
COPPER_OHM = 7.3633
#: The hub's poles, the wheel's radius.
POLES = 28
RADIUS_M = 0.318

#: What the page's sliders span.
SPEEDS_KM_H = (0.0, 50.0)
LOADS_OHM = (0.0, 60.0)
COILS_MH = (0.0, 200.0)


@dataclass(frozen=True)
class Ride:
    speed_km_h: float = 15.0
    #: Head and rear lamp together: 6 V and 0.5 A.
    load_ohm: float = 12.0
    coil_mh: float = COIL_MH

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the speed, km/h,", self.speed_km_h, SPEEDS_KM_H),
            ("the lamps' resistance, ohms,", self.load_ohm, LOADS_OHM),
            ("the coil's inductance, mH,", self.coil_mh, COILS_MH),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class DynamoFigures:
    #: How often the voltage alternates; the source's voltage; the coil's reactance.
    hz: float
    source_v: float
    reactance_ohm: float
    #: The whole circuit's opposition and the current through the coil.
    impedance_ohm: float
    coil_a: float
    lamp_v: float
    lamp_a: float
    lamp_w: float
    #: The lamp's voltage at any speed however high; none without inductance.
    limit_v: float | None
    #: The lamp's voltage if the coil had no inductance; the terminals' with no lamp.
    bare_v: float
    open_v: float
    #: What the wheel gives, and what of it copper and iron take.
    taken_w: float
    copper_w: float
    iron_w: float
    #: The lamp's share of it.
    share: float
    #: The brake at the tyre and its torque about the axle.
    brake_n: float
    torque_nm: float


def figures(ride: Ride) -> DynamoFigures:
    """Everything the page shows of one steady ride."""
    speed = ride.speed_km_h / 3.6
    coil = ride.coil_mh / 1000
    omega = speed / RADIUS_M * POLES / 2
    source = SOURCE_VS * omega
    reactance = omega * coil
    behind = COPPER_OHM + ride.load_ohm
    # The iron beside copper and lamp in series.
    resistance = IRON_OHM * behind / (IRON_OHM + behind)
    impedance = math.hypot(resistance, reactance)
    current = source / impedance
    inner = current * resistance
    lamp_a = inner / behind
    taken = current * current * resistance
    # The lamp's part of the voltage across the iron.
    lamp_part = ride.load_ohm / behind
    return DynamoFigures(
        hz=omega / (2 * math.pi),
        source_v=source,
        reactance_ohm=reactance,
        impedance_ohm=impedance,
        coil_a=current,
        lamp_v=lamp_a * ride.load_ohm,
        lamp_a=lamp_a,
        lamp_w=lamp_a * lamp_a * ride.load_ohm,
        limit_v=SOURCE_VS / coil * resistance * lamp_part if coil > 0 else None,
        bare_v=source * lamp_part,
        open_v=source * IRON_OHM / math.hypot(IRON_OHM, reactance),
        taken_w=taken,
        copper_w=lamp_a * lamp_a * COPPER_OHM,
        iron_w=inner * inner / IRON_OHM,
        share=lamp_part * IRON_OHM / (IRON_OHM + behind),
        brake_n=taken / speed if speed > 0 else 0.0,
        torque_nm=taken / speed * RADIUS_M if speed > 0 else 0.0,
    )
