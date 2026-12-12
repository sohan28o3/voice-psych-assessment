import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "file:///C:/Program%20Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1116-1220-0_26.1116.1220.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs";

const workspaceDir = process.cwd();
const buildDir = path.join(workspaceDir, ".codex-build", "urop-presentation");
const outputDir = path.join(workspaceDir, "output", "presentation");
const finalPath = path.join(outputDir, "Voice_Based_Psychometric_Assessment_UROP_2_Slides.pptx");
const skillDir = "C:\\Users\\sohan\\.codex\\plugins\\cache\\openai-primary-runtime\\presentations\\26.1116.12020\\skills\\presentations";
const pythonExecutable = "C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1116-1220-0_26.1116.1220.0_x64__3k8sg7r9htsxt\\dependencies\\python\\python.exe";

const W = 1280;
const H = 720;
const FONT = "Arial";
const C = {
  ink: "#0B1024",
  paper: "#F5F2EA",
  white: "#FFFFFF",
  cyan: "#67E3D2",
  violet: "#8E7CFF",
  coral: "#FF8A74",
  blue: "#4B79FF",
  muted: "#AAB3CF",
  darkMuted: "#4C5672",
  rule: "#D8D9DE",
};

function addText(slide, text, left, top, width, height, style = {}, name = undefined) {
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
    color: style.color ?? C.ink,
    bold: style.bold ?? false,
    italic: style.italic ?? false,
    alignment: style.alignment ?? "left",
    verticalAlignment: style.verticalAlignment ?? "top",
    ...style,
  };
  return shape;
}

function addRect(slide, left, top, width, height, fill, radius = "none", lineFill = "none") {
  return slide.shapes.add({
    geometry: radius === "none" ? "rect" : "roundRect",
    position: { left, top, width, height },
    fill,
    line: { style: "solid", fill: lineFill, width: lineFill === "none" ? 0 : 1 },
    ...(radius === "none" ? {} : { borderRadius: radius }),
  });
}

function addStep(slide, n, title, detail, x, accent) {
  addText(slide, String(n).padStart(2, "0"), x, 414, 62, 42, {
    fontSize: "18pt", bold: true, color: accent,
  });
  addRect(slide, x, 462, 210, 3, accent);
  addText(slide, title, x, 486, 214, 42, {
    fontSize: "21pt", bold: true, color: C.white,
  });
  addText(slide, detail, x, 540, 214, 82, {
    fontSize: "14pt", color: C.muted,
  });
}

