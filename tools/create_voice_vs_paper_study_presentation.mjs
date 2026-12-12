import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "file:///C:/Program%20Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1116-1220-0_26.1116.1220.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs";

const workspaceDir = process.cwd();
const buildDir = path.join(workspaceDir, ".codex-build", "voice-vs-paper-study");
const outputDir = path.join(workspaceDir, "output", "presentation");
const finalPath = path.join(outputDir, "PSS10_Voice_vs_Paper_Study_UROP_4_Slides.pptx");
const skillDir = "C:\\Users\\sohan\\.codex\\plugins\\cache\\openai-primary-runtime\\presentations\\26.1116.12020\\skills\\presentations";
const pythonExecutable = "C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1116-1220-0_26.1116.1220.0_x64__3k8sg7r9htsxt\\dependencies\\python\\python.exe";

const W = 1280;
const H = 720;
const FONT = "Arial";
const C = {
  navy: "#0B1024",
  paper: "#F6F3EB",
  white: "#FFFFFF",
  teal: "#62DFD0",
  violet: "#8F7DFF",
  coral: "#FF8874",
  blue: "#4D7CFF",
  muted: "#B6BED6",
  ink2: "#4B5572",
  rule: "#D8DAE2",
};

function addText(slide, text, left, top, width, height, style = {}, name) {
  const shape = slide.shapes.add({
    geometry: "textbox",
    name,
    position: { left, top, width, height },
    fill: "none",
    line: { style: "solid", fill: "none", width: 0 },
  });
  shape.text = text;
  shape.text.style = {
    fontFamily: FONT,
    fontSize: style.fontSize ?? "20pt",
    color: style.color ?? C.navy,
    bold: style.bold ?? false,
    alignment: style.alignment ?? "left",
    verticalAlignment: style.verticalAlignment ?? "top",
    ...style,
  };
  return shape;
}

function addRect(slide, left, top, width, height, fill, radius = false) {
  return slide.shapes.add({
    geometry: radius ? "roundRect" : "rect",
    position: { left, top, width, height },
    fill,
    line: { style: "solid", fill: "none", width: 0 },
    ...(radius ? { borderRadius: "rounded-xl" } : {}),
  });
}

function addHeader(slide, number, title) {
  addText(slide, title, 80, 50, 1020, 58, {
    fontSize: "34pt", bold: true, color: C.navy,
  });
  addText(slide, String(number).padStart(2, "0"), 1120, 58, 82, 30, {
    fontSize: "14pt", bold: true, color: C.blue, alignment: "right",
  });
  addRect(slide, 80, 124, 1122, 2, C.rule);
}

