"""Build a B&W print-ready A4 PDF of QR invitation cards from guests.json."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from urllib.parse import urlencode, urlsplit, urlunsplit

import qrcode
from PIL import Image, ImageDraw, ImageFont

# 300 DPI A4 canvas (210 x 297 mm)
PAGE_W = 2480
PAGE_H = 3508
DPI = 300.0
MM_TO_PX = DPI / 25.4

# 2 cols x 3 rows grid, 5 cards per sheet (~92 x 86 mm each)
CARD_W = round(92 * MM_TO_PX)  # 1087 px
CARD_H = round(86 * MM_TO_PX)  # 1016 px
QR_TARGET_PX = round(48 * MM_TO_PX)  # 567 px (48 mm)
COLS = 2
CARDS_PER_PAGE = 5
GAP_X = 80
GAP_Y = 80

FONT_DIR = Path(r"C:\Windows\Fonts")


def load_font(candidates: tuple[str, ...], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for name in candidates:
        path = FONT_DIR / name
        if path.exists():
            return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


def fit_text_font(
    draw: ImageDraw.ImageDraw,
    text: str,
    candidates: tuple[str, ...],
    start_size: int,
    max_width: int,
    min_size: int = 24,
) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for size in range(start_size, min_size - 1, -2):
        font = load_font(candidates, size)
        bbox = draw.textbbox((0, 0), text, font=font)
        if bbox[2] - bbox[0] <= max_width:
            return font
    return load_font(candidates, min_size)


def build_guest_url(base_url: str, code: str, query_param: str) -> str:
    parts = urlsplit(base_url)
    query = urlencode({query_param: code})
    merged_query = f"{parts.query}&{query}" if parts.query else query
    return urlunsplit((parts.scheme, parts.netloc, parts.path, merged_query, parts.fragment))


def make_qr_image(url: str, target_px: int) -> Image.Image:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_Q,
        box_size=1,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)
    modules = len(qr.modules) + 8  # border=4 on each side
    # ponytail: snap box_size to an integer multiple so every QR module is razor-sharp on B&W printers.
    box_size = max(1, round(target_px / modules))
    qr.box_size = box_size
    return qr.make_image(fill_color="black", back_color="white").convert("L")


def draw_snowflake(draw: ImageDraw.ImageDraw, cx: int, cy: int, r: int, color: int) -> None:
    for i in range(3):
        angle = math.radians(i * 60)
        dx = math.cos(angle) * r
        dy = math.sin(angle) * r
        draw.line((cx - dx, cy - dy, cx + dx, cy + dy), fill=color, width=2)
        for sign in (-1, 1):
            bx = cx + sign * dx * 0.6
            by = cy + sign * dy * 0.6
            for branch in (-35, 35):
                ba = angle + math.radians(branch)
                draw.line(
                    (bx, by, bx - sign * math.cos(ba) * r * 0.32, by - sign * math.sin(ba) * r * 0.32),
                    fill=color,
                    width=2,
                )


def draw_star(draw: ImageDraw.ImageDraw, cx: int, cy: int, r: int, color: int) -> None:
    draw.line((cx - r, cy, cx + r, cy), fill=color, width=2)
    draw.line((cx, cy - r, cx, cy + r), fill=color, width=2)
    sr = r * 0.45
    draw.line((cx - sr, cy - sr, cx + sr, cy + sr), fill=color, width=2)
    draw.line((cx - sr, cy + sr, cx + sr, cy - sr), fill=color, width=2)


def make_card_background(bg_path: Path | None) -> Image.Image:
    white = Image.new("L", (CARD_W, CARD_H), 255)
    if bg_path and bg_path.exists():
        with Image.open(bg_path) as raw:
            bg_gray = raw.convert("L").resize((CARD_W, CARD_H), Image.Resampling.LANCZOS)
        # Lighten softly toward pure white so toner usage stays low and black text stays crisp.
        return Image.blend(white, bg_gray, alpha=0.22)

    draw = ImageDraw.Draw(white)
    draw.rounded_rectangle((22, 22, CARD_W - 22, CARD_H - 22), radius=24, outline=195, width=2)
    draw.rounded_rectangle((34, 34, CARD_W - 34, CARD_H - 34), radius=18, outline=215, width=2)
    for sx, sy, sr in ((86, 86, 26), (CARD_W - 86, 86, 26), (86, CARD_H - 86, 26)):
        draw_snowflake(draw, sx, sy, sr, 180)
    for px, py, pr in ((130, 320, 14), (CARD_W - 130, 320, 14), (130, 690, 14), (CARD_W - 130, 690, 14)):
        draw_star(draw, px, py, pr, 190)
    return white


def render_card(
    guest: dict,
    base_url: str,
    query_param: str,
    bg_template: Image.Image,
) -> Image.Image:
    card = bg_template.copy()
    draw = ImageDraw.Draw(card)

    bold_fonts = ("arialbd.ttf", "georgiab.ttf", "arial.ttf", "georgia.ttf")
    reg_fonts = ("arial.ttf", "georgia.ttf")

    # Header
    header_font = load_font(bold_fonts, 50)
    draw.text((CARD_W // 2, 86), "С Новым 2027 годом!", fill=0, font=header_font, anchor="mm")

    # Pure solid #FFFFFF rounded box around 48x48 mm QR code
    qr_img = make_qr_image(build_guest_url(base_url, str(guest["code"]), query_param), QR_TARGET_PX)
    qr_w, qr_h = qr_img.size
    box_pad = 22
    box_w = qr_w + box_pad * 2
    box_h = qr_h + box_pad * 2
    box_x0 = (CARD_W - box_w) // 2
    box_y0 = 152
    draw.rounded_rectangle(
        (box_x0, box_y0, box_x0 + box_w, box_y0 + box_h),
        radius=26,
        fill=255,
        outline=0,
        width=4,
    )
    card.paste(qr_img, (box_x0 + box_pad, box_y0 + box_pad))

    # Guest name + sub-caption
    name_text = str(guest["name"])
    name_font = fit_text_font(draw, name_text, bold_fonts, start_size=50, max_width=CARD_W - 120)
    name_y = box_y0 + box_h + 52
    draw.text((CARD_W // 2, name_y), name_text, fill=0, font=name_font, anchor="mm")

    sub_font = load_font(reg_fonts, 33)
    draw.text((CARD_W // 2, name_y + 58), "Наведи камеру телефона", fill=35, font=sub_font, anchor="mm")

    # Small host matching code tag in bottom-right corner
    tag_font = load_font(reg_fonts, 26)
    draw.text((CARD_W - 54, CARD_H - 48), f"#{guest['code']}", fill=70, font=tag_font, anchor="rb")
    return card


def draw_dashed_rect(draw: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int) -> None:
    dash, gap, color, width = 16, 10, 130, 2
    for x in range(x0, x1, dash + gap):
        xe = min(x + dash, x1)
        draw.line((x, y0, xe, y0), fill=color, width=width)
        draw.line((x, y1, xe, y1), fill=color, width=width)
    for y in range(y0, y1, dash + gap):
        ye = min(y + dash, y1)
        draw.line((x0, y, x0, ye), fill=color, width=width)
        draw.line((x1, y, x1, ye), fill=color, width=width)


def draw_crop_marks(draw: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int) -> None:
    tick, offset, color, width = 20, 6, 0, 2
    corners = (
        ((x0 - offset - tick, y0), (x0 - offset, y0), (x0, y0 - offset - tick), (x0, y0 - offset)),
        ((x1 + offset, y0), (x1 + offset + tick, y0), (x1, y0 - offset - tick), (x1, y0 - offset)),
        ((x0 - offset - tick, y1), (x0 - offset, y1), (x0, y1 + offset), (x0, y1 + offset + tick)),
        ((x1 + offset, y1), (x1 + offset + tick, y1), (x1, y1 + offset), (x1, y1 + offset + tick)),
    )
    for h0, h1, v0, v1 in corners:
        draw.line((h0, h1), fill=color, width=width)
        draw.line((v0, v1), fill=color, width=width)


def render_page(
    guests_slice: list[dict],
    base_url: str,
    query_param: str,
    bg_template: Image.Image,
) -> Image.Image:
    page = Image.new("L", (PAGE_W, PAGE_H), 255)
    draw = ImageDraw.Draw(page)

    grid_w = COLS * CARD_W + (COLS - 1) * GAP_X
    grid_h = 3 * CARD_H + 2 * GAP_Y
    origin_x = (PAGE_W - grid_w) // 2
    origin_y = (PAGE_H - grid_h) // 2

    for idx, guest in enumerate(guests_slice):
        row, col = divmod(idx, COLS)
        x = origin_x + col * (CARD_W + GAP_X)
        y = origin_y + row * (CARD_H + GAP_Y)
        card = render_card(guest, base_url, query_param, bg_template)
        page.paste(card, (x, y))
        draw_dashed_rect(draw, x, y, x + CARD_W, y + CARD_H)
        draw_crop_marks(draw, x, y, x + CARD_W, y + CARD_H)

    return page


def build_pdf(
    guests_path: Path,
    out_path: Path,
    bg_path: Path | None,
    base_url: str,
    query_param: str,
) -> list[Path]:
    data = json.loads(guests_path.read_text(encoding="utf-8"))
    guests = data["guests"] if isinstance(data, dict) else data
    if not guests:
        raise ValueError(f"No guests found in {guests_path}")

    bg_template = make_card_background(bg_path)
    pages = [
        render_page(guests[i : i + CARDS_PER_PAGE], base_url, query_param, bg_template)
        for i in range(0, len(guests), CARDS_PER_PAGE)
    ]

    out_path.parent.mkdir(parents=True, exist_ok=True)
    pages[0].save(
        out_path,
        "PDF",
        resolution=DPI,
        save_all=True,
        append_images=pages[1:],
    )

    written = [out_path]
    preview_h = round(PAGE_H * 1200 / PAGE_W)
    for idx, page in enumerate(pages, start=1):
        preview_path = out_path.parent / f"preview-page-{idx}.png"
        page.resize((1200, preview_h), Image.Resampling.LANCZOS).save(preview_path, "PNG")
        written.append(preview_path)
    return written


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate B&W print-ready A4 QR cards PDF.")
    parser.add_argument("--base-url", default="https://gamdbox200-hue.github.io/ny-2027/")
    parser.add_argument("--guests", default="data/guests.json")
    parser.add_argument("--out", default="print/qr-cards-a4.pdf")
    parser.add_argument("--bg", default="assets/img/print-bg-bw.png")
    parser.add_argument("--query-param", default="g")
    args = parser.parse_args()

    written = build_pdf(
        guests_path=Path(args.guests),
        out_path=Path(args.out),
        bg_path=Path(args.bg) if args.bg else None,
        base_url=args.base_url,
        query_param=args.query_param,
    )
    for p in written:
        print(f"Wrote: {p}")


if __name__ == "__main__":
    main()
