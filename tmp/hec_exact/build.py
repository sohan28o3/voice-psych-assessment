from copy import deepcopy
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
from io import BytesIO

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH as Align
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt

HERE = Path(__file__).parent
OUT = Path("output/docx/hec_study_forms")
TITLE = "A Comparative Study of Voice-Based and Conventional PSS-10 Administration"
CAMPUS = "BITS Pilani, K. K. Birla Goa Campus"
ADDRESS = CAMPUS + "\nSouth Goa, India 403726"
PI = "Dr. Sujith Thomas"
EMAIL = "sujitht@goa.bits-pilani.ac.in"
PHONE = "+91-832-2580-226"
PI_ADDRESS = PI + ", Assistant Professor\nD-158, Computer Science and Information Systems\n" + ADDRESS + "\n" + PHONE + "\n" + EMAIL


def add(parent, value="", bold=False, size=12, align=None, after=0, before=0):
    p = parent.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.line_spacing = 1
    run = p.add_run(value)
    run.bold = bold
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    return p


def base(left, right, top):
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = Pt(612), Pt(792)
    s.left_margin, s.right_margin = Pt(left), Pt(right)
    s.top_margin, s.bottom_margin = Pt(top), Pt(55)
    style = d.styles["Normal"]
    style.font.name, style.font.size = "Times New Roman", Pt(12)
    return d


def numbered(d, n, heading, body="", protocol=False, inline=True):
    p = add(d, "", after=7 if protocol else 12)
    if protocol:
        f = p.paragraph_format
        f.left_indent, f.first_line_indent = Pt(18), Pt(-18)
        f.tab_stops.add_tab_stop(Pt(18))
        p.add_run(f"{n}.\t").font.size = Pt(10)
    else:
        p.add_run(f"{n}. ").bold = True
    p.add_run(heading).bold = True
    if body:
        p.add_run((" " if inline else "\n") + body)
    return p


