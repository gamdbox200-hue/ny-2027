"""Generate SFW New Year 2027 visual assets via local ComfyUI API."""

from io import BytesIO
from pathlib import Path
import time

from PIL import Image, ImageEnhance
import requests

COMFY_URL = "http://127.0.0.1:8188"
OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "img"
WIDTH = 832
HEIGHT = 1216
MIN_EXISTING_BYTES = 10 * 1024

NEG_PROMPT = (
    "nsfw, explicit, nude, suggestive, cleavage, underwear, swimsuit, bikini, "
    "revealing clothes, worst quality, low quality, score_1, score_2, score_3, "
    "artist name, blurry, jpeg artifacts, chromatic aberration, bad anatomy, "
    "bad hands, extra fingers, text, watermark, signature, deformed horns, "
    "multiple girls"
)

COMMON_PORTRAIT_HEAD = (
    "masterpiece, best quality, anime 2.5d illustration, 1girl, solo, upper body portrait, "
    "looking at viewer, warm smile, glowing fiery orange eyes, small cute curved goat horns, "
    "red and white santa hat, modest festive winter outfit, "
)
COMMON_PORTRAIT_BG = (
    "cozy decorated living room background, decorated christmas tree, glowing fireplace, "
    "christmas stockings, warm fairy lights, golden bokeh, snowy night window, warm lighting"
)

GUEST_VARIANTS = [
    ("guest-01.webp", 202701, "long wavy silver-white hair, red velvet winter dress with white fur trim, gold ribbon bow, holding glowing sparkler"),
    ("guest-02.webp", 202702, "chestnut brown bob haircut with bangs, cream knitted christmas sweater with snowflake pattern, red plaid scarf, holding steaming cocoa mug with marshmallows"),
    ("guest-03.webp", 202703, "long braided golden blonde hair, emerald green velvet winter cape with white fur collar, white knitted mittens, holding wrapped christmas gift box"),
    ("guest-04.webp", 202704, "dark midnight blue twin tails, burgundy turtleneck sweater, festive tartan poncho, holding shiny gold christmas bauble ornament"),
    ("guest-05.webp", 202705, "warm auburn copper wavy hair, cream fur-trimmed red winter coat dress, cozy knitted scarf, holding brass lantern with warm candle glow"),
    ("guest-06.webp", 202706, "sleek raven black hair with side braid, deep crimson knitted cardigan over white blouse, gold bell brooch, holding gingerbread cookie plate"),
    ("guest-07.webp", 202707, "soft pastel rose pink curled hair, snowy white winter sweater dress with red ribbon belt, fluffy white mittens, holding pine branch with red berries"),
    ("guest-08.webp", 202708, "honey blonde high ponytail, forest green knitted turtleneck, red velvet capelet with fur trim, holding glass snow globe"),
    ("guest-09.webp", 202709, "ash lavender shoulder-length hair, navy blue winter sweater with reindeer motif, red knitted scarf and mittens, holding striped candy cane"),
    ("guest-10.webp", 202710, "chocolate brown long straight hair, classic red velvet winter dress with white fur cuffs, warm golden shawl, holding golden star tree topper"),
]

ASSETS = [
    {
        "filename": name,
        "seed": seed,
        "prompt": f"{COMMON_PORTRAIT_HEAD}{variant}, {COMMON_PORTRAIT_BG}",
        "kind": "webp",
    }
    for name, seed, variant in GUEST_VARIANTS
] + [
    {
        "filename": "bg-hero.webp",
        "seed": 202711,
        "prompt": (
            "no humans, cozy decorated christmas living room, decorated christmas tree, "
            "fireplace with warm fire, christmas stockings, glowing fairy lights, "
            "golden bokeh, snowy winter window, festive night atmosphere"
        ),
        "kind": "webp",
    },
    {
        "filename": "print-bg-bw.png",
        "seed": 202712,
        "prompt": (
            "no humans, monochrome, greyscale, black and white ink illustration, "
            "delicate winter christmas ornaments, pine branches, snowflakes, "
            "fairy lights border, light white center, clean engraving style"
        ),
        "kind": "bw_png",
    },
]


