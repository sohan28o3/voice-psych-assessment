from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs"
OUT.mkdir(exist_ok=True)

FONT_REGULAR = "C:/Windows/Fonts/arial.ttf"
FONT_BOLD = "C:/Windows/Fonts/arialbd.ttf"


def font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REGULAR, size)


def rounded_box(draw, xy, text, fill, outline="#29445B", text_fill="#102331"):
    x1, y1, x2, y2 = xy
    draw.rounded_rectangle(xy, radius=18, fill=fill, outline=outline, width=3)
    words = text.split()
    lines, current = [], ""
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textbbox((0, 0), trial, font=font(24, True))[2] <= x2 - x1 - 34:
            current = trial
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    line_h = 29
    y = (y1 + y2 - line_h * len(lines)) / 2
    for line in lines:
        box = draw.textbbox((0, 0), line, font=font(24, True))
        draw.text(((x1 + x2 - (box[2] - box[0])) / 2, y), line, font=font(24, True), fill=text_fill)
        y += line_h


def arrow(draw, start, end, label=None):
    draw.line([start, end], fill="#56758A", width=5)
    x2, y2 = end
    x1, y1 = start
    import math
    angle = math.atan2(y2 - y1, x2 - x1)
    for offset in (2.55, -2.55):
        p = (x2 + 16 * math.cos(angle + offset), y2 + 16 * math.sin(angle + offset))
        draw.line([end, p], fill="#56758A", width=5)
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        draw.text((mx + 8, my - 25), label, font=font(19), fill="#29445B")


def old_diagram(path):
    img = Image.new("RGB", (1800, 760), "white")
    d = ImageDraw.Draw(img)
    boxes = {
        "client": (50, 80, 360, 210),
        "backend": (490, 80, 800, 210),
        "tts": (930, 50, 1250, 240),
        "play": (1390, 80, 1700, 210),
        "record": (1390, 430, 1700, 560),
        "stt": (930, 400, 1250, 590),
        "logic": (490, 430, 800, 560),
        "db": (50, 430, 360, 560),
    }
    rounded_box(d, boxes["client"], "React web application and language selection", "#E9F3FA")
    rounded_box(d, boxes["backend"], "Express backend retrieves question text", "#EEF1F4")
    rounded_box(d, boxes["tts"], "Sarvam.ai TTS generates every question at runtime", "#FFF0D9", "#B56B13")
    rounded_box(d, boxes["play"], "Browser plays generated question", "#E9F3FA")
    rounded_box(d, boxes["record"], "Browser records spoken answer", "#E9F3FA")
    rounded_box(d, boxes["stt"], "Sarvam.ai STT returns transcript", "#FFF0D9", "#B56B13")
    rounded_box(d, boxes["logic"], "Parse 0 to 4 confirm and score", "#E8F5ED", "#31764A")
    rounded_box(d, boxes["db"], "Store confirmed response", "#EEF1F4")
    arrow(d, (360, 145), (490, 145))
    arrow(d, (800, 145), (930, 145))
    arrow(d, (1250, 145), (1390, 145))
    arrow(d, (1545, 210), (1545, 430))
    arrow(d, (1390, 495), (1250, 495))
    arrow(d, (930, 495), (800, 495))
    arrow(d, (490, 495), (360, 495))
    arrow(d, (205, 430), (205, 210), "next question")
    img.save(path, dpi=(180, 180))


