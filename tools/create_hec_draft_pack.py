from pathlib import Path
from datetime import date

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "docx" / "hec_application_pack"
OUT.mkdir(parents=True, exist_ok=True)
TODAY = date(2026, 11, 13).strftime("%d %B %Y")


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=100, start=120, bottom=100, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{margin}"))
        if node is None:
            node = OxmlElement(f"w:{margin}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_cell_border(cell, color="D9D9D9", size="6"):
    tc_pr = cell._tc.get_or_add_tcPr()
    borders = tc_pr.first_child_found_in("w:tcBorders")
    if borders is None:
        borders = OxmlElement("w:tcBorders")
        tc_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = f"w:{edge}"
        el = borders.find(qn(tag))
        if el is None:
            el = OxmlElement(tag)
            borders.append(el)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), size)
        el.set(qn("w:color"), color)


def base_doc(title, subtitle=None):
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.75)
    section.bottom_margin = Inches(0.75)
    section.left_margin = Inches(0.8)
    section.right_margin = Inches(0.8)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = RGBColor(0, 0, 0)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.08

    for style_name, size, before, after in (
        ("Title", 20, 0, 12),
        ("Heading 1", 14, 14, 6),
        ("Heading 2", 11.5, 10, 4),
    ):
        style = styles[style_name]
        style.font.name = "Arial"
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = RGBColor(0, 0, 0)
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.keep_with_next = True
        r_pr = style._element.get_or_add_rPr()
        r_fonts = r_pr.find(qn("w:rFonts"))
        if r_fonts is None:
            r_fonts = OxmlElement("w:rFonts")
            r_pr.append(r_fonts)
        r_fonts.set(qn("w:ascii"), "Arial")
        r_fonts.set(qn("w:hAnsi"), "Arial")
        for theme_attr in ("asciiTheme", "hAnsiTheme", "eastAsiaTheme", "cstheme"):
            r_fonts.attrib.pop(qn(f"w:{theme_attr}"), None)
        if style_name == "Title":
            style_p_pr = style._element.get_or_add_pPr()
            style_border = style_p_pr.find(qn("w:pBdr"))
            if style_border is not None:
                style_p_pr.remove(style_border)

    p = doc.add_paragraph(style="Title")
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.add_run(title)
    p_pr = p._p.get_or_add_pPr()
    p_bdr = p_pr.find(qn("w:pBdr"))
    if p_bdr is not None:
        p_pr.remove(p_bdr)
    if subtitle:
        p2 = doc.add_paragraph()
        p2.paragraph_format.space_after = Pt(12)
        r = p2.add_run(subtitle)
        r.bold = True
        r.font.size = Pt(10.5)

    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hr = header.add_run("DRAFT FOR PI REVIEW - NOT FOR SUBMISSION")
    hr.bold = True
    hr.font.size = Pt(8)
    hr.font.color.rgb = RGBColor(90, 90, 90)

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fr = footer.add_run("HEC application working draft")
    fr.font.size = Pt(8)
    fr.font.color.rgb = RGBColor(90, 90, 90)
    return doc


def add_intro(doc, text):
    p = doc.add_paragraph(text)
    p.paragraph_format.space_after = Pt(10)


def add_bullets(doc, items, level=0):
    for item in items:
        p = doc.add_paragraph(style="List Bullet" if level == 0 else "List Bullet 2")
        p.add_run(item)


def add_numbered(doc, items):
    for number, item in enumerate(items, start=1):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.25)
        p.paragraph_format.first_line_indent = Inches(-0.25)
        p.add_run(f"{number}. ").bold = True
        p.add_run(item)


