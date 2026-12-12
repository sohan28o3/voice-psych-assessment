from pathlib import Path
import pdfplumber
import pypdfium2 as pdf
from PIL import Image

root = Path(__file__).parent
for source in sorted(root.glob("*.pdf")):
    if not (source.stem[:2].isdigit() or source.stem == "consent-template"):
        continue
    pages = pdf.PdfDocument(source)
    tiles = []
    with pdfplumber.open(source) as check:
        print(source.name, len(pages))
        for i, page in enumerate(pages):
            img = page.render(scale=1.4).to_pil()
            img.save(root / f"{source.stem}-page-{i+1}.png")
            img.thumbnail((300, 400))
            tiles.append(img)
            words = check.pages[i].extract_words()
            print(i + 1, len(words), " ".join(w["text"] for w in words[:8]), " ... ", " ".join(w["text"] for w in words[-10:]), round(max((w["bottom"] for w in words), default=0)))
    overview = Image.new("RGB", (300 * min(3, len(tiles)), 400 * ((len(tiles) + 2) // 3)), "#ddd")
    for i, tile in enumerate(tiles):
        overview.paste(tile, ((i % 3) * 300, (i // 3) * 400))
    overview.save(root / f"{source.stem}-overview.png")