def protocol():
    d = base(72, 72, 92)
    s = d.sections[0]
    s.bottom_margin = Pt(48)
    s.header_distance, s.footer_distance = Pt(36), Pt(34)
    p = s.header.paragraphs[0]
    p.alignment = Align.CENTER
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1
    r = p.add_run("BITS Pilani K.K. Birla Goa Campus:\nHuman Ethical Committee (HEC) for Research with Human\nSubjects/Participants")
    r.bold, r.font.name, r.font.size = True, "Times New Roman", Pt(16)
    p = s.footer.paragraphs[0]
    p.alignment = Align.CENTER
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    p._p.append(field)
    add(d, "Annexure - I", True, align=Align.RIGHT, after=16)
    add(d, "INSTITUTE HUMAN ETHICS COMMITTEE PROTOCOL FORM", True, align=Align.CENTER, after=29)

    def item(n, h, b="", inline=True):
        p = numbered(d, n, h, b, protocol=True, inline=inline)
        if n in (6, 14):
            p.paragraph_format.page_break_before = True
        return p

    def sub(h, b):
        p = add(d, "", after=10)
        p.paragraph_format.left_indent = Pt(18)
        p.paragraph_format.keep_together = True
        if h == "Procedure:":
            p.paragraph_format.page_break_before = True
        p.add_run(h + "\n").underline = True
        p.add_run(b)

    item(1, "General Information:", f"\nPrincipal Investigator: {PI}\nTitle: {TITLE}\nDate of Submission: [To be entered by the PI]\nDuration: Approximately three months (proposed December 2026 to February 2027, subject to HEC clearance)", False)
    item(2, "Abstract:", "This study will compare an app that administers the 10-item Perceived Stress Scale (PSS-10) by voice with conventional pen-and-paper administration. The PSS-10 asks how often respondents experienced thoughts and feelings about stress during the past month. Each participant will complete both modes in one language in one visit, with randomised order and a short neutral task between modes. The target is 72 adults: 30 English, 30 Hindi and 12 Telugu. We will estimate agreement between total scores, report item-level agreement, and examine voice recognition and ease of use. The Telugu results will be exploratory.", False)
    item(3, "Purpose, Methods and Procedures:")
    sub("Purpose:", "Determine how closely voice and paper PSS-10 scores agree when adults complete both modes in the same language. Secondary objectives are to examine item-level matches, first-pass voice recognition, retries and self-reported usability.")
    sub("Research methods:", "Within-participant method comparison. Each adult takes part once in English, Hindi or Telugu. A pre-generated random allocation list balances voice-first and paper-first sequences within each language. Within each language, the same PSS-10 wording, recall period, item order, response options and scoring will be used in both modes. The PI will confirm the exact versions and permissions before use.")
    sub("Procedure:", "The session takes 20–25 minutes in person at BITS Pilani, K. K. Birla Goa Campus. After written consent, participants receive a study code and complete a short form covering age band, language choice and frequency of language use. They complete the first PSS-10, a three-minute symbol-matching task without feedback, the second PSS-10, and a brief usability and preference form. A short debrief follows. Scores and stress categories are hidden throughout.")
    sub("Voice procedure:", "The app displays the question, plays it aloud and captures speech only while the recording indicator is visible. Participants speak a number from 0 to 4 and can confirm or retry the detected answer. An authorised, language-proficient researcher independently notes the first spoken number before seeing the app output or hearing its read-back. Only a coded item-level reference value or an unclear flag is recorded by the observer.")
    sub("Usability:", "After both modes, participants rate how easy it was to understand the spoken questions, answer by voice and tell whether the app captured the intended answer. Each uses a five-point agreement scale. Participants also indicate a preference for voice, paper or neither.")
    item(4, "Details of Drug and/or Therapy:", "No drug, therapy or clinical intervention is involved.")
    item(5, "Subject Selection:", "Adults aged 18 years or older who can independently read, hear and speak the chosen study language are eligible. Recruitment will primarily reach the college community through email and WhatsApp invitations with private sign-up. Adults from other age groups may also participate if eligible. Thirty English, 30 Hindi and 12 Telugu paired sessions are sought, with 15, 15 and six per administration order in the respective languages. These are feasibility targets.")
    item(6, "Risks:", "Questions about stress may cause mild discomfort. Voice clips sent to a transcription provider and retained research records introduce confidentiality risks. Participants may pause or end the session at any time. The session researcher will offer a break or end the session on request and provide the approved campus support contact if needed.")
    item(7, "Benefits:", "No direct benefit is expected. Findings may inform research on voice questionnaire administration and improve the study app.")
    item(8, "Risk-Benefit Ratio:", "Anticipated risks are limited to possible mild discomfort and confidentiality risks. Voluntary participation, separate storage of identity records and coded data, brief audio capture, and restricted access are planned to reduce those risks.")
    item(9, "Compensation or Costs to Subjects:", "There is no monetary compensation. No study fee will be charged.")
    item(10, "Disclosure of Personal and Financial Interest in the Research Study and/or Sponsor:", "The study is unfunded. [PI to confirm the personal and financial interest declaration.]")
    item(11, "Obtaining Informed Consent:", "The PI or an authorised researcher will provide the information sheet in a language the participant understands, allow questions and obtain a paper or electronic signature before study procedures. Participants receive a copy. No item can be skipped within a completed assessment. Participants may stop without giving a reason and may request deletion using their study code within 30 days of their session. The PI will confirm witness and electronic signature procedures.")
    item(12, "Research Personnel:", PI + ", Assistant Professor, Computer Science and Information Systems, " + CAMPUS + ". The PI will confirm who is authorised to obtain consent, conduct sessions and observe spoken responses in each language.")
    item(13, "Statistical Analysis:", "Use complete pairs to estimate agreement in English and Hindi separately. Report the mean voice-minus-paper difference and Bland–Altman limits of agreement with confidence intervals, examine differences by administration order and summarise Telugu descriptively. Report incomplete sessions and available reasons. Secondary outcomes are exact voice–paper matches by item, first-pass recognition against clear observer-coded answers (including no app interpretation as a failure), unclear observer judgments, retries, final confirmations and usability responses. The study estimates agreement and has no prespecified equivalence claim.")
    item(14, "Storage and Maintenance of Data:", "Coded data include paper answers, scores, background and usability responses, observer notes, transcripts and limited recognition logs. Keep paper in locked storage and digital data in encrypted institutional storage with PI-controlled access. The study system will be configured to avoid retaining raw audio. Response clips are sent to Sarvam AI for transcription. The PI will verify effective provider retention, training, processing location and deletion options before recruitment. [Institutional storage and retention schedules to be confirmed.]")
    item(15, "Maintenance of Confidentiality:", "Store signed consent and scheduling details separately from coded responses and restrict access to authorised personnel. Give participants their study code and accept deletion requests within 30 days. Remove identifiable-by-code research records from paper, app and analysis files as applicable, and document backup and provider limitations. Finalise the analysis dataset after the last withdrawal period ends. Report aggregate findings and restrict coded transcript review to recognition-error analysis and app improvement within this project.")
    item(16, "Sources of Funding:", "None.")
    item(17, "Other Ethical Issues:", "The questionnaire is used for research and individual scores or categories are withheld. Confirm the study room, language versions and instrument permissions, campus support and HEC contacts, and the operational data-handling arrangements before recruitment.")
    add(d, "List of enclosures:", True, after=9).paragraph_format.keep_with_next = True
    table = d.add_table(rows=0, cols=3)
    table.style = "Table Grid"
    table.autofit = False
    for col, width in zip(table.columns, [31, 304, 119]):
        col.width = Pt(width)
    entries = [
        ("", "", "Write “Yes” if submitted and “NA” if not applicable"),
        ("1", "Consent letter from collaborators if the application was not signed by them", "NA"),
        ("2", "Consent letter from participating medical/health centre if applicable", "NA"),
        ("3", "Approval of study protocol by the IEC of the participating medical centre", "NA"),
        ("4", "Sample questionnaire (in English and its translation in local language as applicable)", "Pending"),
        ("5", "Template of the informed consent form (in English and its translation in local language as applicable)", "Included in draft pack"),
        ("6", "Any other document(s): Information sheet, recruitment and session materials, observer sheet and usability form", "Information sheet included. Others pending."),
    ]
    for values in entries:
        row = table.add_row()
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        for i, value in enumerate(values):
            row.cells[i].width = table.columns[i].width
            row.cells[i].text = value
            if i == 2 and values[0] and value in ("NA", "Pending"):
                row.cells[i].paragraphs[0].alignment = Align.CENTER
    table.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))
    d.save(OUT / "01_HEC_Protocol_Form.docx")