def add_table(doc, headers, rows, widths=None, header_fill="1F4E78"):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    hdr = table.rows[0]
    set_repeat_table_header(hdr)
    for idx, text in enumerate(headers):
        cell = hdr.cells[idx]
        set_cell_shading(cell, header_fill)
        set_cell_margins(cell)
        set_cell_border(cell)
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(str(text))
        run.bold = True
        run.font.color.rgb = RGBColor(255, 255, 255)
        run.font.size = Pt(9)
        if widths:
            cell.width = Inches(widths[idx])
    for r_idx, row in enumerate(rows):
        cells = table.add_row().cells
        for idx, text in enumerate(row):
            cell = cells[idx]
            set_cell_margins(cell)
            set_cell_border(cell)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            if r_idx % 2 == 1:
                set_cell_shading(cell, "F3F6F9")
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if idx == 0 else WD_ALIGN_PARAGRAPH.LEFT
            run = p.add_run(str(text))
            run.font.size = Pt(9)
            if widths:
                cell.width = Inches(widths[idx])
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return table


def add_field(doc, label, value="[TO CONFIRM]"):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run(label + ": ")
    r.bold = True
    p.add_run(value)


def save(doc, filename):
    path = OUT / filename
    doc.save(path)
    return path


def create_meeting_pack():
    doc = base_doc(
        "HEC Meeting Preparation and Application Checklist",
        "Voice based and paper based PSS 10 method comparison study",
    )
    add_intro(
        doc,
        "This document gives an honest progress update for the meeting with the Principal Investigator, identifies the decisions needed before the HEC forms can be completed, and lists every document required for an expedited review application.",
    )

    doc.add_heading("Current position", level=1)
    p = doc.add_paragraph()
    p.add_run("Accurate summary for the professor: ").bold = True
    p.add_run(
        "I have reviewed the HEC requirements, identified the likely review category and collected the official forms. No official application has yet been completed, signed or submitted. The study protocol, participant documents and data handling decisions still need to be finalized."
    )

    add_table(
        doc,
        ["Area", "Status", "What exists now", "What remains"],
        [
            ["HEC requirements", "Started", "Official forms and review categories identified", "Confirm submission procedure and final document list"],
            ["Review category", "Provisional", "Expedited review appears appropriate", "PI and HEC must confirm after protocol is finalized"],
            ["Study design", "Partial", "Voice questionnaire, distractor task and paper questionnaire identified", "Finalize order, distractor, sample size and analysis"],
            ["Initial Review form", "Not completed", "Blank official form available", "Fill after PI decisions are confirmed"],
            ["Annexure 1", "Not completed", "Expedited review section identified", "Write final minimal risk justification"],
            ["Annexure 11", "Not completed", "Socio behavioural form identified", "Complete voice, privacy, risk and consent details"],
            ["Protocol", "Draft started", "Working structure prepared", "Confirm details and obtain PI review"],
            ["PIS and consent", "Drafts started", "Working templates prepared", "Confirm data handling, contacts and translations"],
            ["Signatures and submission", "Not started", "None", "PI, Co PI, HOD signatures; hard and soft copy submission"],
        ],
        widths=[1.35, 0.9, 2.25, 2.45],
    )

    doc.add_heading("One minute meeting update", level=1)
    update_paragraph = doc.add_paragraph(
        "Sir, I have reviewed the BITS HEC forms and the ICMR review categories. Based on the present design, I think we should request expedited review because this is a non-interventional questionnaire study with no more than minimal risk, although the HEC will make the final classification. I have identified the Initial Review form, the Expedited Review annexure, the Socio Behavioural annexure, investigator CVs, protocol, participant information sheet and consent form as the main documents. I have not yet filled or submitted the official form because I need to confirm the protocol, sample size, participant group, distractor task, data retention and investigator details with you. I have brought a checklist and draft documents so that I can complete the application immediately after the meeting."
    )
    update_paragraph.paragraph_format.keep_together = True

    doc.add_heading("Decisions to obtain from the professor", level=1)
    questions = [
        "What is the final study title and primary objective: response recognition accuracy, agreement between modes, usability, or all three?",
        "Should all participants do voice first, or should the order be counterbalanced between voice first and paper first groups?",
        "What exactly is the distractor task, how long will it last, and is it neutral and non stressful?",
        "Who are the participants: BITS students, other adults, or both? What age range and inclusion or exclusion criteria should be used?",
        "What sample size should be proposed, and who will approve the statistical justification?",
        "What are the PI's official name, designation, department, email, telephone number and address for the form?",
        "Should Prof. Reena Cheruvalath and the student researcher both be listed as Co PI, or should the student be listed as Co investigator or student researcher?",
        "Will the study use English only or English, Hindi and Telugu? If multilingual, who will certify translation accuracy?",
        "Will raw audio be stored? Will raw transcripts be stored, or only the final parsed response from 0 to 4?",
        "May participant names or contact details be collected? Will a code linking identities to responses exist?",
        "What information must be disclosed about Sarvam AI, including audio transmission, retention and deletion?",
        "Will participants receive their PSS 10 score? If yes, what disclaimer and support information should be shown?",
        "Will participants receive payment, reimbursement, course credit or any other incentive?",
        "Who will recruit participants and obtain consent, especially if students are recruited?",
        "What study duration, budget and funding source should be entered?",
        "Is departmental or scientific committee approval required before HEC submission?",
        "What is the expected data retention period under the department or HEC policy?",
        "Who is the current HEC contact for soft copy submission, and how many signed hard copies are required?",
    ]
    add_numbered(doc, questions)

    doc.add_heading("Documents and forms checklist", level=1)
    add_table(
        doc,
        ["No", "Document", "Required", "Current status", "Owner or next action"],
        [
            ["1", "Cover letter requesting expedited review", "Yes", "Working draft", "Student drafts; PI reviews and signs"],
            ["2", "Application Form for Initial Review", "Yes", "Blank", "Complete after protocol decisions"],
            ["3", "Annexure 1 Application for Expedited Review", "Yes", "Blank", "Complete minimal risk justification"],
            ["4", "Annexure 11 Socio Behavioural and Public Health Research", "Yes", "Blank", "Complete privacy, risk and voice details"],
            ["5", "Detailed study protocol", "Yes", "Working draft", "Finalize with PI and statistician"],
            ["6", "Participant Information Sheet", "Yes", "Working draft", "Finalize procedures, contacts and languages"],
            ["7", "Informed Consent Form", "Yes", "Working draft", "Finalize voice and data consent"],
            ["8", "PSS 10 and voice or paper study instruments", "Yes", "Application exists", "Prepare exact participant facing versions"],
            ["9", "Distractor task instructions", "Yes", "Not defined", "PI to select and approve task"],
            ["10", "Recruitment message or poster", "Yes", "Not drafted", "Draft after participant group is confirmed"],
            ["11", "Data management and confidentiality plan", "Yes", "Partial", "Confirm audio, transcript and vendor handling"],
            ["12", "Participant distress and referral plan", "Yes", "Not drafted", "Confirm support or referral pathway"],
            ["13", "Investigator CVs using Annexure 13", "Yes", "Blank", "Each investigator completes and signs"],
            ["14", "Hindi or Telugu translations and certification", "Conditional", "Not started", "Needed only for languages used"],
            ["15", "Scientific or departmental approval", "Conditional", "Unknown", "Ask PI and department"],
            ["16", "Final signed hard copy and scanned soft copy", "Yes", "Not started", "Prepare after all approvals and signatures"],
        ],
        widths=[0.35, 2.25, 0.7, 1.2, 2.3],
    )

    doc.add_heading("Immediate plan after the meeting", level=1)
    add_numbered(
        doc,
        [
            "Record all protocol decisions and investigator details during the meeting.",
            "Update the protocol, Participant Information Sheet and consent form on the same day.",
            "Fill the Initial Review form, Annexure 1 and Annexure 11 electronically in Word.",
            "Send the complete draft package to the PI and Prof. Reena for corrections.",
            "Add version numbers and dates consistently across every study document.",
            "Print the approved draft, collect signatures and prepare one indexed scanned PDF.",
            "Submit the required soft and hard copies to the HEC. Do not begin participant testing before written approval.",
        ],
    )
    return save(doc, "01_HEC_Meeting_Preparation_and_Checklist.docx")


