
from PIL import Image, ImageDraw

from pathlib import Path

folder = Path("public/icons")
folder.mkdir(parents=True, exist_ok=True)

for size in [192, 512]:
    image = Image.new("RGB", (size, size), "#101b35")
    draw = ImageDraw.Draw(image)

    margin = size // 6
    draw.rounded_rectangle(
        (margin, margin, size - margin, size - margin),
        radius=size // 5,
        fill="#4776f5"
    )

    text = "L"
    font_size = size // 2

    try:
        from PIL import ImageFont
        font = ImageFont.truetype("arial.ttf", font_size)
    except OSError:
        font = ImageFont.load_default()

    box = draw.textbbox((0, 0), text, font=font)
    x = (size - (box[2] - box[0])) // 2
    y = (size - (box[3] - box[1])) // 2

    draw.text((x, y), text, fill="white", font=font)

    image.save(folder / f"icon-{size}.png", format="PNG")

print("LOOMII CHAT icons created successfully.")
