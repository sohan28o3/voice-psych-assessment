import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "file:///C:/Program%20Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1116-1220-0_26.1116.1220.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs";

const workspaceDir = process.cwd();
const buildDir = path.join(workspaceDir, ".codex-build", "urop-presentation-4slides");
const outputDir = path.join(workspaceDir, "output", "presentation");
const finalPath = path.join(outputDir, "Voice_Based_Stress_Assessment_UROP_4_Slides.pptx");
const skillDir = "C:\\Users\\sohan\\.codex\\plugins\\cache\\openai-primary-runtime\\presentations\\26.1116.12020\\skills\\presentations";
const pythonExecutable = "C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1116-1220-0_26.1116.1220.0_x64__3k8sg7r9htsxt\\dependencies\\python\\python.exe";

const W = 1280;
const H = 720;
const FONT = "Arial";
const C = {
  navy: "#0B1024",
  paper: "#F6F3EB",
  white: "#FFFFFF",
  teal: "#65DDCF",
  violet: "#8E7CFF",
  coral: "#FF8874",
  blue: "#4D7CFF",
  soft: "#B5BED8",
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
  addText(slide, title, 78, 52, 1000, 58, {
    fontSize: "34pt", bold: true, color: C.navy,
  });
  addText(slide, String(number).padStart(2, "0"), 1120, 58, 84, 35, {
    fontSize: "14pt", bold: true, color: C.blue, alignment: "right",
  });
  addRect(slide, 78, 124, 1126, 2, C.rule);
}