def create_cover_letter():
    doc = base_doc("Cover Letter for Expedited HEC Review", "Working draft for Principal Investigator review")
    add_intro(doc, "This letter should be finalized only after the protocol details and investigator information have been confirmed.")
    doc.add_paragraph(TODAY)
    doc.add_paragraph("To\nThe Member Secretary\nHuman Ethics Committee\nBITS Pilani K K Birla Goa Campus\nGoa")
    p = doc.add_paragraph()
    p.add_run("Subject: Request for expedited ethical review of ").bold = True
    p.add_run("[FINAL STUDY TITLE]")
    doc.add_paragraph("Dear Sir or Madam,")
    doc.add_paragraph(
        "I am submitting the enclosed application for ethical review of the study titled [FINAL STUDY TITLE]. The study will compare responses obtained through a voice based administration of the PSS 10 with responses obtained through a paper and pencil administration of the same questionnaire, with a brief neutral distractor task between administrations."
    )
    doc.add_paragraph(
        "We respectfully request expedited review. The proposed study is prospective, non interventional and socio behavioural. It involves consenting adults, routine questionnaire administration and no biological samples, drugs, devices or changes to clinical care. The procedures are expected to pose no more than minimal risk. Participants may skip questions, pause or withdraw without penalty. Privacy and confidentiality safeguards, including coded study identifiers, restricted access and data minimization, are described in the protocol. [CONFIRM AND INSERT FINAL AUDIO AND TRANSCRIPT RETENTION STATEMENT.]"
    )
    doc.add_paragraph(
        "The research team will begin recruitment and data collection only after receiving written approval from the Human Ethics Committee. The final determination of the appropriate review category is respectfully left to the Committee."
    )
    doc.add_heading("Enclosures", level=1)
    add_numbered(
        doc,
        [
            "Application Form for Initial Review",
            "Annexure 1 Application Form for Expedited Review",
            "Annexure 11 Application Form for Socio Behavioural and Public Health Research",
            "Detailed study protocol",
            "Participant Information Sheet",
            "Informed Consent Form",
            "PSS 10 and study instruments",
            "Distractor task instructions",
            "Recruitment material",
            "Data management and confidentiality plan",
            "Participant distress and referral plan",
            "Curriculum vitae of all investigators",
            "Other supporting documents as applicable",
        ],
    )
    doc.add_paragraph("Yours sincerely,")
    doc.add_paragraph("[PI SIGNATURE]\n[PI OFFICIAL NAME]\n[DESIGNATION AND DEPARTMENT]\nBITS Pilani K K Birla Goa Campus\nEmail: [TO CONFIRM]\nTelephone: [TO CONFIRM]")
    return save(doc, "02_Draft_Cover_Letter_Expedited_Review.docx")


