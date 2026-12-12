from copy import deepcopy
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt


ROOT = Path(r"C:\Users\sohan\Desktop\Apps\voice_psych_assessment_v2")
SOURCE = ROOT / "output" / "docx" / "hec_application_pack" / "02_Draft_Cover_Letter_Expedited_Review.docx"
OUTPUT = ROOT / "output" / "docx" / "hec_application_pack" / "02_Revised_Cover_Letter_Expedited_Review.docx"


def remove_paragraph(paragraph):
    element = paragraph._element
    element.getparent().remove(element)
    paragraph._p = paragraph._element = None


def set_run_font(run, size=11, bold=False):
    run.font.name = "Aptos"
    run.font.size = Pt(size)
    run.font.bold = bold
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.rFonts
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    rfonts.set(qn("w:ascii"), "Aptos")
    rfonts.set(qn("w:hAnsi"), "Aptos")


doc = Document(SOURCE)

# Retain section settings and document-level styles, but replace the draft text.
for paragraph in list(doc.paragraphs):
    remove_paragraph(paragraph)

# The source draft contains draft-only header and footer text. Remove it from
# every header/footer variant so the revised letter is clean for PI review.
for section in doc.sections:
    for container in (
        section.header,
        section.first_page_header,
        section.even_page_header,
        section.footer,
        section.first_page_footer,
        section.even_page_footer,
    ):
        container.is_linked_to_previous = False
        for child in list(container._element):
            container._element.remove(child)
        container.add_paragraph()

normal = doc.styles["Normal"]
normal.font.name = "Aptos"
normal.font.size = Pt(11)
normal._element.rPr.rFonts.set(qn("w:ascii"), "Aptos")
normal._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos")

title = doc.add_paragraph(style="Title")
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
title.paragraph_format.space_after = Pt(12)
r = title.add_run("Cover Letter for Expedited HEC Review")
set_run_font(r, size=16, bold=True)

date = doc.add_paragraph("Date: [DD Month YYYY]")
date.paragraph_format.space_after = Pt(10)

address = doc.add_paragraph()
address.paragraph_format.space_after = Pt(10)
for index, line in enumerate(
    [
        "To",
        "The Member Secretary",
        "Human Ethics Committee",
        "BITS Pilani, K K Birla Goa Campus",
        "Goa",
    ]
):
    run = address.add_run(line)
    set_run_font(run)
    if index < 4:
        run.add_break()

subject = doc.add_paragraph()
subject.paragraph_format.space_after = Pt(10)
r = subject.add_run("Subject: ")
set_run_font(r, bold=True)
r = subject.add_run(
    "Request for expedited review of A Comparative Study of Voice-Based and Conventional PSS-10 Administration"
)
set_run_font(r)

salutation = doc.add_paragraph("Dear Sir/Madam,")
salutation.paragraph_format.space_after = Pt(8)

body_text = [
    (
        "I am submitting the enclosed application for ethical review of the study titled "
        "\u201cA Comparative Study of Voice-Based and Conventional PSS-10 Administration.\u201d"
    ),
    (
        "The study will compare two ways of administering the PSS-10 questionnaire. Each adult participant "
        "will first answer the questions through a voice-based system, complete a short neutral distractor "
        "task, and then answer the same questionnaire using paper and pencil. We will compare the responses "
        "from the two methods and collect feedback on the usability of the voice-based system."
    ),
    (
        "We request expedited review because this is a non-interventional, socio-behavioural study involving "
        "consenting adults and routine questionnaire procedures. It does not involve biological samples, "
        "medical procedures, drugs, treatment, or changes to clinical care. The expected risk is minimal. "
        "Participation will be voluntary, and participants may skip a question or withdraw at any time. "
        "Questionnaire and voice-related data will be coded, stored securely, and accessed only by the "
        "research team."
    ),
    (
        "Recruitment and data collection will begin only after written HEC approval. We understand that the "
        "Committee will make the final decision on the appropriate type of review."
    ),
]

for text in body_text:
    paragraph = doc.add_paragraph(text)
    paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    paragraph.paragraph_format.space_after = Pt(7)
    paragraph.paragraph_format.line_spacing = 1.05

heading = doc.add_paragraph()
heading.paragraph_format.space_before = Pt(3)
heading.paragraph_format.space_after = Pt(3)
r = heading.add_run("Enclosures")
set_run_font(r, bold=True)

enclosures = [
    "Initial Review application with the Expedited Review and Socio-Behavioural annexures",
    "Detailed study protocol",
    "Participant Information Sheet and Informed Consent Form",
    "PSS-10, distractor-task instructions, usability questions, and recruitment material",
    "Curriculum vitae of the investigators and other supporting documents, as applicable",
]

for item in enclosures:
    paragraph = doc.add_paragraph(style="List Number")
    paragraph.paragraph_format.space_after = Pt(1)
    paragraph.paragraph_format.line_spacing = 1.0
    r = paragraph.add_run(item)
    set_run_font(r, size=10)

closing = doc.add_paragraph()
closing.paragraph_format.space_before = Pt(10)
closing.paragraph_format.space_after = Pt(0)
for index, line in enumerate(
    [
        "Yours sincerely,",
        "",
        "[PI Signature]",
        "[PI Name]",
        "[Designation and Department]",
        "BITS Pilani, K K Birla Goa Campus",
        "Email: [Insert email]",
        "Telephone: [Insert telephone number]",
    ]
):
    r = closing.add_run(line)
    set_run_font(r)
    if index < 7:
        r.add_break()

doc.core_properties.title = "Cover Letter for Expedited HEC Review"
doc.core_properties.subject = "A Comparative Study of Voice-Based and Conventional PSS-10 Administration"
doc.save(OUTPUT)
print(OUTPUT)
