(() => {
  "use strict";
  const get = (id) => document.getElementById(id);
  const root = document.documentElement;
  const workspace = get("workspace");
  const theme = get("theme");
  const question = get("question-nav");
  const divider = get("divider");
  const status = get("status");
  const panes = ["left", "right"].map((side) => {
    const panel = get(side + "-pane");
    return { picker: get(side + "-section"), content: panel.querySelector(".pane-content") };
  });
  const visible = panes.map(({ picker }) => picker.value);
  let split = 50;

  function setThemeLabel() {
    const action = root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    theme.setAttribute("aria-label", action);
    theme.title = action;
  }
  theme.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    setThemeLabel();
    try {
      localStorage.setItem("dsa-contest-theme", root.dataset.theme);
    } catch {
      // Keep the theme for this session.
    }
  });

  function renderPane(index) {
    const { picker, content } = panes[index];
    const selected = visible[index];
    const section = get("q" + question.value + "-" + selected);
    picker.value = selected;
    content.replaceChildren(section.content.cloneNode(true));
    if (selected === "question") {
      const heading = document.createElement("h2");
      heading.textContent = question.selectedOptions[0].textContent.split(" · ").slice(1).join(" · ");
      content.prepend(heading);
    }
    content.scrollTop = 0;
  }

  function choose(index, section) {
    if (visible[index] === section) return;
    const other = 1 - index;
    if (visible[other] === section) {
      visible[other] = visible[index];
      visible[index] = section;
      renderPane(other);
    } else {
      visible[index] = section;
    }
    renderPane(index);
  }

  question.addEventListener("change", () => {
    for (const index of panes.keys()) renderPane(index);
  });

  for (const [index, { picker }] of panes.entries()) {
    picker.addEventListener("change", () => choose(index, picker.value));
  }

  function resize(percent) {
    split = Math.round(Math.max(25, Math.min(75, percent)));
    workspace.style.setProperty("--left", split + "%");
    divider.setAttribute("aria-valuenow", split);
  }
  function resizeAt(clientX) {
    const bounds = workspace.getBoundingClientRect();
    resize((clientX - bounds.left) / bounds.width * 100);
  }
  divider.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || divider.hasAttribute("data-resizing")) return;
    divider.setPointerCapture(event.pointerId);
    divider.dataset.resizing = "";
    resizeAt(event.clientX);
  });
  divider.addEventListener("pointermove", (event) => {
    if (divider.hasPointerCapture(event.pointerId)) resizeAt(event.clientX);
  });
  divider.addEventListener("lostpointercapture", () => { delete divider.dataset.resizing; });
  divider.addEventListener("dblclick", () => resize(50));
  divider.addEventListener("keydown", (event) => {
    const positions = { ArrowLeft: split - 3, ArrowRight: split + 3, Home: 25, End: 75 };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    resize(positions[event.key]);
  });

  workspace.addEventListener("click", (event) => {
    const button = event.target.closest("[data-walk-step]");
    if (!button) return;
    const walkthrough = button.closest(".walkthrough");
    const frames = [...walkthrough.querySelectorAll(".walk-frame")];
    const current = frames.findIndex((frame) => !frame.hidden);
    const next = current + Number(button.dataset.walkStep);
    if (next < 0 || next >= frames.length) return;

    frames[current].hidden = true;
    frames[next].hidden = false;
    const previousButton = walkthrough.querySelector('[data-walk-step="-1"]');
    const nextButton = walkthrough.querySelector('[data-walk-step="1"]');
    previousButton.disabled = next === 0;
    nextButton.disabled = next === frames.length - 1;
    walkthrough.querySelector("output").textContent = (next + 1) + " / " + frames.length;
    if (button.disabled) (next === 0 ? nextButton : previousButton).focus();
  });

  workspace.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-wrap], [data-copy]");
    if (!button) return;
    const viewer = button.closest(".code-viewer");
    if (button.hasAttribute("data-wrap")) {
      const wrap = viewer.dataset.wrap !== "true";
      viewer.dataset.wrap = String(wrap);
      button.setAttribute("aria-pressed", String(wrap));
      return;
    }

    const original = viewer.querySelector("pre");
    const clone = original.cloneNode(true);
    clone.querySelectorAll(".linenos").forEach((line) => line.remove());
    try {
      await navigator.clipboard.writeText(clone.textContent.replace(/^\n/, ""));
      button.textContent = "Copied";
      status.textContent = "C++ code copied";
      setTimeout(() => { button.textContent = "Copy code"; }, 1200);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(original);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Code selected. Use your browser’s copy shortcut.";
    }
  });

  setThemeLabel();
  for (const index of panes.keys()) renderPane(index);
})();