EN_INFO = """Study Title:|{title}
Invitation Paragraph:|You are invited to take part in a research study. Please read this sheet and ask us about anything that is unclear. Take the time you need to decide whether to join.
What is the purpose of this study?|We want to find out how closely answers and scores agree when the same ten questions about perceived stress are answered by voice and on paper.
Why have I been chosen?|You may take part if you are at least 18 and can independently read, hear and speak the study language you choose: English, Hindi or Telugu.
Do I have to take part?|Taking part is voluntary. You may decline or stop at any time without giving a reason.
What will happen to me if I take part?|You will receive this sheet and be asked to sign a consent form. You will attend one in-person visit at BITS Pilani, K. K. Birla Goa Campus, lasting about 20–25 minutes. There is no payment or study fee.
What do I have to do?|You will answer a short background form, complete the questionnaire by voice and on paper in an order decided by chance, do a three-minute symbol-matching task between the two, and answer a few questions about ease of use. The researcher will explain the study at the end.
What is the procedure that is being tested?|In the voice version, each question appears on screen and is read aloud. You say a number from 0 to 4. The microphone captures your response while the recording symbol is visible. Sarvam AI receives the clip to turn it into text. A researcher who understands the language also notes the first number you say to check how well the app heard it.
What are the interventions involved in the study?|There are no drugs, treatments or clinical interventions. You will not be shown a stress score or category.
What are the likely side effects of taking part in the study?|Some questions may make you feel mildly uncomfortable as you think about stress in the past month.
What are the possible disadvantages and risks of taking part?|There is a risk of loss of privacy if someone gains unauthorised access to voice clips or study records. We limit audio capture to spoken responses and restrict access to the records.
What are the possible benefits of taking part?|There is no expected direct benefit. Your participation may help us understand how well voice questionnaires work and improve the app.
What if something goes wrong?|You can ask for a break or stop the session. You must answer every item to complete an assessment. If you would rather leave an item unanswered, you can stop. The researcher can provide the campus support contact if needed.
Will my taking part in this study be kept confidential?|Paper answers, scores, background and usability answers, observer notes, transcripts and relevant app logs are kept under a study code. Consent forms and any scheduling contacts are kept separately. The study team plans to keep no raw audio files. Ask the PI for details on Sarvam AI’s handling of audio. To request deletion of your research records, contact the PI with your code within 30 days of your session.
What will happen to the results of the research study?|Reports and publications will present group results. The research team may review coded transcripts to understand recognition errors and improve the app within this project.
Contact for further information:|Contact the principal investigator for questions or deletion requests. Contact the Human Ethical Committee for questions about your rights as a participant."""