def create_protocol():
    doc = base_doc("Study Protocol", "Voice based and paper based PSS 10 method comparison study")
    add_field(doc, "Protocol version", "0.1 working draft")
    add_field(doc, "Date", TODAY)
    add_field(doc, "Study title", "[FINAL TITLE TO CONFIRM]")

    doc.add_heading("Investigators", level=1)
    add_table(
        doc,
        ["Role", "Name", "Designation and department", "Contact"],
        [
            ["Principal Investigator", "Prof. Sujith Thomas [confirm official name]", "[TO CONFIRM]", "[TO CONFIRM]"],
            ["Co Principal Investigator", "Prof. Reena Cheruvalath", "[TO CONFIRM]", "[TO CONFIRM]"],
            ["Co investigator or student researcher", "[STUDENT NAME]", "[PROGRAMME AND DEPARTMENT]", "[TO CONFIRM]"],
        ],
        widths=[1.25, 1.75, 2.55, 1.35],
    )

    doc.add_heading("Protocol synopsis", level=1)
    add_table(
        doc,
        ["Item", "Proposed entry"],
        [
            ["Design", "Prospective, quantitative, socio behavioural, within participant method comparison study"],
            ["Population", "Consenting adults aged 18 years or above [confirm whether BITS students, other adults or both]"],
            ["Sample size", "[TO BE CALCULATED AND JUSTIFIED]"],
            ["Study setting", "BITS Pilani K K Birla Goa Campus [confirm room or laboratory]"],
            ["Study duration", "[TO CONFIRM] months after HEC approval"],
            ["Review requested", "Expedited review, subject to HEC determination"],
            ["Primary comparison", "Agreement between voice based and paper based PSS 10 item responses and total scores"],
            ["Secondary outcomes", "Speech recognition accuracy, completion time and usability [confirm]"],
        ],
        widths=[1.6, 5.3],
    )

    doc.add_heading("Background and rationale", level=1)
    doc.add_paragraph(
        "Questionnaires administered by voice may improve accessibility for participants who prefer spoken interaction or have difficulty using text based interfaces. Before a voice based questionnaire can be used for research, its recorded responses should be compared with an established administration mode. This study will compare PSS 10 responses collected through a voice based application with responses recorded using a paper and pencil questionnaire. A neutral distractor task will separate the two administrations to reduce immediate recall. A minimal literature review on questionnaire mode effects, speech based interfaces and agreement analysis will be added before submission."
    )

    doc.add_heading("Objectives", level=1)
    doc.add_heading("Primary objective", level=2)
    doc.add_paragraph(
        "To assess agreement between PSS 10 responses and total scores obtained through voice based and paper and pencil administration in the same participants."
    )
    doc.add_heading("Secondary objectives", level=2)
    add_bullets(
        doc,
        [
            "To estimate how accurately the voice application records the participant's intended response from 0 to 4.",
            "To compare completion time and missing or unusable responses between modes.",
            "To evaluate participant reported usability of the voice interface, if a usability questionnaire is included.",
            "To explore whether administration order influences responses, if order is counterbalanced.",
        ],
    )

    doc.add_heading("Study design", level=1)
    doc.add_paragraph(
        "This will be a prospective, cross sectional, quantitative, within participant method comparison study. Each participant will complete the same PSS 10 using both administration modes during one study session."
    )
    p = doc.add_paragraph()
    p.add_run("Decision required: ").bold = True
    p.add_run(
        "Use counterbalanced order if possible. Half of the participants would complete voice first and half would complete paper first. If all participants complete voice first, the protocol must acknowledge that administration mode is confounded with order, recall and fatigue effects."
    )

    doc.add_heading("Participants", level=1)
    doc.add_heading("Proposed inclusion criteria", level=2)
    add_bullets(
        doc,
        [
            "Age 18 years or above.",
            "Able to understand one of the approved study languages.",
            "Able and willing to provide informed consent.",
            "Able to complete both questionnaire administrations and the distractor task.",
        ],
    )
    doc.add_heading("Proposed exclusion criteria", level=2)
    add_bullets(
        doc,
        [
            "Unable to provide informed consent.",
            "Current condition that makes questionnaire completion inappropriate or unduly distressing, as determined by the approved protocol.",
            "Prior participation in the same study.",
            "Any additional language, hearing or technical eligibility criteria approved by the PI and HEC.",
        ],
    )

    doc.add_heading("Recruitment and consent", level=1)
    doc.add_paragraph(
        "Participants will be recruited using HEC approved invitations, posters or messages. Participation will be voluntary. A person who grades, supervises or evaluates a prospective participant will not directly recruit or obtain consent from that participant. Refusal or withdrawal will not affect grades, employment, access to services or relationships with BITS. Written or approved electronic informed consent will be obtained before any study procedure."
    )

    doc.add_heading("Sample size", level=1)
    doc.add_paragraph(
        "The sample size will be calculated for the primary agreement outcome rather than selected arbitrarily. The final justification should specify the expected and minimum acceptable intraclass correlation or other agreement parameter, statistical power, significance level and allowance for incomplete data. A statistician or appropriately qualified faculty member should confirm the calculation before HEC submission."
    )

    doc.add_heading("Study procedure", level=1)
    add_numbered(
        doc,
        [
            "Provide the Participant Information Sheet, answer questions and obtain consent.",
            "Assign a coded participant ID and collect only approved demographic information.",
            "Assign the administration order using the approved counterbalancing method [or state the approved fixed order].",
            "Administer the first PSS 10 mode and record responses and completion time.",
            "Administer a neutral distractor task lasting [TO CONFIRM] minutes. Attach the exact task instructions.",
            "Administer the second PSS 10 mode and record responses and completion time.",
            "Administer a brief usability questionnaire or interview, if approved.",
            "Debrief the participant, remind them that PSS 10 is not a clinical diagnosis and provide approved support information if needed.",
        ],
    )

    doc.add_heading("Distractor task", level=1)
    doc.add_paragraph(
        "The task should be brief, neutral and non stressful, such as a simple visual search or arithmetic task. The final protocol must specify the exact instructions, duration, scoring if any and reason for including it. It should not introduce deception or emotional distress."
    )

    doc.add_heading("Study outcomes and analysis", level=1)
    add_bullets(
        doc,
        [
            "Item level agreement using an appropriate statistic for ordinal responses, such as weighted kappa.",
            "Agreement of total PSS 10 scores using an intraclass correlation coefficient and Bland Altman analysis.",
            "Paired difference in total scores between modes.",
            "Voice response recognition error rate against the participant confirmed intended answer.",
            "Completion time, missing responses and unusable responses by mode.",
            "Administration order effect, if order is counterbalanced.",
        ],
    )
    doc.add_paragraph(
        "Correlation alone will not be treated as evidence that the two methods agree. The final statistical plan and software must be approved before submission."
    )

    doc.add_heading("Risks and risk management", level=1)
    doc.add_paragraph(
        "The study is expected to present minimal risk. Possible harms include mild temporary discomfort when answering stress related questions, fatigue from repeating the questionnaire, boredom during the distractor task and privacy concerns related to voice processing. Participants may skip a question, take a break or withdraw without penalty. The distractor task will be neutral. PSS 10 results will not be described as a clinical diagnosis. A PI approved distress and referral plan will be followed if significant distress becomes apparent."
    )

    doc.add_heading("Privacy and data management", level=1)
    add_bullets(
        doc,
        [
            "Use randomly assigned participant IDs in the analysis dataset.",
            "Collect only data needed for the approved objectives.",
            "Confirm whether raw audio is stored. The preferred minimal data approach is transient processing with no retained raw audio.",
            "Confirm whether raw transcripts are stored or reduced to the final participant confirmed response from 0 to 4.",
            "Document what data are transmitted to Sarvam AI and its retention, deletion, hosting and reuse arrangements.",
            "Store any identity linking file separately from questionnaire data with restricted access.",
            "Use password protected institutional systems and limit access to named investigators.",
            "Retain and delete data according to the period approved by BITS HEC.",
        ],
    )

    doc.add_heading("Benefits", level=1)
    doc.add_paragraph(
        "There is no assured direct benefit to participants. The study may help determine whether voice based questionnaire administration produces results comparable to paper and pencil administration and may inform accessible questionnaire design."
    )

    doc.add_heading("Compensation and costs", level=1)
    doc.add_paragraph("[CONFIRM WHETHER PARTICIPANTS RECEIVE PAYMENT, REIMBURSEMENT, REFRESHMENTS OR COURSE CREDIT.]")

    doc.add_heading("Dissemination", level=1)
    doc.add_paragraph(
        "Results may be included in an academic report, dissertation, conference presentation or publication. Only aggregate or appropriately de identified results will be reported. Participants may request a summary of aggregate findings if approved."
    )

    doc.add_heading("Documents to append", level=1)
    add_bullets(
        doc,
        [
            "PSS 10 participant facing versions and scoring plan.",
            "Voice application prompts and confirmation wording.",
            "Paper questionnaire.",
            "Distractor task instructions.",
            "Usability questionnaire or interview guide, if used.",
            "Recruitment material.",
            "Participant Information Sheet and Informed Consent Form.",
            "Data management plan and distress or referral plan.",
        ],
    )
    return save(doc, "03_Draft_Study_Protocol.docx")