function addModeBlock(slide, label, x, y, width, color) {
  addRect(slide, x, y, width, 92, color, true);
  addText(slide, label, x + 18, y + 26, width - 36, 40, {
    fontSize: "20pt", bold: true, color: C.navy, alignment: "center",
  });
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await fs.mkdir(buildDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });
  const presentation = Presentation.create({ slideSize: { width: W, height: H } });

  // Slide 1: study title
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.navy;
    addRect(slide, 0, 0, 16, H, C.teal);
    addText(slide, "UROP RESEARCH MEET", 84, 62, 360, 30, {
      fontSize: "12pt", bold: true, color: C.teal,
    });
    addText(slide, "Voice vs Paper\nPSS-10", 84, 150, 750, 178, {
      fontSize: "58pt", bold: true, color: C.white,
    }, "deck-title");
    addText(slide, "A method comparison study", 88, 361, 650, 48, {
      fontSize: "26pt", color: C.muted,
    });

    addText(slide, "VOICE", 88, 493, 230, 42, {
      fontSize: "20pt", bold: true, color: C.teal,
    });
    addText(slide, "vs", 337, 493, 80, 42, {
      fontSize: "20pt", bold: true, color: C.white, alignment: "center",
    });
    addText(slide, "PEN AND PAPER", 438, 493, 320, 42, {
      fontSize: "20pt", bold: true, color: C.coral,
    });

    addText(slide, "18 November 2026\n6:30 PM\nLT1", 1010, 488, 194, 108, {
      fontSize: "16pt", bold: true, color: C.white, alignment: "right",
    });
    addText(slide, "Presenter: [Your Name]", 86, 656, 360, 24, {
      fontSize: "11pt", color: C.muted,
    });

    slide.speakerNotes.text = [
      "Suggested time: 40 seconds.",
      "This project is a comparison study. We want to know whether people give similar PSS-10 answers when they use a voice system and when they use the usual pen-and-paper form. The technology supports the study, but the main question is whether the two methods agree.",
      "Source: 03_Draft_Study_Protocol.docx, protocol synopsis and primary objective."
    ].join("\n\n");
  }

  // Slide 2: research question and rationale
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.paper;
    addHeader(slide, 2, "The research question");

    addText(slide, "Does the voice version give results that agree with the pen-and-paper version?",
      88, 184, 1080, 125, { fontSize: "38pt", bold: true, color: C.navy });

    addRect(slide, 88, 357, 505, 3, C.teal);
    addText(slide, "Why test voice?", 88, 390, 450, 42, {
      fontSize: "23pt", bold: true, color: C.navy,
    });
    addText(slide, "Spoken questions may help people who prefer listening or find text forms difficult.",
      88, 451, 455, 104, { fontSize: "20pt", color: C.ink2 });

    addRect(slide, 679, 357, 505, 3, C.coral);
    addText(slide, "What must be checked?", 679, 390, 450, 42, {
      fontSize: "23pt", bold: true, color: C.navy,
    });
    addText(slide, "The answers and the final score should agree with the standard paper method.",
      679, 451, 455, 104, { fontSize: "20pt", color: C.ink2 });

    addText(slide, "Same person. Same 10 questions. Two ways to answer.",
      88, 624, 1096, 38, { fontSize: "19pt", bold: true, color: C.blue, alignment: "center" });

    slide.speakerNotes.text = [
      "Suggested time: 1 minute.",
      "Voice questionnaires may improve access for people who prefer spoken interaction or have difficulty using text forms. But we cannot assume that the voice version measures the same thing in the same way. We will compare each person's item answers and total score across the two methods.",
      "The main outcome is agreement, not simply correlation.",
      "Source: 03_Draft_Study_Protocol.docx, background, primary objective and analysis plan."
    ].join("\n\n");
  }

  // Slide 3: proposed within-participant counterbalanced design
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.paper;
    addHeader(slide, 3, "Proposed study design");
    addText(slide, "Every participant completes both versions in one session.",
      84, 156, 930, 42, { fontSize: "21pt", color: C.ink2 });

    addText(slide, "GROUP A", 84, 251, 125, 28, {
      fontSize: "12pt", bold: true, color: C.blue,
    });
    addModeBlock(slide, "VOICE PSS-10", 234, 221, 260, C.teal);
    addModeBlock(slide, "NEUTRAL TASK", 520, 221, 260, "#E5E2DA");
    addModeBlock(slide, "PAPER PSS-10", 806, 221, 290, C.coral);

    addText(slide, "GROUP B", 84, 402, 125, 28, {
      fontSize: "12pt", bold: true, color: C.violet,
    });
    addModeBlock(slide, "PAPER PSS-10", 234, 372, 260, C.coral);
    addModeBlock(slide, "NEUTRAL TASK", 520, 372, 260, "#E5E2DA");
    addModeBlock(slide, "VOICE PSS-10", 806, 372, 290, C.teal);

    addText(slide, "Changing the order helps reduce memory and tiredness effects.",
      84, 533, 980, 40, { fontSize: "20pt", bold: true, color: C.navy });
    addText(slide, "Proposed design. Data collection will begin only after ethics approval.",
      84, 627, 1040, 30, { fontSize: "14pt", color: C.ink2 });

    slide.speakerNotes.text = [
      "Suggested time: 1 minute 20 seconds.",
      "This is a within-participant comparison. Every participant completes both methods. In the proposed counterbalanced design, half complete voice first and half complete paper first. A short neutral task separates the two questionnaires. Changing the order helps reduce memory, order and fatigue effects.",
      "The final sample size, distractor duration and recruitment population still need confirmation. Data collection begins only after HEC approval.",
      "Source: 03_Draft_Study_Protocol.docx, study design and procedure sections."
    ].join("\n\n");
  }

  // Slide 4: outcomes and student roles
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.navy;
    addText(slide, "Measures and student work", 82, 56, 900, 56, {
      fontSize: "36pt", bold: true, color: C.white,
    });
    addText(slide, "04", 1120, 62, 82, 30, {
      fontSize: "14pt", bold: true, color: C.teal, alignment: "right",
    });

    addText(slide, "WHAT WE MEASURE", 86, 174, 440, 28, {
      fontSize: "12pt", bold: true, color: C.teal,
    });
    addText(slide, "Do the item answers match?\n\nDo the total scores agree?\n\nHow accurate and easy is the voice method?",
      86, 224, 460, 270, { fontSize: "22pt", bold: true, color: C.white });

    addRect(slide, 622, 168, 2, 350, "#343C58");
    addText(slide, "WHAT STUDENTS DO", 680, 174, 440, 28, {
      fontSize: "12pt", bold: true, color: C.coral,
    });
    addText(slide, "Prepare study materials\n\nHelp run approved sessions\n\nCheck the data and compare the methods",
      680, 224, 460, 270, { fontSize: "22pt", bold: true, color: C.white });

    addRect(slide, 84, 550, 1110, 3, C.teal);
    addText(slide, "Training will be provided", 86, 585, 520, 42, {
      fontSize: "25pt", bold: true, color: C.white,
    });
    addText(slide, "Interested? Speak to us after the presentation.", 86, 640, 760, 32, {
      fontSize: "17pt", color: C.muted,
    });

    slide.speakerNotes.text = [
      "Suggested time: 2 minutes.",
      "At item level, we will study how often the answers agree and use an ordinal agreement measure such as weighted kappa. For the total PSS-10 score, the draft plan uses an intraclass correlation and Bland-Altman analysis. We will also measure speech recognition errors, completion time, missing answers and usability.",
      "Students can help prepare approved materials, run supervised study sessions after ethics approval, clean the data and compare the two methods. The work combines human-participant research, speech technology and data analysis. Training will be provided.",
      "Source: 03_Draft_Study_Protocol.docx, outcomes and analysis section; 04_Draft_Participant_Information_Sheet.docx."
    ].join("\n\n");
  }

  for (const [index, slide] of presentation.slides.items.entries()) {
    await writeBlob(path.join(buildDir, `slide-${index + 1}.png`), await presentation.export({ slide, format: "png", scale: 1 }));
  }
  await writeBlob(path.join(buildDir, "montage.webp"), await presentation.export({ format: "webp", montage: true }));

  const candidatePath = path.join(buildDir, "candidate.pptx");
  await (await PresentationFile.exportPptx(presentation)).save(candidatePath);

  const { finalizePresentation } = await import(pathToFileURL(
    path.join(skillDir, "container_tools", "artifact_tool_utils.mjs")
  ).href);
  const result = await finalizePresentation({
    explicitTotalSlideCount: 4,
    requiredNativeTableOwnerSlides: [],
    requiredNativeChartOwnerSlides: [],
    workspaceDir,
    candidatePath,
    finalPath,
    pythonExecutable,
    integrityValidatorPath: path.join(skillDir, "container_tools", "inspect_presentation_package_integrity.py"),
    layoutValidatorPath: path.join(skillDir, "container_tools", "inspect_presentation_layout_geometry.py"),
    layoutArgs: ["--expected-slide-size-emu", "12192000,6858000", "--validate-heading-fit"],
    fontPolicy: { basis: "reference", families: [FONT], referencePath: path.join(workspaceDir, "output", "presentation", "Voice_Based_Stress_Assessment_UROP_4_Slides.pptx"), referenceSha256: "99c34f1edcf2facdcf68c4110b842c34703729c53910044a92b0fb72603fa1b6" },
    verifyArtifactToolImport: true,
    receiptPath: path.join(buildDir, "validation.json"),
  });
  console.log(JSON.stringify({ finalPath, result }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