def build_workflow(pos_prompt: str, neg_prompt: str, seed: int) -> dict:
    """Build exact MiaoMiao Harem 2.9B + 4-LoRA ComfyUI prompt graph."""
    return {
        "1": {
            "class_type": "UNETLoader",
            "inputs": {
                "unet_name": "MiaoMiao Harem _Anima 2.9b_BETA_1.1_fp16_n.safetensors",
                "weight_dtype": "default",
            },
        },
        "2": {
            "class_type": "CLIPLoader",
            "inputs": {
                "clip_name": "qwen_3_06b_base.safetensors",
                "type": "stable_diffusion",
                "device": "default",
            },
        },
        "3": {
            "class_type": "VAELoader",
            "inputs": {"vae_name": "qwen_image_vae.safetensors"},
        },
        "10": {
            "class_type": "LoraLoaderModelOnly",
            "inputs": {
                "model": ["1", 0],
                "lora_name": "rendering_detailer_base10-000400.safetensors",
                "strength_model": 0.45,
            },
        },
        "101": {
            "class_type": "LoraLoaderModelOnly",
            "inputs": {
                "model": ["10", 0],
                "lora_name": "background_detailer_v1-step00000200.safetensors",
                "strength_model": 0.45,
            },
        },
        "102": {
            "class_type": "LoraLoaderModelOnly",
            "inputs": {
                "model": ["101", 0],
                "lora_name": "anima-base-1-masterpiece-v51.safetensors",
                "strength_model": 0.40,
            },
        },
        "103": {
            "class_type": "LoraLoaderModelOnly",
            "inputs": {
                "model": ["102", 0],
                "lora_name": "Anima_Lumen.safetensors",
                "strength_model": 0.45,
            },
        },
        "4": {
            "class_type": "CLIPTextEncode",
            "inputs": {"clip": ["2", 0], "text": pos_prompt.lower()},
        },
        "5": {
            "class_type": "CLIPTextEncode",
            "inputs": {"clip": ["2", 0], "text": neg_prompt.lower()},
        },
        "6": {
            "class_type": "EmptyLatentImage",
            "inputs": {"width": WIDTH, "height": HEIGHT, "batch_size": 1},
        },
        "7": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["103", 0],
                "positive": ["4", 0],
                "negative": ["5", 0],
                "latent_image": ["6", 0],
                "seed": seed,
                "steps": 26,
                "cfg": 4.2,
                "sampler_name": "euler",
                "scheduler": "simple",
                "denoise": 1.0,
            },
        },
        "8": {
            "class_type": "VAEDecode",
            "inputs": {"samples": ["7", 0], "vae": ["3", 0]},
        },
        "9": {
            "class_type": "SaveImage",
            "inputs": {"images": ["8", 0], "filename_prefix": "ny2027"},
        },
    }


def generate_image(session: requests.Session, workflow: dict) -> Image.Image:
    """Submit ComfyUI workflow, poll history until finished, and fetch output image."""
    resp = session.post(f"{COMFY_URL}/prompt", json={"prompt": workflow}, timeout=30)
    resp.raise_for_status()
    prompt_id = resp.json()["prompt_id"]

    while True:
        hist_resp = session.get(f"{COMFY_URL}/history/{prompt_id}", timeout=30)
        hist_resp.raise_for_status()
        history = hist_resp.json()
        if prompt_id in history:
            entry = history[prompt_id]
            status = entry.get("status", {})
            if status.get("status_str") == "error":
                raise RuntimeError(f"ComfyUI failed for {prompt_id}: {status}")
            images = entry.get("outputs", {}).get("9", {}).get("images", [])
            if images:
                img_meta = images[0]
                break
        time.sleep(1.5)

    view_resp = session.get(
        f"{COMFY_URL}/view",
        params={
            "filename": img_meta["filename"],
            "subfolder": img_meta.get("subfolder", ""),
            "type": img_meta.get("type", "output"),
        },
        timeout=60,
    )
    view_resp.raise_for_status()
    return Image.open(BytesIO(view_resp.content))


def postprocess_bw_card_bg(img: Image.Image) -> Image.Image:
    """Convert to subtle high-key grayscale with a very light white-ish center for B&W print."""
    gray = img.convert("L")
    soft = ImageEnhance.Contrast(gray).enhance(0.55)
    soft = ImageEnhance.Brightness(soft).enhance(1.25)

    # Fade strongly toward pure white in the center while preserving subtle border ornaments.
    w, h = soft.size
    white_mask = Image.new("L", (w, h), 0)
    px = white_mask.load()
    cx, cy = (w - 1) / 2.0, (h - 1) / 2.0
    for y in range(h):
        dy = (y - cy) / cy
        for x in range(w):
            dx = (x - cx) / cx
            dist = min(1.0, (dx * dx + dy * dy) ** 0.5)
            # Center ~90% white blend, outer edges ~55% white blend for clean subtle engraving.
            fade = 0.90 - 0.35 * (dist ** 1.6)
            px[x, y] = int(round(fade * 255))

    white_bg = Image.new("L", (w, h), 255)
    return Image.composite(white_bg, soft, white_mask)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    # ponytail: one requests.Session across sequential jobs avoids per-call connection overhead.
    with requests.Session() as session:
        for idx, item in enumerate(ASSETS, start=1):
            out_path = OUT_DIR / item["filename"]
            if out_path.exists() and out_path.stat().st_size > MIN_EXISTING_BYTES:
                print(f"[{idx}/{len(ASSETS)}] SKIP {out_path.name} ({out_path.stat().st_size} bytes)")
                continue

            print(f"[{idx}/{len(ASSETS)}] Generating {out_path.name} (seed={item['seed']})...")
            t0 = time.time()
            workflow = build_workflow(item["prompt"], NEG_PROMPT, item["seed"])
            img = generate_image(session, workflow)
            if img.size != (WIDTH, HEIGHT):
                img = img.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)

            if item["kind"] == "bw_png":
                out_img = postprocess_bw_card_bg(img)
                out_img.save(out_path, format="PNG", optimize=True)
            else:
                img.convert("RGB").save(out_path, format="WEBP", quality=86, method=6)

            elapsed = time.time() - t0
            print(f"    Saved {out_path.name}: {out_path.stat().st_size} bytes in {elapsed:.1f}s")


if __name__ == "__main__":
    main()
