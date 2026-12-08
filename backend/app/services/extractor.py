from pathlib import Path
import io
import fitz
from PIL import Image
import pytesseract

def extract_text(path: str, content_type: str) -> str:
    p = Path(path)
    if content_type == "application/pdf" or p.suffix.lower() == ".pdf":
        doc = fitz.open(path)
        pages = [page.get_text("text") for page in doc]
        text = "\n".join(pages).strip()
        if text:
            return text[:60000]
        # OCR scanned PDF pages if Tesseract is installed.
        chunks = []
        for page in doc:
            pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
            image = Image.open(io.BytesIO(pix.tobytes("png")))
            chunks.append(pytesseract.image_to_string(image))
        return "\n".join(chunks)[:60000]
    image = Image.open(path)
    return pytesseract.image_to_string(image)[:60000]