HI_INFO = """अध्ययन का शीर्षक:|{title}
आमंत्रण:|आपको एक शोध अध्ययन में भाग लेने के लिए आमंत्रित किया जा रहा है। कृपया यह जानकारी पढ़ें और जो बात स्पष्ट न हो उसके बारे में पूछें। आप निर्णय लेने के लिए समय ले सकते हैं।
इस अध्ययन का उद्देश्य क्या है?|हम जानना चाहते हैं कि महसूस किए गए तनाव के बारे में वही दस प्रश्न बोलकर और कागज़ पर भरने से मिले उत्तर और अंक कितने मेल खाते हैं।
मुझे क्यों चुना गया है?|यदि आपकी उम्र कम से कम 18 वर्ष है और आप चुनी गई भाषा (अंग्रेज़ी, हिंदी या तेलुगु) को खुद पढ़ सकते हैं, सुनकर समझ सकते हैं और बोल सकते हैं, तो आप भाग ले सकते हैं।
क्या मुझे भाग लेना होगा?|भाग लेना आपकी इच्छा पर है। आप भाग लेने से मना कर सकते हैं या बिना कारण बताए किसी भी समय रुक सकते हैं।
भाग लेने पर क्या होगा?|आपको यह सूचना पत्र दिया जाएगा और सहमति पत्र पर हस्ताक्षर करने को कहा जाएगा। आपको BITS Pilani, K. K. Birla Goa Campus में एक बार आना होगा। सत्र लगभग 20–25 मिनट का है। भाग लेने के लिए कोई शुल्क या भुगतान नहीं है।
मुझे क्या करना होगा?|आप अपनी उम्र और भाषा के बारे में कुछ छोटे प्रश्नों के उत्तर देंगे। आप प्रश्नावली एक बार बोलकर और एक बार कागज़ पर भरेंगे। क्रम संयोग से तय होगा। बीच में तीन मिनट का चिह्न मिलाने का कार्य होगा। अंत में आप उपयोग में आसानी से जुड़े कुछ प्रश्नों के उत्तर देंगे और शोधकर्ता अध्ययन के बारे में बताएँगे।
किस प्रक्रिया की जाँच की जा रही है?|आवाज़ वाले तरीके में प्रश्न स्क्रीन पर दिखता है और सुनाया जाता है। आप 0 से 4 तक कोई एक संख्या बोलते हैं। रिकॉर्डिंग का चिह्न दिखते समय माइक्रोफ़ोन उत्तर रिकॉर्ड करता है। आवाज़ को लिखित पाठ में बदलने के लिए क्लिप Sarvam AI को भेजी जाती है। भाषा समझने वाला शोधकर्ता भी आपकी पहली बोली हुई संख्या लिखता है ताकि ऐप की पहचान की जाँच की जा सके।
क्या इसमें कोई उपचार या चिकित्सीय हस्तक्षेप है?|कोई दवा, उपचार या चिकित्सीय हस्तक्षेप नहीं है। आपको तनाव का अंक या श्रेणी नहीं दिखाई जाएगी।
भाग लेने से क्या असर हो सकता है?|पिछले महीने के तनाव के बारे में सोचकर कुछ लोग थोड़ी असहजता महसूस कर सकते हैं।
भाग लेने के संभावित नुकसान या जोखिम क्या हैं?|यदि किसी अनधिकृत व्यक्ति को आवाज़ की क्लिप या अध्ययन रिकॉर्ड मिल जाएँ, तो गोपनीयता प्रभावित हो सकती है। रिकॉर्डिंग केवल बोले गए उत्तरों तक सीमित है और रिकॉर्ड तक पहुँच सीमित रखी जाएगी।
भाग लेने के संभावित लाभ क्या हैं?|आपको सीधे लाभ की उम्मीद नहीं है। आपके भाग लेने से पता चल सकता है कि आवाज़ वाली प्रश्नावली कितनी अच्छी तरह काम करती है और ऐप में क्या सुधार हो सकते हैं।
अगर कोई परेशानी हो तो क्या करें?|आप विराम माँग सकते हैं या सत्र रोक सकते हैं। किसी आकलन को पूरा करने के लिए सभी प्रश्नों का उत्तर देना होगा। यदि आप किसी प्रश्न का उत्तर नहीं देना चाहते, तो रुक सकते हैं। आवश्यकता होने पर शोधकर्ता परिसर की सहायता सेवा का संपर्क दे सकते हैं।
क्या मेरा भाग लेना गोपनीय रहेगा?|कागज़ के उत्तर, अंक, पृष्ठभूमि और उपयोग से जुड़े उत्तर, शोधकर्ता के नोट, लिखित प्रतिलेख और ज़रूरी ऐप लॉग अध्ययन कोड के तहत रखे जाएँगे। सहमति पत्र और समय तय करने के लिए लिए गए संपर्क विवरण अलग रखे जाएँगे। शोध दल मूल ऑडियो फ़ाइलें अपने पास नहीं रखेगा। Sarvam AI द्वारा ऑडियो के उपयोग के बारे में मुख्य शोधकर्ता से पूछें। रिकॉर्ड हटाने का अनुरोध सत्र के 30 दिनों के भीतर अपना अध्ययन कोड देकर कर सकते हैं।
अध्ययन के परिणामों का क्या होगा?|रिपोर्ट और प्रकाशन में समूह के परिणाम दिए जाएँगे। शोध दल इसी परियोजना में ऐप की पहचान की गलतियाँ समझने और ऐप सुधारने के लिए कोड वाले प्रतिलेख देख सकता है।
अधिक जानकारी के लिए संपर्क:|प्रश्न या रिकॉर्ड हटाने के अनुरोध के लिए मुख्य शोधकर्ता से संपर्क करें। प्रतिभागी के रूप में अपने अधिकारों से जुड़े प्रश्नों के लिए मानव नैतिकता समिति से संपर्क करें।"""