def create_pis():
    doc = base_doc("Participant Information Sheet", "Voice based and paper based PSS 10 method comparison study")
    add_field(doc, "Version", "0.1 working draft")
    add_field(doc, "Date", TODAY)
    add_field(doc, "Principal Investigator", "Prof. Sujith Thomas [confirm official name and designation]")
    add_intro(
        doc,
        "You are invited to consider taking part in a research study. Please read this information before deciding. Ask the research team about anything that is unclear. Taking part is voluntary.",
    )

    doc.add_heading("Why is this study being conducted", level=1)
    doc.add_paragraph(
        "The study will examine whether answers collected through a voice based version of the PSS 10 questionnaire are comparable with answers collected using a paper and pencil version. It will also examine how accurately the voice system records intended answers [and usability, if approved]."
    )

    doc.add_heading("Why have I been invited", level=1)
    doc.add_paragraph("You are being invited because you are aged 18 years or above and meet the approved eligibility criteria. [ADD FINAL RECRUITMENT POPULATION.] ")

    doc.add_heading("What will happen if I participate", level=1)
    add_numbered(
        doc,
        [
            "You will provide informed consent and receive a coded participant ID.",
            "You will complete the PSS 10 questionnaire once using a voice based application and once on paper. The order may be assigned by the research team.",
            "Between the questionnaires, you will complete a brief neutral distractor task lasting approximately [TO CONFIRM] minutes.",
            "You may also be asked to provide brief feedback about the voice system [if approved].",
            "The entire session is expected to take approximately [TO CONFIRM] minutes.",
        ],
    )

    doc.add_heading("How will my voice be processed", level=1)
    doc.add_paragraph(
        "The application will capture your spoken response and send it to [SARVAM AI OR FINAL PROVIDER] for speech to text processing. [INSERT THE FINAL APPROVED STATEMENT ABOUT WHETHER RAW AUDIO IS RETAINED, WHETHER TRANSCRIPTS ARE STORED, WHERE PROCESSING OCCURS AND WHEN DATA ARE DELETED.] You will be asked to confirm the response recorded by the system."
    )

    doc.add_heading("Are there any risks", level=1)
    doc.add_paragraph(
        "Some questions concern perceived stress and may cause mild temporary discomfort. Repeating the questionnaire may cause mild fatigue or boredom. Voice processing may create privacy concerns. You may skip a question, ask for a break or stop participating without penalty. If you become distressed, the researcher will stop the session and follow the approved support or referral procedure."
    )

    doc.add_heading("Are there any benefits", level=1)
    doc.add_paragraph(
        "You should not expect a direct medical or psychological benefit. Your participation may help researchers understand whether a voice based questionnaire can produce results comparable to a paper questionnaire. The PSS 10 is not a clinical diagnosis."
    )

    doc.add_heading("Will I be paid", level=1)
    doc.add_paragraph("[INSERT FINAL PAYMENT OR REIMBURSEMENT STATEMENT.]")

    doc.add_heading("Do I have to participate", level=1)
    doc.add_paragraph(
        "No. Participation is voluntary. You may refuse, skip a question or withdraw without giving a reason. Your decision will not affect your grades, employment, access to services or relationship with BITS Pilani. [INSERT FINAL WITHDRAWAL AND DATA DELETION LIMITS.]"
    )

    doc.add_heading("How will my information be protected", level=1)
    doc.add_paragraph(
        "Your research data will use a coded participant ID. Access will be limited to the authorized research team. [INSERT FINAL DATA ITEMS, STORAGE LOCATION, RETENTION PERIOD, LINKING FILE ARRANGEMENTS, SHARING PLAN AND DELETION PROCEDURE.] Results will be reported in aggregate or de identified form."
    )

    doc.add_heading("Will I receive my results", level=1)
    doc.add_paragraph(
        "[CONFIRM WHETHER INDIVIDUAL PSS 10 SCORES OR ONLY AGGREGATE STUDY RESULTS WILL BE SHARED.] Any PSS 10 score provided by the study is not a clinical diagnosis."
    )

    doc.add_heading("Who can I contact", level=1)
    doc.add_paragraph(
        "For questions about the study:\n[PI OFFICIAL NAME, DESIGNATION, DEPARTMENT, EMAIL AND TELEPHONE]\n\nFor questions about participant rights or complaints:\n[HEC MEMBER SECRETARY CONTACT DETAILS TO CONFIRM]"
    )
    return save(doc, "04_Draft_Participant_Information_Sheet.docx")


