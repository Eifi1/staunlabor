"""The check cases of the twenty-third series' second hundred, merged into ``CASES`` in ``_catalogue``;
that file and ``_catalogue_latest`` are near the size limit: a new exhibit adds its
import and its line here, not there.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case

# The twenty-third series' second hundred's cases: `from staunlabor.domain.checks import <id>`, a line each.
from staunlabor.domain.checks import archimedes
from staunlabor.domain.checks import ashcloud
from staunlabor.domain.checks import atommilk
from staunlabor.domain.checks import autopilot
from staunlabor.domain.checks import ballbearing
from staunlabor.domain.checks import bandgap
from staunlabor.domain.checks import bankedcurve
from staunlabor.domain.checks import batterycar
from staunlabor.domain.checks import bicyclepump
from staunlabor.domain.checks import binarycards
from staunlabor.domain.checks import blockchain
from staunlabor.domain.checks import boltstretch
from staunlabor.domain.checks import bonfire
from staunlabor.domain.checks import butterflyeffect
from staunlabor.domain.checks import cablereel
from staunlabor.domain.checks import clingballoon
from staunlabor.domain.checks import creakingdoor
from staunlabor.domain.checks import crust
from staunlabor.domain.checks import deathspiral
from staunlabor.domain.checks import discusthrow
from staunlabor.domain.checks import distantthunder
from staunlabor.domain.checks import doorhandle
from staunlabor.domain.checks import dough
from staunlabor.domain.checks import drawers
from staunlabor.domain.checks import doorcloser
from staunlabor.domain.checks import doorviewer
from staunlabor.domain.checks import dustcyclone
from staunlabor.domain.checks import earbones
from staunlabor.domain.checks import earpop
from staunlabor.domain.checks import edgedetect
from staunlabor.domain.checks import eggwhite
from staunlabor.domain.checks import escalator
from staunlabor.domain.checks import eulersolid
from staunlabor.domain.checks import fireworks
from staunlabor.domain.checks import firstnumber
from staunlabor.domain.checks import flettner
from staunlabor.domain.checks import flytrap
from staunlabor.domain.checks import friendsfriends
from staunlabor.domain.checks import gammaspec
from staunlabor.domain.checks import gaussgun
from staunlabor.domain.checks import glory
from staunlabor.domain.checks import groupwave
from staunlabor.domain.checks import halfmoon
from staunlabor.domain.checks import halo
from staunlabor.domain.checks import hammernail
from staunlabor.domain.checks import headon
from staunlabor.domain.checks import heavywall
from staunlabor.domain.checks import herdimmunity
from staunlabor.domain.checks import hibernate
from staunlabor.domain.checks import hiddenplanet
from staunlabor.domain.checks import horsecart
from staunlabor.domain.checks import hundredflood
from staunlabor.domain.checks import hydrogenline
from staunlabor.domain.checks import kidney
from staunlabor.domain.checks import kitefly
from staunlabor.domain.checks import knothold
from staunlabor.domain.checks import kochisland
from staunlabor.domain.checks import longjump
from staunlabor.domain.checks import lookback
from staunlabor.domain.checks import lotus
from staunlabor.domain.checks import lumens
from staunlabor.domain.checks import magicmug
from staunlabor.domain.checks import mandelbrot
from staunlabor.domain.checks import metaldetector
from staunlabor.domain.checks import mousefall
from staunlabor.domain.checks import noglare
from staunlabor.domain.checks import papertowel
from staunlabor.domain.checks import permafrost
from staunlabor.domain.checks import phonebooks
from staunlabor.domain.checks import picketfence
from staunlabor.domain.checks import pinhole
from staunlabor.domain.checks import plumbline
from staunlabor.domain.checks import polling
from staunlabor.domain.checks import rectifier
from staunlabor.domain.checks import riverstones
from staunlabor.domain.checks import robotarm
from staunlabor.domain.checks import rulercompass
from staunlabor.domain.checks import saturnrings
from staunlabor.domain.checks import sauerkraut
from staunlabor.domain.checks import screwthread
from staunlabor.domain.checks import smallvillages
from staunlabor.domain.checks import speedyvoice
from staunlabor.domain.checks import splittune
from staunlabor.domain.checks import spraycan
from staunlabor.domain.checks import stairclimb
from staunlabor.domain.checks import starcolour
from staunlabor.domain.checks import steamburn
from staunlabor.domain.checks import sugarcurve
from staunlabor.domain.checks import tapbeads
from staunlabor.domain.checks import threeflips
from staunlabor.domain.checks import turnedice
from staunlabor.domain.checks import twotasks
from staunlabor.domain.checks import upwardstem
from staunlabor.domain.checks import uraniumpellet
from staunlabor.domain.checks import warmrock
from staunlabor.domain.checks import warmcity
from staunlabor.domain.checks import weighinorbit
from staunlabor.domain.checks import wirelesscharge
from staunlabor.domain.checks import wordlist
from staunlabor.domain.checks import wordvectors

TWENTYTHIRD_B_CASES: dict[str, tuple[Case, ...]] = {
    # The twenty-third series.
    "bandgap": bandgap.CASES,
    "drawers": drawers.CASES,
    "screwthread": screwthread.CASES,
    "boltstretch": boltstretch.CASES,
    "stairclimb": stairclimb.CASES,
    "steamburn": steamburn.CASES,
    "halfmoon": halfmoon.CASES,
    "halo": halo.CASES,
    "glory": glory.CASES,
    "heavywall": heavywall.CASES,
    "warmrock": warmrock.CASES,
    "hibernate": hibernate.CASES,
    "rectifier": rectifier.CASES,
    "permafrost": permafrost.CASES,
    "knothold": knothold.CASES,
    "clingballoon": clingballoon.CASES,
    "weighinorbit": weighinorbit.CASES,
    "gaussgun": gaussgun.CASES,
    "gammaspec": gammaspec.CASES,
    "headon": headon.CASES,
    "flettner": flettner.CASES,
    "smallvillages": smallvillages.CASES,
    "friendsfriends": friendsfriends.CASES,
    "spraycan": spraycan.CASES,
    "magicmug": magicmug.CASES,
    "earpop": earpop.CASES,
    "splittune": splittune.CASES,
    "doorcloser": doorcloser.CASES,
    "dough": dough.CASES,
    "sauerkraut": sauerkraut.CASES,
    "doorviewer": doorviewer.CASES,
    "kochisland": kochisland.CASES,
    "eulersolid": eulersolid.CASES,
    "ballbearing": ballbearing.CASES,
    "papertowel": papertowel.CASES,
    "picketfence": picketfence.CASES,
    "hiddenplanet": hiddenplanet.CASES,
    "uraniumpellet": uraniumpellet.CASES,
    "blockchain": blockchain.CASES,
    "wordlist": wordlist.CASES,
    "wordvectors": wordvectors.CASES,
    "herdimmunity": herdimmunity.CASES,
    "warmcity": warmcity.CASES,
    "saturnrings": saturnrings.CASES,
    "discusthrow": discusthrow.CASES,
    "distantthunder": distantthunder.CASES,
    "longjump": longjump.CASES,
    "hydrogenline": hydrogenline.CASES,
    "kitefly": kitefly.CASES,
    "escalator": escalator.CASES,
    "bankedcurve": bankedcurve.CASES,
    "metaldetector": metaldetector.CASES,
    "edgedetect": edgedetect.CASES,
    "phonebooks": phonebooks.CASES,
    "flytrap": flytrap.CASES,
    "ashcloud": ashcloud.CASES,
    "lookback": lookback.CASES,
    "wirelesscharge": wirelesscharge.CASES,
    "archimedes": archimedes.CASES,
    "fireworks": fireworks.CASES,
    "groupwave": groupwave.CASES,
    "mousefall": mousefall.CASES,
    "hammernail": hammernail.CASES,
    "autopilot": autopilot.CASES,
    "sugarcurve": sugarcurve.CASES,
    "eggwhite": eggwhite.CASES,
    "robotarm": robotarm.CASES,
    "polling": polling.CASES,
    "hundredflood": hundredflood.CASES,
    "binarycards": binarycards.CASES,
    "batterycar": batterycar.CASES,
    "deathspiral": deathspiral.CASES,
    "firstnumber": firstnumber.CASES,
    "lotus": lotus.CASES,
    "butterflyeffect": butterflyeffect.CASES,
    "bicyclepump": bicyclepump.CASES,
    "mandelbrot": mandelbrot.CASES,
    "cablereel": cablereel.CASES,
    "upwardstem": upwardstem.CASES,
    "atommilk": atommilk.CASES,
    "pinhole": pinhole.CASES,
    "earbones": earbones.CASES,
    "lumens": lumens.CASES,
    "dustcyclone": dustcyclone.CASES,
    "plumbline": plumbline.CASES,
    "tapbeads": tapbeads.CASES,
    "threeflips": threeflips.CASES,
    "turnedice": turnedice.CASES,
    "twotasks": twotasks.CASES,
    "starcolour": starcolour.CASES,
    "rulercompass": rulercompass.CASES,
    "riverstones": riverstones.CASES,
    "noglare": noglare.CASES,
    "doorhandle": doorhandle.CASES,
    "horsecart": horsecart.CASES,
    "creakingdoor": creakingdoor.CASES,
    "kidney": kidney.CASES,
    "bonfire": bonfire.CASES,
    "speedyvoice": speedyvoice.CASES,
    "crust": crust.CASES,
}