TE_INFO = """అధ్యయనం పేరు:|{title}
ఆహ్వానం:|ఈ పరిశోధనలో పాల్గొనడానికి మిమ్మల్ని ఆహ్వానిస్తున్నాము. దయచేసి ఈ పత్రాన్ని చదవండి. ఏదైనా స్పష్టంగా లేకపోతే అడగండి. పాల్గొనాలా వద్దా అని నిర్ణయించుకోవడానికి మీకు కావాల్సినంత సమయం తీసుకోవచ్చు.
ఈ అధ్యయనం ఉద్దేశ్యం ఏమిటి?|అనుభవించిన ఒత్తిడి గురించి ఒకే పది ప్రశ్నలకు గొంతుతో, కాగితంపై ఇచ్చిన జవాబులు మరియు స్కోర్లు ఎంతవరకు సరిపోతాయో తెలుసుకోవాలనుకుంటున్నాము.
నన్ను ఎందుకు ఆహ్వానించారు?|మీ వయస్సు కనీసం 18 సంవత్సరాలు ఉండి, మీరు ఎంచుకున్న ఇంగ్లీష్, హిందీ లేదా తెలుగు భాషను స్వయంగా చదవగలిగి, విని అర్థం చేసుకుని మాట్లాడగలిగితే పాల్గొనవచ్చు.
నేను తప్పనిసరిగా పాల్గొనాలా?|పాల్గొనడం పూర్తిగా మీ ఇష్టం. మీరు పాల్గొనడానికి నిరాకరించవచ్చు లేదా కారణం చెప్పకుండా ఎప్పుడైనా ఆపవచ్చు.
పాల్గొంటే ఏమి జరుగుతుంది?|ఈ సమాచార పత్రం మీకు ఇస్తాము. సమ్మతి పత్రంపై సంతకం చేయమని అడుగుతాము. BITS Pilani, K. K. Birla Goa Campusలో సుమారు 20–25 నిమిషాల పాటు ఒకసారి ప్రత్యక్షంగా పాల్గొంటారు. పాల్గొనడానికి రుసుము లేదా పారితోషికం లేదు.
నేను ఏమి చేయాలి?|మీ వయస్సు, భాషా వాడకం గురించి కొన్ని చిన్న ప్రశ్నలకు జవాబిస్తారు. ప్రశ్నాపత్రాన్ని ఒకసారి గొంతుతో, మరోసారి కాగితంపై పూర్తి చేస్తారు. ఏది ముందో యాదృచ్ఛికంగా నిర్ణయిస్తాము. మధ్యలో మూడు నిమిషాల పాటు గుర్తులను జత చేసే పని చేస్తారు. చివర్లో వాడుక సౌలభ్యం గురించి కొన్ని ప్రశ్నలకు జవాబిస్తారు. అనంతరం పరిశోధకుడు అధ్యయనం గురించి వివరిస్తారు.
ఏ విధానాన్ని పరీక్షిస్తున్నారు?|గొంతుతో జవాబిచ్చే విధానంలో ప్రతి ప్రశ్న తెరపై కనిపిస్తుంది, వినిపిస్తుంది. మీరు 0 నుంచి 4 వరకు ఒక సంఖ్యను పలుకుతారు. రికార్డింగ్ గుర్తు కనిపించే సమయంలో మైక్రోఫోన్ మీ జవాబును రికార్డు చేస్తుంది. మాటను వచనంగా మార్చడానికి ఆ క్లిప్‌ను Sarvam AIకి పంపుతాము. యాప్ ఎంత బాగా గుర్తించిందో తెలుసుకోవడానికి ఆ భాష తెలిసిన పరిశోధకుడు మీరు మొదట పలికిన సంఖ్యను కూడా నమోదు చేస్తారు.
ఈ అధ్యయనంలో చికిత్స ఉందా?|మందులు, చికిత్స లేదా వైద్యపరమైన జోక్యం ఉండదు. మీకు ఒత్తిడి స్కోరు లేదా వర్గం చూపించము.
పాల్గొనడం వల్ల ఎలాంటి ప్రభావాలు ఉండవచ్చు?|గత నెలలో అనుభవించిన ఒత్తిడి గురించి ఆలోచించడం కొందరికి స్వల్ప అసౌకర్యం కలిగించవచ్చు.
పాల్గొనడం వల్ల ఉండే ప్రమాదాలు ఏమిటి?|అనుమతి లేని వ్యక్తికి గొంతు క్లిప్‌లు లేదా అధ్యయన రికార్డులు అందితే గోప్యతకు భంగం కలగవచ్చు. మాట్లాడిన జవాబులను మాత్రమే రికార్డు చేస్తాము. రికార్డులు చూడగల వ్యక్తులను పరిమితం చేస్తాము.
పాల్గొనడం వల్ల ప్రయోజనాలు ఏమిటి?|మీకు ప్రత్యక్ష ప్రయోజనం ఉంటుందని ఆశించడం లేదు. గొంతుతో ప్రశ్నాపత్రం ఎంత బాగా పనిచేస్తుందో తెలుసుకోవడానికి, యాప్‌ను మెరుగుపరచడానికి మీ భాగస్వామ్యం సహాయపడవచ్చు.
ఏదైనా ఇబ్బంది వస్తే ఏమి చేయాలి?|విరామం అడగవచ్చు లేదా సత్రాన్ని ఆపవచ్చు. ఒక ప్రశ్నాపత్రం పూర్తి చేయాలంటే అన్ని ప్రశ్నలకు జవాబివ్వాలి. ఏదైనా ప్రశ్నకు జవాబివ్వకూడదనుకుంటే ఆపవచ్చు. అవసరమైతే పరిశోధకుడు క్యాంపస్ సహాయ సేవ సంప్రదింపు వివరాలు ఇస్తారు.
నేను పాల్గొన్న విషయం గోప్యంగా ఉంటుందా?|కాగితంపై జవాబులు, స్కోర్లు, నేపథ్య వివరాలు, వాడుక అభిప్రాయాలు, పరిశోధకుడి నోట్లు, లిఖిత ప్రతులు, సంబంధిత యాప్ లాగ్‌లను అధ్యయన కోడ్‌తో ఉంచుతాము. సమ్మతి పత్రాలు, సత్రం ఏర్పాటు కోసం తీసుకున్న సంప్రదింపు వివరాలను వేరుగా ఉంచుతాము. పరిశోధన బృందం ముడి ఆడియో ఫైళ్లను ఉంచుకోదు. Sarvam AI ఆడియోను ఎలా నిర్వహిస్తుందో ప్రధాన పరిశోధకుడిని అడగండి. మీ అధ్యయన రికార్డులు తొలగించమని కోరాలంటే, సత్రం జరిగిన 30 రోజులలో మీ కోడ్‌తో ప్రధాన పరిశోధకుడిని సంప్రదించండి.
అధ్యయనం ఫలితాలను ఎలా ఉపయోగిస్తారు?|నివేదికలు, ప్రచురణల్లో సమూహ ఫలితాలను చూపిస్తాము. ఈ ప్రాజెక్టులో గొంతు గుర్తింపు లోపాలను తెలుసుకుని యాప్‌ను మెరుగుపరచడానికి పరిశోధన బృందం కోడ్‌తో ఉన్న లిఖిత ప్రతులను పరిశీలించవచ్చు.
మరింత సమాచారం కోసం సంప్రదించండి:|ప్రశ్నలు అడగడానికి లేదా రికార్డుల తొలగింపు కోసం ప్రధాన పరిశోధకుడిని సంప్రదించండి. పాల్గొనేవారి హక్కుల గురించి మానవ నైతికత కమిటీని సంప్రదించండి."""