function addPipelineNode(slide, n, title, detail, x, width, accent) {
  addText(slide, String(n), x, 238, 32, 30, {
    fontSize: "13pt", bold: true, color: accent,
  });
  addText(slide, title, x, 273, width, 54, {
    fontSize: "17pt", bold: true, color: C.ink,
  });
  addText(slide, detail, x, 330, width, 58, {
    fontSize: "12.5pt", color: C.darkMuted,
  });
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await fs.mkdir(buildDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });

  const presentation = Presentation.create({ slideSize: { width: W, height: H } });

  // Slide 1: participant experience
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.ink;

    addRect(slide, 0, 0, 14, H, C.cyan);
    addText(slide, "UROP RESEARCH MEET", 76, 54, 340, 26, {
      fontSize: "12pt", bold: true, color: C.cyan,
    });
    addText(slide, "18 NOVEMBER 2026\n6:30 PM · LT1", 1000, 50, 204, 56, {
      fontSize: "11pt", bold: true, color: C.muted, alignment: "right",
    });

    addText(slide, "Voice Based\nPsychometric Assessment", 76, 126, 920, 170, {
      fontSize: "47pt", bold: true, color: C.white,
    }, "deck-title");
    addText(slide,
      "A multilingual, voice-first prototype that administers the PSS-10 perceived-stress questionnaire through a guided conversation.",
      78, 317, 860, 76,
      { fontSize: "20pt", color: C.muted }
    );

    addStep(slide, 1, "Listen", "A prerecorded question plays in English, Hindi, or Telugu.", 78, C.cyan);
    addStep(slide, 2, "Answer aloud", "The participant speaks a response from 0 to 4.", 344, C.violet);
    addStep(slide, 3, "Confirm", "The system shows what it heard before saving the answer.", 610, C.coral);
    addStep(slide, 4, "View score", "After 10 questions, the app calculates the PSS-10 total.", 876, C.blue);

    addText(slide, "Research prototype for screening and usability studies. It does not provide a clinical diagnosis.",
      78, 661, 900, 24, { fontSize: "10.5pt", color: C.muted });
    addText(slide, "Presenter: [Your Name]", 1000, 660, 204, 24, {
      fontSize: "10.5pt", color: C.muted, alignment: "right",
    });

    slide.speakerNotes.text = [
      "Suggested timing: 2 minutes.",
      "Open with the participant experience. The system asks the standard ten PSS-10 questions as audio. The participant answers aloud using the 0–4 frequency scale. The app transcribes the answer, asks for confirmation, and stores only the confirmed response. After ten questions it applies the PSS-10 scoring rules and displays the total.",
      "Emphasize that the prototype supports English, Hindi, and Telugu and that it is a research and screening tool, not a clinical diagnosis.",
      "Sources: README.md; backend/seed.sql; backend/services/scoring.js; tools/create_technical_note.py."
    ].join("\n\n");
  }

  // Slide 2: editable architecture and student research opportunities
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.paper;

    addText(slide, "Prototype architecture and UROP questions", 72, 47, 980, 56, {
      fontSize: "31pt", bold: true, color: C.ink,
    }, "slide-2-title");
    addText(slide, "The fixed questions play locally. Live AI is used only for speech transcription and answer interpretation.",
      74, 112, 1040, 42, { fontSize: "16pt", color: C.darkMuted });

    // One flat, fully editable process line.
    addRect(slide, 95, 217, 1035, 3, C.rule);
    const nodes = [
      ["Local audio", "30 reviewed WAV files", C.cyan],
      ["Spoken answer", "Browser microphone", C.violet],
      ["Speech to text", "Sarvam AI", C.blue],
      ["Interpret", "Rules + local ML", C.coral],
      ["Confirm + store", "SQLite", C.cyan],
      ["PSS-10 score", "Reverse-coded items", C.violet],
    ];
    const xs = [78, 273, 468, 663, 858, 1053];
    nodes.forEach((node, i) => {
      addRect(slide, xs[i] + 3, 206, 18, 18, node[2], "rounded-full");
      addPipelineNode(slide, i + 1, node[0], node[1], xs[i], 160, node[2]);
    });

    addText(slide, "Where a second-year student can contribute", 74, 424, 720, 40, {
      fontSize: "23pt", bold: true, color: C.ink,
    });

    addText(slide, "SPEECH + LANGUAGE", 74, 492, 310, 26, {
      fontSize: "11pt", bold: true, color: C.blue,
    });
    addText(slide, "Collect consented samples and measure transcription errors across accents, noise, and languages.",
      74, 528, 316, 96, { fontSize: "16pt", color: C.ink });

    addRect(slide, 424, 490, 2, 140, C.rule);
    addText(slide, "RELIABILITY + SAFETY", 460, 492, 310, 26, {
      fontSize: "11pt", bold: true, color: C.coral,
    });
    addText(slide, "Test ambiguous answers, interruptions, and low-confidence cases so the system fails safely.",
      460, 528, 316, 96, { fontSize: "16pt", color: C.ink });

    addRect(slide, 810, 490, 2, 140, C.rule);
    addText(slide, "USABILITY + ACCESS", 846, 492, 310, 26, {
      fontSize: "11pt", bold: true, color: C.violet,
    });
    addText(slide, "Study comprehension, microphone flow, accessibility, and trust with representative users.",
      846, 528, 330, 96, { fontSize: "16pt", color: C.ink });

    addText(slide, "Current limitation: the ML corpus is a bootstrap dataset. Real-user validation and ethics-approved data collection remain essential.",
      74, 661, 1110, 30, { fontSize: "11pt", color: C.darkMuted });

    slide.speakerNotes.text = [
      "Suggested timing: 3 minutes.",
      "Explain the architecture from left to right. The questions are fixed, so the approved English, Hindi, and Telugu recordings are packaged with the app and played locally. The participant's live response is sent to Sarvam AI for transcription. Rules handle explicit numbers and corrections first; a small local model handles selected free-form answers. Ambiguous or low-confidence responses trigger another attempt. Confirmed answers go to SQLite, then the system applies PSS-10 scoring.",
      "Close with the student research opportunities. Useful projects include collecting consented multilingual speech data, measuring performance by language and recording condition, testing safe recovery from failures, and running usability studies. Prior knowledge is not required; the work can begin with data review, experiments, or interface testing.",
      "Sources: README.md; ml/README.md; ml/evaluation.json; backend/services/transcriptInterpreter.js; docs/Voice_Assessment_Technical_Note.docx."
    ].join("\n\n");
  }

  // Render inspection images before finalization.
  for (const [index, slide] of presentation.slides.items.entries()) {
    const png = await presentation.export({ slide, format: "png", scale: 1 });
    await writeBlob(path.join(buildDir, `slide-${index + 1}.png`), png);
  }
  const montage = await presentation.export({ format: "webp", montage: true });
  await writeBlob(path.join(buildDir, "montage.webp"), montage);

  const { finalizePresentation } = await import(pathToFileURL(
    path.join(skillDir, "container_tools", "artifact_tool_utils.mjs")
  ).href);

  const candidatePath = path.join(buildDir, "candidate.pptx");
  await (await PresentationFile.exportPptx(presentation)).save(candidatePath);

  const result = await finalizePresentation({
    explicitTotalSlideCount: 2,
    requiredNativeTableOwnerSlides: [],
    requiredNativeChartOwnerSlides: [],
    workspaceDir,
    candidatePath,
    finalPath,
    pythonExecutable,
    integrityValidatorPath: path.join(skillDir, "container_tools", "inspect_presentation_package_integrity.py"),
    layoutValidatorPath: path.join(skillDir, "container_tools", "inspect_presentation_layout_geometry.py"),
    layoutArgs: [
      "--expected-slide-size-emu", "12192000,6858000",
      "--validate-heading-fit",
    ],
    fontPolicy: { basis: "design", families: [FONT] },
    verifyArtifactToolImport: true,
    receiptPath: path.join(buildDir, "validation.json"),
  });

  console.log(JSON.stringify({ finalPath, result }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
