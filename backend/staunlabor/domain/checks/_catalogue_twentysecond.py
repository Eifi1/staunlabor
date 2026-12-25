"""The check cases of the twenty-second series, merged into ``CASES`` in ``_catalogue``;
that file and ``_catalogue_latest`` are near the size limit: a new exhibit adds its
import and its line here, not there.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case

# The twenty-second series' cases: `from staunlabor.domain.checks import <id>`, a line each.
from staunlabor.domain.checks import attentionblink
from staunlabor.domain.checks import bakingpowder
from staunlabor.domain.checks import beerfoam
from staunlabor.domain.checks import cicadas
from staunlabor.domain.checks import clothesline
from staunlabor.domain.checks import coastline
from staunlabor.domain.checks import coffeering
from staunlabor.domain.checks import condensing
from staunlabor.domain.checks import cosmicglow
from staunlabor.domain.checks import crowding
from staunlabor.domain.checks import cupphone
from staunlabor.domain.checks import cyclotron
from staunlabor.domain.checks import decaf
from staunlabor.domain.checks import diamond
from staunlabor.domain.checks import dizzy
from staunlabor.domain.checks import doorbell
from staunlabor.domain.checks import drake
from staunlabor.domain.checks import driftillusion
from staunlabor.domain.checks import easter
from staunlabor.domain.checks import ecg
from staunlabor.domain.checks import echosounder
from staunlabor.domain.checks import eggspin
from staunlabor.domain.checks import electroplating
from staunlabor.domain.checks import flag
from staunlabor.domain.checks import flashmemory
from staunlabor.domain.checks import forgetting
from staunlabor.domain.checks import followinggaze
from staunlabor.domain.checks import fpu
from staunlabor.domain.checks import frets
from staunlabor.domain.checks import fuse
from staunlabor.domain.checks import gasspeeds
from staunlabor.domain.checks import gasthermometer
from staunlabor.domain.checks import glancecount
from staunlabor.domain.checks import glassbreak
from staunlabor.domain.checks import golfswing
from staunlabor.domain.checks import gravitytunnel
from staunlabor.domain.checks import gyrocar
from staunlabor.domain.checks import hammerthrow
from staunlabor.domain.checks import handwarmer
from staunlabor.domain.checks import harddisk
from staunlabor.domain.checks import hearingage
from staunlabor.domain.checks import heavywater
from staunlabor.domain.checks import highjump
from staunlabor.domain.checks import hundredprisoners
from staunlabor.domain.checks import hurricane
from staunlabor.domain.checks import indigo
from staunlabor.domain.checks import iodineclock
from staunlabor.domain.checks import juggling
from staunlabor.domain.checks import kettlesong
from staunlabor.domain.checks import kettlewhistle
from staunlabor.domain.checks import krakatoa
from staunlabor.domain.checks import lottery
from staunlabor.domain.checks import microphone
from staunlabor.domain.checks import mirrorswap
from staunlabor.domain.checks import moonillusion
from staunlabor.domain.checks import moonmirror
from staunlabor.domain.checks import moonresonance
from staunlabor.domain.checks import moseley
from staunlabor.domain.checks import motionsilence
from staunlabor.domain.checks import neutronstar
from staunlabor.domain.checks import oberth
from staunlabor.domain.checks import overtonesing
from staunlabor.domain.checks import peltier
from staunlabor.domain.checks import perihelion
from staunlabor.domain.checks import pitchfinder
from staunlabor.domain.checks import pointwalker
from staunlabor.domain.checks import precedence
from staunlabor.domain.checks import quantumzeno
from staunlabor.domain.checks import railwheel
from staunlabor.domain.checks import routefinder
from staunlabor.domain.checks import rulerbuzz
from staunlabor.domain.checks import shipwake
from staunlabor.domain.checks import simpson
from staunlabor.domain.checks import sofa
from staunlabor.domain.checks import soliton
from staunlabor.domain.checks import spinhabitat
from staunlabor.domain.checks import sprinkler
from staunlabor.domain.checks import staircaseswitch
from staunlabor.domain.checks import starcover
from staunlabor.domain.checks import steppermotor
from staunlabor.domain.checks import stepvoltage
from staunlabor.domain.checks import stethoscope
from staunlabor.domain.checks import superball
from staunlabor.domain.checks import supercapacitor
from staunlabor.domain.checks import supercooling
from staunlabor.domain.checks import threephase
from staunlabor.domain.checks import trampoline
from staunlabor.domain.checks import troxler
from staunlabor.domain.checks import trumpet
from staunlabor.domain.checks import tubelight
from staunlabor.domain.checks import twelvecoins
from staunlabor.domain.checks import twostreams
from staunlabor.domain.checks import ventriloquist
from staunlabor.domain.checks import watchbalance
from staunlabor.domain.checks import wavepower
from staunlabor.domain.checks import welding
from staunlabor.domain.checks import whichthread
from staunlabor.domain.checks import wifihole
from staunlabor.domain.checks import zeeman
from staunlabor.domain.checks import zeroknowledge

TWENTYSECOND_CASES: dict[str, tuple[Case, ...]] = {
    # The twenty-second series.
    "railwheel": railwheel.CASES,
    "followinggaze": followinggaze.CASES,
    "sprinkler": sprinkler.CASES,
    "steppermotor": steppermotor.CASES,
    "hurricane": hurricane.CASES,
    "golfswing": golfswing.CASES,
    "gyrocar": gyrocar.CASES,
    "hammerthrow": hammerthrow.CASES,
    "spinhabitat": spinhabitat.CASES,
    "gravitytunnel": gravitytunnel.CASES,
    "dizzy": dizzy.CASES,
    "superball": superball.CASES,
    "wifihole": wifihole.CASES,
    "troxler": troxler.CASES,
    "driftillusion": driftillusion.CASES,
    "eggspin": eggspin.CASES,
    "moonillusion": moonillusion.CASES,
    "perihelion": perihelion.CASES,
    "attentionblink": attentionblink.CASES,
    "ventriloquist": ventriloquist.CASES,
    "twostreams": twostreams.CASES,
    "pointwalker": pointwalker.CASES,
    "crowding": crowding.CASES,
    "cyclotron": cyclotron.CASES,
    "motionsilence": motionsilence.CASES,
    "forgetting": forgetting.CASES,
    "fuse": fuse.CASES,
    "peltier": peltier.CASES,
    "kettlesong": kettlesong.CASES,
    "hearingage": hearingage.CASES,
    "harddisk": harddisk.CASES,
    "glancecount": glancecount.CASES,
    "precedence": precedence.CASES,
    "staircaseswitch": staircaseswitch.CASES,
    "threephase": threephase.CASES,
    "electroplating": electroplating.CASES,
    "tubelight": tubelight.CASES,
    "stepvoltage": stepvoltage.CASES,
    "supercapacitor": supercapacitor.CASES,
    "microphone": microphone.CASES,
    "flashmemory": flashmemory.CASES,
    "ecg": ecg.CASES,
    "doorbell": doorbell.CASES,
    "kettlewhistle": kettlewhistle.CASES,
    "welding": welding.CASES,
    "frets": frets.CASES,
    "echosounder": echosounder.CASES,
    "stethoscope": stethoscope.CASES,
    "overtonesing": overtonesing.CASES,
    "trumpet": trumpet.CASES,
    "trampoline": trampoline.CASES,
    "pitchfinder": pitchfinder.CASES,
    "cupphone": cupphone.CASES,
    "gasspeeds": gasspeeds.CASES,
    "gasthermometer": gasthermometer.CASES,
    "glassbreak": glassbreak.CASES,
    "drake": drake.CASES,
    "rulerbuzz": rulerbuzz.CASES,
    "wavepower": wavepower.CASES,
    "starcover": starcover.CASES,
    "oberth": oberth.CASES,
    "cosmicglow": cosmicglow.CASES,
    "krakatoa": krakatoa.CASES,
    "moonresonance": moonresonance.CASES,
    "moonmirror": moonmirror.CASES,
    "easter": easter.CASES,
    "flag": flag.CASES,
    "watchbalance": watchbalance.CASES,
    "neutronstar": neutronstar.CASES,
    "moseley": moseley.CASES,
    "fpu": fpu.CASES,
    "soliton": soliton.CASES,
    "zeeman": zeeman.CASES,
    "cicadas": cicadas.CASES,
    "hundredprisoners": hundredprisoners.CASES,
    "diamond": diamond.CASES,
    "quantumzeno": quantumzeno.CASES,
    "routefinder": routefinder.CASES,
    "bakingpowder": bakingpowder.CASES,
    "iodineclock": iodineclock.CASES,
    "coastline": coastline.CASES,
    "coffeering": coffeering.CASES,
    "heavywater": heavywater.CASES,
    "beerfoam": beerfoam.CASES,
    "indigo": indigo.CASES,
    "handwarmer": handwarmer.CASES,
    "condensing": condensing.CASES,
    "juggling": juggling.CASES,
    "supercooling": supercooling.CASES,
    "whichthread": whichthread.CASES,
    "highjump": highjump.CASES,
    "decaf": decaf.CASES,
    "clothesline": clothesline.CASES,
    "lottery": lottery.CASES,
    "simpson": simpson.CASES,
    "zeroknowledge": zeroknowledge.CASES,
    "twelvecoins": twelvecoins.CASES,
    "sofa": sofa.CASES,
    "mirrorswap": mirrorswap.CASES,
    "shipwake": shipwake.CASES,
}