def set_script(run, language):
    if language == "en":
        return
    rpr = run._r.get_or_add_rPr()
    fonts = rpr.rFonts
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        rpr.insert(0, fonts)
    fonts.set(qn("w:cs"), "Nirmala UI")
    fonts.set(qn("w:eastAsia"), "Nirmala UI")
    for tag, value in (("szCs", str(round((run.font.size.pt if run.font.size else 12) * 2))), ("lang", "hi-IN" if language == "hi" else "te-IN")):
        e = OxmlElement(f"w:{tag}")
        e.set(qn("w:val"), value)
        if tag == "lang":
            e.set(qn("w:bidi"), value)
        rpr.append(e)
    if run.bold:
        rpr.append(OxmlElement("w:bCs"))


def info():
    d = base(81, 60, 72)
    blocks = [
        ("en", "Participant Information Document", "English", EN_INFO, "Principal Investigator", "Human Ethical Committee contact: [Confirm before use]"),
        ("hi", "प्रतिभागी सूचना पत्र", "हिंदी", HI_INFO, "मुख्य शोधकर्ता", "मानव नैतिकता समिति का संपर्क: [उपयोग से पहले पुष्टि करें]"),
        ("te", "పాల్గొనేవారి సమాచార పత్రం", "తెలుగు", TE_INFO, "ప్రధాన పరిశోధకుడు", "మానవ నైతికత కమిటీ సంప్రదింపు: [ఉపయోగానికి ముందు నిర్ధారించాలి]"),
    ]
    for index, (lang, heading, label, body, pi_label, hec_label) in enumerate(blocks):
        p = add(d, CAMPUS, True, 14, Align.CENTER, after=12)
        p.paragraph_format.page_break_before = bool(index)
        p = add(d, heading, True, 14, Align.CENTER, after=12)
        p.runs[0].underline = True
        set_script(p.runs[0], lang)
        p = add(d, label, True, after=12)
        set_script(p.runs[0], lang)
        for n, line in enumerate(body.format(title=TITLE).splitlines(), 1):
            question, answer = line.split("|")
            p = numbered(d, n, question, answer)
            if n == 10:
                p.paragraph_format.page_break_before = True
            for r in p.runs:
                set_script(r, lang)
        p = add(d, f"{pi_label}: {PI}\n{EMAIL}\n{PHONE}\n\n{hec_label}", True)
        set_script(p.runs[0], lang)
    d.save(OUT / "02_Participant_Information_Document.docx")


