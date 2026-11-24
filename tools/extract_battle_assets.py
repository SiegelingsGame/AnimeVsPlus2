"""Extract the small subset of supplied artwork used by the game."""
from pathlib import Path
import json
import shutil
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(r"C:\Users\AlexTillman\.codex\codex-remote-attachments\01a20530-fca3-7a70-835c-87421aecaede\CEF41012-9A85-430D-A17F-C579FDAAB32F")
DEST = ROOT / "assets" / "battle-vfx"
NAMES = {
    "Hit_Spark_Small", "Hit_Spark_Medium", "Hit_Heavy", "Hit_Critical",
    "Hit_Block", "Fire_Impact", "Ice_Impact", "Fire_MuzzleShockwave",
    "Explosion_Small", "Explosion_Electric", "Arcane_Impact",
    "Poison_Splash", "Heal_Burst", "Shield_Hit", "Dust_Dash",
}
with zipfile.ZipFile(SOURCE / "4-AW_VFX_Mega_Pack_Free_v1.1-2.zip") as archive:
    data = json.loads(archive.read("AW_VFX_Mega_Pack_Free/effects.json"))
    specs = {}
    DEST.mkdir(exist_ok=True)
    for effect in data["effects"]:
        if effect["name"] not in NAMES:
            continue
        small = effect["sizes"]["Small"]
        name = effect["name"]
        (DEST / f"{name}.png").write_bytes(archive.read("AW_VFX_Mega_Pack_Free/" + small["sheet"]))
        specs[name] = {"w": small["frame_w"], "h": small["frame_h"], "frames": small["frames"], "pivot": small["pivot"], "loop": effect["loop"]}
    (DEST / "effects.json").write_text(json.dumps(specs, indent=2) + "\n")

egypt = ROOT / "assets" / "egypt"
egypt.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as temp:
    subprocess.run(["tar", "-xf", str(SOURCE / "2-Pixel-Ancient-Egypt.rar"), "-C", temp], check=True)
    for name in ("Pyramid.png", "Pyramid with Door.png", "Pillar.png", "Vase.png"):
        shutil.copyfile(Path(temp) / "Pixel Art Ancient Egypt" / name, egypt / name.replace(" ", "-"))
