(() => {
  "use strict";

  const get = (id) => document.getElementById(id);
  const form = get("attempt-form");
  const urlField = get("problem-url");
  const nameField = get("problem-name");
  const topicField = get("topic");
  const solveTime = get("solve-time");
  const fallback = get("code-fallback");
  const codeStatus = get("code-status");
  const preview = get("preview");
  const previewButton = get("preview-button");
  const clockDigits = ["timer-hours", "timer-minutes", "timer-seconds", "timer-fraction"].map(get);
  const toggle = get("timer-toggle");
  const reset = get("timer-reset");
  const tick = String.fromCharCode(96);

  let editor;
  let formatter;
  let formatting = false;
  let elapsed = 0;
  let startedAt = null;
  let timerFrame;
  let manualTime = false;
  let titleSuggestion = "";
  let lastExport;

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    get("theme").textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }

  try {
    if (localStorage.getItem("dsa-practice-theme") === "light") setTheme("light");
  } catch {
    // The form can run with browser storage disabled.
  }
  get("theme").addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(theme);
    try {
      localStorage.setItem("dsa-practice-theme", theme);
    } catch {
      // Keep the current theme for this session.
    }
  });

  function duration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map((unit) => String(unit).padStart(2, "0")).join(":");
  }

  function currentElapsed() {
    return elapsed + (startedAt === null ? 0 : performance.now() - startedAt);
  }

  function drawClock() {
    const milliseconds = currentElapsed();
    const digits = duration(milliseconds).split(":");
    digits.push("." + String(Math.floor(milliseconds / 10) % 100).padStart(2, "0"));
    clockDigits.forEach((digit, index) => {
      if (digit.textContent !== digits[index]) digit.textContent = digits[index];
    });
  }

  function animateClock() {
    drawClock();
    timerFrame = requestAnimationFrame(animateClock);
  }

  function recordTime() {
    if (!manualTime) solveTime.value = startedAt !== null || elapsed ? duration(currentElapsed()) : "";
  }

  function syncTimer() {
    const running = startedAt !== null;
    const label = running ? "Pause timer" : elapsed ? "Resume timer" : "Start timer";
    cancelAnimationFrame(timerFrame);
    drawClock();
    if (running) timerFrame = requestAnimationFrame(animateClock);
    toggle.dataset.running = String(running);
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    reset.disabled = !running && !elapsed;
    recordTime();
    refreshPreview();
  }

  toggle.addEventListener("click", () => {
    if (startedAt === null) {
      if (!elapsed) manualTime = false;
      startedAt = performance.now();
    } else {
      elapsed = currentElapsed();
      startedAt = null;
    }
    syncTimer();
  });
  reset.addEventListener("click", () => {
    elapsed = 0;
    startedAt = null;
    syncTimer();
    toggle.focus();
  });
  solveTime.addEventListener("input", () => { manualTime = true; });

  function problemUrl() {
    try {
      const url = new URL(urlField.value.trim());
      if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url;
    } catch {
      return null;
    }
    return null;
  }

  function leetCodeSlug(url) {
    if (!url || !["leetcode.com", "www.leetcode.com"].includes(url.hostname)) return "";
    return url.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/)?.[1] || "";
  }

  function slugFromTitle(title) {
    const slug = title.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
    return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(slug) ? "problem-" + slug : slug;
  }

  function problemSlug(url) {
    return slugFromTitle(leetCodeSlug(url) || nameField.value.trim());
  }

  function updateProblem() {
    const url = problemUrl();
    const slug = leetCodeSlug(url) || url?.pathname.split("/").reverse()
      .find((part) => /^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/i.test(part));
    if (slug && (!nameField.value.trim() || nameField.value === titleSuggestion)) {
      titleSuggestion = slug.toLowerCase().split("-").filter(Boolean).map((word, index) => {
        if (index && ["a", "an", "and", "for", "in", "of", "on", "or", "the", "to", "with"].includes(word)) return word;
        if (word === "ii" || word === "iii" || word === "iv" || word === "bst") return word.toUpperCase();
        return word[0].toUpperCase() + word.slice(1);
      }).join(" ");
      nameField.value = titleSuggestion;
    }
    urlField.setCustomValidity(urlField.value && !url ? "Enter an HTTP or HTTPS problem URL." : "");
  }

  function getCode() {
    return editor ? editor.getValue() : fallback.value;
  }

  function loadFormatter() {
    if (!formatter) {
      formatter = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "practice-log-assets/clang-format.bundle.js";
        script.onload = () => {
          const format = window.DsaClangFormat?.formatCpp;
          if (format) resolve(format);
          else reject(new Error("The local formatter bundle could not be initialized."));
        };
        script.onerror = () => {
          script.remove();
          reject(new Error("The local formatter bundle could not be loaded."));
        };
        document.head.append(script);
      }).catch((error) => {
        formatter = undefined;
        throw error;
      });
    }
    return formatter;
  }

  async function formatCode() {
    const code = getCode();
    if (!code.trim() || formatting) return;
    formatting = true;
    get("format-code").disabled = true;
    codeStatus.textContent = "Formatting…";
    try {
      const format = await loadFormatter();
      const formatted = await format(code);
      if (getCode() !== code) {
        codeStatus.textContent = "Code changed during formatting. Try again.";
      } else {
        if (formatted !== code) {
          if (editor) editor.setValue(formatted);
          else fallback.value = formatted;
        }
        codeStatus.textContent = formatted === code ? "Code already formatted" : "Formatted with clang-format";
        refreshPreview();
      }
    } catch {
      codeStatus.textContent = "Formatter unavailable. Your code is intact.";
    } finally {
      formatting = false;
      get("format-code").disabled = false;
    }
  }

  get("format-code").addEventListener("click", formatCode);
  function formatPastedCode() {
    if (get("format-on-paste").checked) setTimeout(formatCode, 0);
  }
  fallback.addEventListener("paste", formatPastedCode);
  fallback.addEventListener("keydown", (event) => {
    if (event.shiftKey && event.altKey && event.code === "KeyF") {
      event.preventDefault();
      formatCode();
    }
  });

  function escapeMarkdown(value) {
    return value.replace(/[\\*_\u0060[\]<>]/g, "\\$&");
  }

  function entry() {
    const url = problemUrl();
    const slug = problemSlug(url);
    const title = nameField.value.trim();
    if (!url || !slug || !title) return null;
    const leetCode = leetCodeSlug(url);
    const link = leetCode ? "https://leetcode.com/problems/" + leetCode + "/" : url.href;
    const date = new Date();
    const dateText = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((unit) => String(unit).padStart(2, "0")).join("-");
    const topic = topicField.value;
    const author = get("author").value;
    const header = "# " + escapeMarkdown(title) + "\n\nProblem: <" + link + ">\n\n";
    const lines = [
      "## " + author + " · " + dateText, "",
      "- **Outcome** " + get("outcome").value,
    ];
    for (const [id, label] of [
      ["solve-time", "Time to solve"],
      ["time-complexity", "Time complexity"],
      ["space-complexity", "Extra space"],
    ]) {
      const value = get(id).value.trim();
      if (value) lines.push("- **" + label + "** " + escapeMarkdown(value));
    }
    const approach = get("approach").value.trim();
    if (approach) lines.push("", "### Approach", "", approach);
    const code = getCode();
    if (code.trim()) {
      const backtickRuns = code.match(new RegExp(tick + "+", "g")) || [];
      const fenceLength = backtickRuns.reduce((length, run) => Math.max(length, run.length + 1), 3);
      const fence = tick.repeat(fenceLength);
      lines.push("", "### C++", "", fence + "cpp\n" + code + (code.endsWith("\n") ? "" : "\n") + fence);
    }
    const reflection = get("reflection").value.trim();
    if (reflection) lines.push("", "### Edge cases, hints, or next steps", "", reflection);
    return { topic, slug, header, attempt: lines.join("\n") + "\n" };
  }

  function refreshPreview() {
    const slug = problemSlug(problemUrl());
    get("save-path").textContent = slug
      ? ["DSA", topicField.value, slug, "notes.md"].join("/")
      : "Add a problem name to see its folder.";
    if (!preview.hidden) {
      const result = entry();
      preview.textContent = result ? result.header + result.attempt : "Enter the question URL and problem name.";
    }
  }

  function validatedEntry() {
    updateProblem();
    recordTime();
    const title = nameField.value.trim();
    nameField.setCustomValidity(nameField.value && (!title || !problemSlug(problemUrl()))
      ? "Enter a problem name containing a letter or number." : "");
    if (!form.reportValidity()) return null;
    return entry();
  }

  form.addEventListener("input", () => {
    updateProblem();
    nameField.setCustomValidity("");
    refreshPreview();
  });
  previewButton.addEventListener("click", () => {
    if (preview.hidden && !validatedEntry()) return;
    preview.hidden = !preview.hidden;
    previewButton.textContent = preview.hidden ? "Preview Markdown" : "Hide preview";
    previewButton.setAttribute("aria-expanded", String(!preview.hidden));
    refreshPreview();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = validatedEntry();
    if (!result) return;
    const fingerprint = JSON.stringify(result);
    if (lastExport?.fingerprint !== fingerprint) {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
        byte.toString(16).padStart(2, "0")).join("");
      lastExport = { fingerprint, id };
    }
    const metadata = JSON.stringify({ topic: result.topic, slug: result.slug, id: lastExport.id });
    const markdown = "<!-- dsa-practice-v1 " + metadata + " -->\n\n"
      + result.header + "<!-- dsa-attempt " + lastExport.id + " -->\n\n" + result.attempt;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    link.download = result.slug + ".md";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    get("export-status").textContent = "Downloaded " + link.download + ". Save it at the path above or use the Python importer.";
  });

  if (window.DsaCodeEditor) {
    editor = window.DsaCodeEditor.createCppEditor(get("code-editor"), {
      initialCode: fallback.value,
      onFormat: formatCode,
      onPaste: formatPastedCode,
      onChange: refreshPreview,
      onCursor: (line, column) => { get("cursor-position").textContent = "Ln " + line + ", Col " + column; },
    });
    fallback.hidden = true;
  } else {
    codeStatus.textContent = "Basic editor active";
  }
  refreshPreview();
})();