CONSENT = [
    ("en", [
        "PARTICIPANT’S CONSENT FORM", "(For Use in Collection of Behavioural Data)",
        "About the Project:",
        "This study compares answering the same ten questions about perceived stress by voice and on paper. I will complete both versions in one in-person session of about 20–25 minutes, do a brief task between them and answer questions about ease of use. A researcher will note my first spoken answer for each question. I will not be shown my score or category.",
        "I have read and understood the Participant Information Document and had a chance to ask questions. I understand that participation is voluntary, that some questions may cause mild discomfort, and that I can stop at any time without giving a reason.",
        "I agree to the recording of my spoken responses while the recording indicator is visible and to clips being sent to Sarvam AI for transcription. I understand that the study team will keep coded records, including transcripts, and will keep this signed form separately. Coded transcripts may be reviewed to improve the app within this project. Reports and publications will present group results.",
        "I can request deletion of my research records by contacting the principal investigator with my study code within 30 days of my session. I voluntarily agree to take part.",
        "There will be no monetary compensation for participation.",
        "Participant’s signature", "Participant’s name:", "Witness’s signature (if applicable)", "Witness’s name:", "Date",
        "Project Title", "Name and Complete Address of the Project Implementing Agency", "Name, Address and Telephone Number of the Principal Investigator",
    ]),
    ("hi", [
        "प्रतिभागी सहमति पत्र", "(व्यवहार संबंधी जानकारी एकत्र करने के लिए)",
        "अध्ययन के बारे में:",
        "इस अध्ययन में तनाव के बारे में वही दस प्रश्न बोलकर और कागज़ पर भरने की तुलना की जाएगी। लगभग 20–25 मिनट के एक सत्र में मैं दोनों तरीके पूरे करूँगा/करूँगी, बीच में एक छोटा कार्य करूँगा/करूँगी और उपयोग की आसानी से जुड़े प्रश्नों के उत्तर दूँगा/दूँगी। शोधकर्ता हर प्रश्न के लिए मेरी पहली बोली हुई संख्या लिखेंगे। मुझे मेरा अंक या श्रेणी नहीं दिखाई जाएगी।",
        "मैंने प्रतिभागी सूचना पत्र पढ़ा और समझा है। मुझे प्रश्न पूछने का अवसर मिला है। मैं समझता/समझती हूँ कि भाग लेना मेरी इच्छा पर है, कुछ प्रश्नों से थोड़ी असहजता हो सकती है और मैं बिना कारण बताए किसी भी समय रुक सकता/सकती हूँ।",
        "रिकॉर्डिंग का चिह्न दिखने पर मेरे बोले गए उत्तर रिकॉर्ड करने और उन्हें लिखित पाठ में बदलने के लिए Sarvam AI को भेजने पर मैं सहमत हूँ। शोध दल लिखित प्रतिलेख सहित रिकॉर्ड अध्ययन कोड से रखेगा और यह हस्ताक्षरित पत्र अलग रखेगा। इसी परियोजना में ऐप सुधारने के लिए कोड वाले प्रतिलेख देखे जा सकते हैं। रिपोर्ट और प्रकाशन में समूह के परिणाम दिए जाएँगे।",
        "मैं सत्र के 30 दिनों के भीतर मुख्य शोधकर्ता को अपना अध्ययन कोड देकर अपने शोध रिकॉर्ड हटाने का अनुरोध कर सकता/सकती हूँ। मैं अपनी इच्छा से भाग लेने के लिए सहमत हूँ।",
        "भाग लेने के लिए कोई भुगतान नहीं मिलेगा।",
        "प्रतिभागी के हस्ताक्षर", "प्रतिभागी का नाम:", "गवाह के हस्ताक्षर (यदि लागू हो)", "गवाह का नाम:", "तारीख",
        "अध्ययन का शीर्षक", "अध्ययन करने वाली संस्था का नाम और पूरा पता", "मुख्य शोधकर्ता का नाम, पता और फ़ोन नंबर",
    ]),
    ("te", [
        "పాల్గొనేవారి సమ్మతి పత్రం", "(ప్రవర్తనకు సంబంధించిన వివరాల సేకరణ కోసం)",
        "అధ్యయనం గురించి:",
        "ఒత్తిడి గురించి ఒకే పది ప్రశ్నలకు గొంతుతో, కాగితంపై జవాబివ్వడాన్ని ఈ అధ్యయనం పోలుస్తుంది. సుమారు 20–25 నిమిషాల ఒక ప్రత్యక్ష సత్రంలో నేను రెండు విధానాలనూ పూర్తి చేస్తాను. మధ్యలో ఒక చిన్న పని చేస్తాను. వాడుక సౌలభ్యం గురించి కొన్ని ప్రశ్నలకు జవాబిస్తాను. ప్రతి ప్రశ్నకు నేను మొదట పలికిన సంఖ్యను పరిశోధకుడు నమోదు చేస్తారు. నాకు నా స్కోరు లేదా వర్గం చూపించరు.",
        "పాల్గొనేవారి సమాచార పత్రాన్ని చదివి అర్థం చేసుకున్నాను. ప్రశ్నలు అడిగే అవకాశం నాకు లభించింది. పాల్గొనడం నా ఇష్టమని, కొన్ని ప్రశ్నలు స్వల్ప అసౌకర్యాన్ని కలిగించవచ్చని, కారణం చెప్పకుండా ఎప్పుడైనా ఆపవచ్చని అర్థం చేసుకున్నాను.",
        "రికార్డింగ్ గుర్తు కనిపించే సమయంలో నా మాటలను రికార్డు చేయడానికి, వాటిని వచనంగా మార్చేందుకు Sarvam AIకి పంపడానికి అంగీకరిస్తున్నాను. లిఖిత ప్రతులతో సహా నా అధ్యయన రికార్డులను కోడ్‌తో ఉంచుతారని, ఈ సంతకం చేసిన పత్రాన్ని వేరుగా ఉంచుతారని అర్థం చేసుకున్నాను. ఈ ప్రాజెక్టులో యాప్‌ను మెరుగుపరచడానికి కోడ్ ఉన్న లిఖిత ప్రతులను పరిశీలించవచ్చు. నివేదికల్లో, ప్రచురణల్లో సమూహ ఫలితాలు చూపిస్తారు.",
        "సత్రం జరిగిన 30 రోజులలో నా అధ్యయన కోడ్‌తో ప్రధాన పరిశోధకుడిని సంప్రదించి నా పరిశోధన రికార్డులు తొలగించమని కోరవచ్చు. స్వచ్ఛందంగా పాల్గొనడానికి అంగీకరిస్తున్నాను.",
        "పాల్గొన్నందుకు పారితోషికం ఉండదు.",
        "పాల్గొనేవారి సంతకం", "పాల్గొనేవారి పేరు:", "సాక్షి సంతకం (వర్తిస్తే)", "సాక్షి పేరు:", "తేదీ",
        "అధ్యయనం పేరు", "అధ్యయనం నిర్వహించే సంస్థ పేరు, పూర్తి చిరునామా", "ప్రధాన పరిశోధకుడి పేరు, చిరునామా, ఫోన్ నంబరు",
    ]),
]