function addStep(slide, number, title, detail, x, color) {
  addText(slide, String(number), x, 217, 76, 74, {
    fontSize: "40pt", bold: true, color,
  });
  addText(slide, title, x, 322, 245, 65, {
    fontSize: "23pt", bold: true, color: C.navy,
  });
  addText(slide, detail, x, 405, 240, 110, {
    fontSize: "18pt", color: C.ink2,
  });
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await fs.mkdir(buildDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });

  const presentation = Presentation.create({ slideSize: { width: W, height: H } });

  // 1. Simple title slide
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.navy;
    addRect(slide, 0, 0, 16, H, C.teal);
    addText(slide, "UROP RESEARCH MEET", 82, 62, 350, 28, {
      fontSize: "12pt", bold: true, color: C.teal,
    });
    addText(slide, "Voice Based\nStress Assessment", 82, 153, 870, 166, {
      fontSize: "54pt", bold: true, color: C.white,
    }, "deck-title");
    addText(slide, "Answer 10 questions by speaking", 86, 352, 760, 48, {
      fontSize: "25pt", color: C.soft,
    });

    addText(slide, "ENGLISH", 86, 486, 210, 28, {
      fontSize: "12pt", bold: true, color: C.teal,
    });
    addText(slide, "HINDI", 322, 486, 180, 28, {
      fontSize: "12pt", bold: true, color: C.violet,
    });
    addText(slide, "TELUGU", 535, 486, 180, 28, {
      fontSize: "12pt", bold: true, color: C.coral,
    });

    addText(slide, "18 November 2026\n6:30 PM\nLT1", 1010, 479, 194, 105, {
      fontSize: "16pt", bold: true, color: C.white, alignment: "right",
    });
    addText(slide, "Presenter: [Your Name]", 84, 657, 350, 24, {
      fontSize: "11pt", color: C.soft,
    });

    slide.speakerNotes.text = [
      "Suggested time: 30 seconds.",
      "Hello. I am building a voice based system that asks the ten PSS-10 stress questions. A person can complete the assessment by listening and speaking. The current prototype supports English, Hindi, and Telugu.",
      "Source: project README.md and backend/seed.sql."
    ].join("\n\n");
  }

  // 2. Participant experience
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.paper;
    addHeader(slide, 2, "What the participant does");

    addStep(slide, 1, "Listen", "The app plays one question.", 84, C.teal);
    addStep(slide, 2, "Speak", "The person says a number from 0 to 4.", 372, C.violet);
    addStep(slide, 3, "Check", "The app shows the answer it heard.", 660, C.coral);
    addStep(slide, 4, "Finish", "After 10 questions, the app shows a score.", 948, C.blue);

    addRect(slide, 82, 592, 1110, 2, C.rule);
    addText(slide, "The result is for research and screening. It is not a medical diagnosis.",
      82, 622, 1050, 36, { fontSize: "16pt", color: C.ink2 });

    slide.speakerNotes.text = [
      "Suggested time: 1 minute.",
      "The flow is simple. First, the person listens to a question. Next, they say a number from zero to four. The app converts the speech to text and shows the answer. The person confirms it or tries again. After all ten questions, the app calculates the PSS-10 score.",
      "The result helps with research and screening. It does not replace a doctor or psychologist.",
      "Sources: project README.md; frontend/src/App.jsx; backend/services/scoring.js."
    ].join("\n\n");
  }

  // 3. Simple editable system flow
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.paper;
    addHeader(slide, 3, "How the system works");

    const items = [
      ["Question audio", "The question plays from the device.", C.teal],
      ["Speech to text", "Sarvam AI writes down the spoken answer.", C.violet],
      ["Answer check", "The app accepts clear answers and asks again when needed.", C.coral],
      ["Score", "The app saves confirmed answers and calculates the total.", C.blue],
    ];
    const xs = [82, 374, 666, 958];
    addRect(slide, 105, 234, 958, 3, C.rule);
    items.forEach((item, i) => {
      addRect(slide, xs[i], 221, 28, 28, item[2], true);
      addText(slide, item[0], xs[i], 292, 240, 52, {
        fontSize: "22pt", bold: true, color: C.navy,
      });
      addText(slide, item[1], xs[i], 367, 238, 120, {
        fontSize: "17pt", color: C.ink2,
      });
    });

    addText(slide, "Built with React, Node.js, SQLite, and Sarvam AI", 82, 583, 800, 42, {
      fontSize: "20pt", bold: true, color: C.navy,
    });
    addText(slide, "The question recordings work without live text-to-speech calls.", 82, 634, 930, 32, {
      fontSize: "15pt", color: C.ink2,
    });

    slide.speakerNotes.text = [
      "Suggested time: 1 minute 30 seconds.",
      "The question recordings are already stored in the app. This makes question playback fast and consistent. The browser records the spoken answer. Sarvam AI turns the speech into text. The backend checks the answer using language rules and a small local machine learning model. If the answer is unclear, the app asks the person to answer again. Confirmed answers are stored in SQLite, and the system calculates the PSS-10 total.",
      "Sources: project README.md; tools/create_technical_note.py; backend/services/transcriptInterpreter.js."
    ].join("\n\n");
  }

  // 4. Student opportunities
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.navy;
    addText(slide, "Where students can help", 80, 56, 900, 60, {
      fontSize: "36pt", bold: true, color: C.white,
    });
    addText(slide, "04", 1120, 63, 84, 32, {
      fontSize: "14pt", bold: true, color: C.teal, alignment: "right",
    });

    addText(slide, "Test speech", 84, 199, 300, 54, {
      fontSize: "25pt", bold: true, color: C.teal,
    });
    addText(slide, "Try different accents, languages, devices, and noisy rooms.",
      84, 269, 300, 114, { fontSize: "19pt", color: C.white });

    addRect(slide, 426, 199, 2, 220, "#303851");
    addText(slide, "Test the app", 470, 199, 300, 54, {
      fontSize: "25pt", bold: true, color: C.coral,
    });
    addText(slide, "Find confusing steps and help make the app easier to use.",
      470, 269, 300, 114, { fontSize: "19pt", color: C.white });

    addRect(slide, 812, 199, 2, 220, "#303851");
    addText(slide, "Study the results", 856, 199, 330, 54, {
      fontSize: "25pt", bold: true, color: C.violet,
    });
    addText(slide, "Help collect consented data and measure where the system makes errors.",
      856, 269, 330, 130, { fontSize: "19pt", color: C.white });

    addRect(slide, 82, 493, 1110, 3, C.teal);
    addText(slide, "No prior experience is required", 84, 532, 620, 50, {
      fontSize: "27pt", bold: true, color: C.white,
    });
    addText(slide, "Interested? Speak to us after the presentation.", 84, 597, 780, 38, {
      fontSize: "19pt", color: C.soft,
    });

    slide.speakerNotes.text = [
      "Suggested time: 1 minute 30 seconds.",
      "There are several small projects that a second-year student can start with. One project can test speech recognition with different accents and background noise. Another can study the user interface and find steps that confuse people. A third can help collect consented data and measure errors. Students can begin with basic programming, data review, or user testing. Prior experience in speech processing is not required.",
      "Close by inviting interested students to speak with the project team after the presentation.",
      "Sources: project README.md; ml/README.md; professor's UROP meeting email supplied by the user."
    ].join("\n\n");
  }

  for (const [index, slide] of presentation.slides.items.entries()) {
    const png = await presentation.export({ slide, format: "png", scale: 1 });
    await writeBlob(path.join(buildDir, `slide-${index + 1}.png`), png);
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
    fontPolicy: { basis: "reference", families: [FONT], referencePath: path.join(workspaceDir, "output", "presentation", "Voice_Based_Psychometric_Assessment_UROP_2_Slides.pptx"), referenceSha256: "72b09a72c4b6d5505f50eebcbe4e8e4cdbe0eb6e73b19d6dcb4bbc5a9f1f05e9" },
    verifyArtifactToolImport: true,
    receiptPath: path.join(buildDir, "validation.json"),
  });

  console.log(JSON.stringify({ finalPath, result }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