def current_diagram(path):
    img = Image.new("RGB", (1800, 900), "white")
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((35, 35, 1765, 335), radius=20, outline="#60839A", width=3, fill="#F7FAFC")
    d.text((65, 52), "ONE-TIME DEVELOPMENT PIPELINE", font=font(23, True), fill="#29445B")
    top = [(75, 120, 375, 260), (505, 120, 805, 260), (935, 120, 1235, 260), (1365, 120, 1665, 260)]
    rounded_box(d, top[0], "PSS-10 text in three languages", "#E9F3FA")
    rounded_box(d, top[1], "AI4Bharat Indic Parler-TTS", "#EADFF5", "#77539B")
    rounded_box(d, top[2], "Generate and manually review 30 WAV files", "#EADFF5", "#77539B")
    rounded_box(d, top[3], "Package approved audio with application", "#E8F5ED", "#31764A")
    for a, b in zip(top, top[1:]):
        arrow(d, (a[2], 190), (b[0], 190))

    d.rounded_rectangle((35, 385, 1765, 865), radius=20, outline="#60839A", width=3, fill="#F7FAFC")
    d.text((65, 402), "RUNTIME ASSESSMENT PIPELINE", font=font(23, True), fill="#29445B")
    bottom = [
        (70, 490, 340, 625), (430, 490, 700, 625), (790, 490, 1060, 625),
        (1150, 490, 1420, 625), (1495, 490, 1725, 625),
        (1150, 700, 1420, 825), (790, 700, 1060, 825), (430, 700, 700, 825), (70, 700, 340, 825)
    ]
    labels = [
        "React client selects language", "Play local WAV question", "Record spoken answer",
        "Express backend upload", "Sarvam.ai STT", "Parse and confirm 0 to 4",
        "SQLite response storage", "PSS-10 scoring", "Display result"
    ]
    fills = ["#E9F3FA", "#E8F5ED", "#E9F3FA", "#EEF1F4", "#FFF0D9", "#E8F5ED", "#EEF1F4", "#E8F5ED", "#E9F3FA"]
    for box, label, fill in zip(bottom, labels, fills):
        rounded_box(d, box, label, fill)
    for a, b in zip(bottom[:4], bottom[1:5]):
        arrow(d, (a[2], 557), (b[0], 557))
    arrow(d, ((bottom[4][0] + bottom[4][2]) // 2, bottom[4][3]), ((bottom[5][0] + bottom[5][2]) // 2, bottom[5][1]))
    for a, b in zip(bottom[5:], bottom[6:]):
        arrow(d, (a[0], 762), (b[2], 762))
    arrow(d, (bottom[8][0] + 135, bottom[8][1]), (bottom[0][0] + 135, bottom[0][3]), "next question")
    arrow(d, (1515, 260), (565, 490), "approved audio")
    img.save(path, dpi=(180, 180))


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_cell_margins(cell, top=100, start=110, bottom=100, end=110):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = OxmlElement(f"w:{margin}")
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")
        tc_mar.append(node)


def add_body(doc, text, bold_lead=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.06
    if bold_lead:
        r = p.add_run(bold_lead)
        r.bold = True
    p.add_run(text)
    return p


def build_doc():
    old_path = OUT / "sarvam_runtime_architecture.png"
    current_path = OUT / "ai4bharat_prerecorded_architecture.png"
    old_diagram(old_path)
    current_diagram(current_path)

    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = Inches(0.55)
    sec.bottom_margin = Inches(0.55)
    sec.left_margin = Inches(0.65)
    sec.right_margin = Inches(0.65)

    styles = doc.styles
    styles["Normal"].font.name = "Arial"
    styles["Normal"].font.size = Pt(9.2)
    styles["Title"].font.name = "Arial"
    styles["Title"].font.size = Pt(20)
    styles["Title"].font.bold = True
    styles["Title"].font.color.rgb = RGBColor(0, 0, 0)
    title_ppr = styles["Title"]._element.get_or_add_pPr()
    title_border = title_ppr.find(qn("w:pBdr"))
    if title_border is not None:
        title_ppr.remove(title_border)
    for style_name, size in (("Heading 1", 13), ("Heading 2", 10.5)):
        st = styles[style_name]
        st.font.name = "Arial"
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = RGBColor(0, 0, 0)
        st.paragraph_format.space_before = Pt(7)
        st.paragraph_format.space_after = Pt(3)

    title = doc.add_paragraph(style="Title")
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title.add_run("Technical Development of the Voice Based PSS 10 Assessment Prototype")
    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle.paragraph_format.space_after = Pt(7)
    run = subtitle.add_run("Sarvam AI runtime architecture and AI4Bharat prerecorded audio architecture")
    run.italic = True
    run.font.size = Pt(10)

    add_body(doc, "This note describes the working prototype developed to administer the ten item Perceived Stress Scale through a multilingual, voice first interface. The current application supports English, Hindi, and Telugu. It combines a React browser client, a Node.js and Express backend, SQLite storage, prerecorded question audio, Sarvam.ai speech recognition, and deterministic PSS-10 scoring. The key design improvement was moving repeated question speech generation out of the live assessment and into a one-time AI4Bharat audio-production pipeline.")

    doc.add_heading("Earlier Runtime Sarvam AI Version", level=1)
    add_body(doc, "In the first version, the backend selected each PSS-10 question and sent its text to Sarvam.ai for text-to-speech generation during every session. The generated audio was returned to the browser and played to the participant. The browser then used the MediaRecorder API to capture the spoken answer and uploaded it to the Express backend. Sarvam.ai speech-to-text converted the answer into a transcript. Application logic mapped spoken numbers and frequency phrases to the 0-4 response scale, requested confirmation, stored the confirmed answer, and continued to the next question.")

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(str(old_path), width=Inches(7.05))
    cap = doc.add_paragraph("Figure 1  Earlier runtime Sarvam.ai architecture")
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(4)
    cap.runs[0].italic = True
    cap.runs[0].font.size = Pt(8)

    doc.add_heading("Why the Architecture Was Changed", level=2)
    add_body(doc, "The same ten questions were being synthesized repeatedly even though their wording did not change. This increased startup and per-question latency, consumed additional API calls, and made question playback dependent on network quality and external service availability. Pronunciation, pacing, and voice output could also vary. Runtime TTS therefore added cost and failure points without providing a corresponding benefit for fixed assessment content.")

    doc.add_page_break()
    doc.add_heading("Current AI4Bharat Assisted Version", level=1)
    add_body(doc, "The revised system separates content production from assessment delivery. During development, the validated PSS-10 question text was prepared in English, Hindi, and Telugu. AI4Bharat Indic Parler-TTS generated ten WAV recordings for each language. All 30 files were manually reviewed for pronunciation, pacing, intelligibility, and overall audio quality; unsuitable files were regenerated. The approved recordings were packaged as static application assets and are played locally by the browser.")

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(1)
    p.add_run().add_picture(str(current_path), width=Inches(7.05))
    cap = doc.add_paragraph("Figure 2  AI4Bharat audio preparation and current runtime architecture")
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(3)
    cap.runs[0].italic = True
    cap.runs[0].font.size = Pt(8)

    add_body(doc, "At runtime, React and Vite provide the user interface and manage question playback, recording, progress, and confirmation. Express exposes the assessment, conversation, and scoring APIs. Sarvam.ai remains in the live path only where dynamic AI processing is necessary: transcribing each participant's response. The backend normalizes English, Hindi, and Telugu answer variants, validates a response from 0 to 4, and saves confirmed answers in SQLite. After ten responses, it reverse-scores items 4, 5, 7, and 8 and calculates the PSS-10 total from 0 to 40. The interface presents the score with a low, moderate, or high perceived-stress category and states that the result is a screening output rather than a clinical diagnosis.")

    doc.add_heading("Development Challenges", level=2)
    add_body(doc, "Audio quality required repeated manual review because generated Hindi and Telugu speech could contain incorrect pronunciation, unnatural pauses, or unsuitable pacing. Sarvam transcription was affected by accents, short utterances, background noise, and ambiguous numeric words. Browser microphone permissions and differences in MediaRecorder formats created device-specific behavior. Network latency and API failures had to be surfaced without losing the assessment state. Reliable parsing also required language-specific mappings for digits, number words, and frequency phrases such as never, sometimes, and very often. Database migration, CORS configuration, validation, rate limiting, and deployment-specific URLs added further engineering work.")

    doc.add_heading("Current Challenges and Next Steps", level=2)
    add_body(doc, "The prototype is working, but production use requires broader validation. The most important next steps are testing with diverse speakers and real background conditions; measuring transcription accuracy separately for each language; improving recovery after microphone, network, or API interruption; and conducting usability testing with the intended population. Active conversation state is currently held in backend memory, so an interrupted or restarted server can end an unfinished session even though confirmed answers remain in SQLite. A production deployment should persist session state, encrypt data in transit and at rest, define retention and consent procedures, strengthen accessibility, monitor API usage and latency, and obtain psychometric and clinical review before the system is used for decisions about individuals.")

    for section in doc.sections:
        footer = section.footer.paragraphs[0]
        footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
        footer.add_run("Voice Based PSS 10 Assessment Prototype  |  Technical Note").font.size = Pt(7.5)

    out_path = OUT / "Voice_Assessment_Technical_Note.docx"
    doc.save(out_path)
    print(out_path)


if __name__ == "__main__":
    build_doc()