def create_icf():
    doc = base_doc("Informed Consent Form", "Voice based and paper based PSS 10 method comparison study")
    add_field(doc, "Version", "0.1 working draft")
    add_field(doc, "Date", TODAY)
    add_field(doc, "Participant ID", "____________________________")
    add_intro(
        doc,
        "Please initial or tick each statement after reading the Participant Information Sheet and discussing any questions with the research team.",
    )

    statements = [
        "I have read or had explained to me the Participant Information Sheet dated [FINAL DATE], version [FINAL VERSION].",
        "I have had the opportunity to ask questions and have received satisfactory answers.",
        "I understand that participation is voluntary and that I may skip questions or withdraw without penalty.",
        "I understand that I will complete the PSS 10 using a voice based application and a paper questionnaire, with a distractor task between them.",
        "I understand the possible discomforts, including stress related questions, fatigue and privacy concerns related to voice processing.",
        "I understand that PSS 10 is not a clinical diagnosis and that the study does not provide medical or psychological treatment.",
        "I understand what voice, transcript and questionnaire data will be collected, stored and deleted as described in the Participant Information Sheet.",
        "I understand that my voice input will be processed by [FINAL SPEECH TO TEXT PROVIDER] as described in the Participant Information Sheet.",
        "I understand who will have access to my information and how confidentiality will be protected.",
        "I understand that de identified or aggregate results may be used in reports, presentations or publications.",
        "I voluntarily agree to participate in this study.",
    ]
    rows = [["[ ]", s, "______"] for s in statements]
    add_table(doc, ["Tick", "Consent statement", "Initials"], rows, widths=[0.55, 5.75, 0.7])

    doc.add_heading("Optional consent for future use", level=1)
    doc.add_paragraph("Complete this section only if future use is included in the approved protocol.")
    add_bullets(
        doc,
        [
            "[ ] I agree that my de identified data may be used in future ethically approved research related to questionnaire administration or voice interfaces.",
            "[ ] I do not agree to future use beyond the present study.",
        ],
    )

    doc.add_heading("Participant declaration", level=1)
    doc.add_paragraph(
        "Participant name: ______________________________________________\n\nSignature or thumb impression: ____________________________________\n\nDate: ____________________    Time: ____________________"
    )

    doc.add_heading("Researcher declaration", level=1)
    doc.add_paragraph(
        "I confirm that I explained the study, answered the participant's questions and obtained consent before beginning any study procedure.\n\nResearcher name: _________________________________________________\n\nSignature: ______________________________    Date: __________________"
    )

    doc.add_heading("Impartial witness", level=1)
    doc.add_paragraph(
        "Complete only when required by the approved consent procedure.\n\nWitness name: ____________________________________________________\n\nSignature: ______________________________    Date: __________________"
    )
    return save(doc, "05_Draft_Informed_Consent_Form.docx")


if __name__ == "__main__":
    paths = [
        create_meeting_pack(),
        create_cover_letter(),
        create_protocol(),
        create_pis(),
        create_icf(),
    ]
    for path in paths:
        print(path)