def consent():
    raw = (HERE / "consent-template.docx").read_bytes()
    assert sha256(raw).hexdigest() == "529f446f071f4d37540fd7ac5a9c4161b44fcbbea125254bc7dc1d50dd976174"
    d = Document(BytesIO(raw))
    body = d._element.body
    slots = [deepcopy(e) for e in body if e.tag != qn("w:sectPr")]
    for child in list(body):
        if child.tag != qn("w:sectPr"):
            body.remove(child)
    for index, (lang, values) in enumerate(CONSENT):
        for el in slots:
            body.sectPr.addprevious(deepcopy(el))
        offset = index * 14
        p = d.paragraphs[offset:offset + 22]
        t = d.tables[index]
        for i, text in {0: values[0], 1: values[1], 3: values[2], 4: values[3], 11: values[4], 12: values[5], 13: values[6], 14: values[7], 16: values[8] + "\t" + values[12], 17: values[9], 19: values[10] + "\t" + values[12], 20: values[11]}.items():
            p[i].clear()
            r = p[i].add_run(text)
            r.font.name, r.font.size = "Times New Roman", Pt(14 if i == 0 else 12)
            r.bold = i in (0, 1)
            set_script(r, lang)
            p[i].paragraph_format.space_after = Pt(6 if i in (4, 11, 12, 13, 14) else 0)
        p[0].paragraph_format.page_break_before = bool(index)
        for i in (16, 19):
            p[i].paragraph_format.tab_stops.clear_all()
            p[i].paragraph_format.tab_stops.add_tab_stop(Pt(365))
            p[i].paragraph_format.space_before = Pt(8)
        for row, label, value in zip(t.rows, values[13:], (TITLE, ADDRESS, PI_ADDRESS)):
            if lang != "en":
                lp = row.cells[0].paragraphs[0]
                lp.clear()
                r = lp.add_run(label)
                r.font.name, r.font.size = "Times New Roman", Pt(12)
                set_script(r, lang)
            right = row.cells[1].paragraphs[0]
            right.alignment = Align.LEFT
            r = right.add_run(value)
            r.font.name, r.font.size = "Times New Roman", Pt(12)
        for i in (5, 6, 7, 8, 9, 10, 15, 21):
            p[i]._p.getparent().remove(p[i]._p)
    dest = OUT / "03_Informed_Consent_Form.docx"
    with ZipFile(BytesIO(raw)) as src, ZipFile(dest, "w") as target:
        for entry in src.infolist():
            target.writestr(entry, d._part.blob if entry.filename == "word/document.xml" else src.read(entry))
    with ZipFile(BytesIO(raw)) as src, ZipFile(dest) as target:
        assert all(src.read(n) == target.read(n) for n in src.namelist() if n != "word/document.xml")


if __name__ == "__main__":
    protocol()
    info()
    consent()

