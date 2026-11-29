// ============================================================
// Topic poll: reference solution
// The whole app follows one loop:
//   event -> handler changes `state` -> render() redraws the page
// Handlers never touch the rows directly. Only render() does.
// ============================================================

// ---------- 1. Data ----------

// Starting votes from the question. Other people's votes, not mine.
const STARTING_OPTIONS = [
  { id: "arrays", label: "Arrays", votes: 4 },
  { id: "trees", label: "Trees", votes: 5 },
  { id: "graphs", label: "Graphs", votes: 1 },
  { id: "dp", label: "DP", votes: 0 },
];

// ---------- 2. State: the only things the app remembers ----------

const state = {
  // A copy, so changing votes never changes STARTING_OPTIONS.
  options: STARTING_OPTIONS.map((option) => ({ ...option })),
  myVote: null, // id of the option I voted for, or null
  selected: null, // id of the radio that is picked right now, or null
  sortByVotes: false, // is the sort toggle on?
};

// ---------- 3. Elements that exist in index.html ----------

const summary = document.getElementById("summary");
const sortBtn = document.getElementById("sortBtn");
const pollForm = document.getElementById("pollForm");
const optionList = document.getElementById("optionList");
const voteBtn = document.getElementById("voteBtn");
const removeBtn = document.getElementById("removeBtn");
const helper = document.getElementById("helper");

// ---------- 4. Derived values: calculated, never stored ----------

function findOption(id) {
  return state.options.find((option) => option.id === id);
}

function getTotal() {
  return state.options.reduce((sum, option) => sum + option.votes, 0);
}

function getPercent(votes, total) {
  if (total === 0) return 0;
  return Math.round((votes / total) * 100);
}

function voteText(count) {
  return count === 1 ? "1 vote" : count + " votes";
}

// Sort a COPY. state.options keeps the original order forever.
// Array.sort is stable, so ties keep the original order.
function getVisibleOptions() {
  const copy = [...state.options];
  if (state.sortByVotes) {
    copy.sort((a, b) => b.votes - a.votes);
  }
  return copy;
}

// ---------- 5. Render: state -> page ----------

function render() {
  const total = getTotal();
  const topVotes = Math.max(...state.options.map((option) => option.votes));
  const leaderCount = state.options.filter(
    (option) => option.votes === topVotes,
  ).length;

  // Rebuilding the rows destroys the focused radio, so remember
  // whether the keyboard was inside the list.
  const listHadFocus = optionList.contains(document.activeElement);

  optionList.innerHTML = "";
  for (const option of getVisibleOptions()) {
    optionList.append(createOptionRow(option, total, topVotes, leaderCount));
  }

  if (listHadFocus && state.selected !== null) {
    optionList.querySelector(`input[value="${state.selected}"]`).focus();
  }

  const mine = state.myVote === null ? null : findOption(state.myVote);
  summary.textContent =
    voteText(total) +
    " in total · " +
    (mine ? "You voted for " + mine.label : "You have not voted");

  voteBtn.textContent = state.myVote === null ? "Vote" : "Change vote";
  voteBtn.disabled =
    state.selected === null || state.selected === state.myVote;
  removeBtn.disabled = state.myVote === null;

  sortBtn.textContent = "Sort by votes: " + (state.sortByVotes ? "on" : "off");
  sortBtn.setAttribute("aria-pressed", String(state.sortByVotes));

  helper.textContent = getHelperText();
}

// Builds one row. textContent (not innerHTML) keeps labels as plain text.
function createOptionRow(option, total, topVotes, leaderCount) {
  const percent = getPercent(option.votes, total);

  const row = document.createElement("li");
  const label = document.createElement("label");
  label.className = "option";
  if (option.id === state.selected) label.classList.add("is-selected");

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "topic";
  radio.value = option.id; // the id, never the row position
  radio.checked = option.id === state.selected;

  const badges = makeSpan("badges", "");
  if (topVotes > 0 && option.votes === topVotes) {
    const text = leaderCount > 1 ? "Tied for first" : "Leading";
    badges.append(makeSpan("badge badge-solid", text));
  }
  if (option.id === state.myVote) {
    badges.append(makeSpan("badge", "Your vote"));
  }

  const bar = makeSpan("bar", "");
  bar.setAttribute("aria-hidden", "true");
  const fill = makeSpan("bar-fill", "");
  fill.style.width = percent + "%";
  bar.append(fill);

  label.append(
    radio,
    makeSpan("option-name", option.label),
    badges,
    bar,
    makeSpan("option-percent", percent + "%"),
    makeSpan("option-count", voteText(option.votes)),
  );
  row.append(label);
  return row;
}

function makeSpan(className, text) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

function getHelperText() {
  if (state.selected === null) return "Choose a topic to enable Vote.";
  if (state.selected === state.myVote) {
    return "Pick a different topic to change your vote.";
  }
  const picked = findOption(state.selected).label;
  if (state.myVote === null) return "Press Vote to vote for " + picked + ".";
  return "Press Change vote to move your vote to " + picked + ".";
}

// ---------- 6. Events: change state, then render ----------

// One listener on the list handles every radio, even the ones
// render() creates later. This is called event delegation.
optionList.addEventListener("change", (event) => {
  if (event.target.name !== "topic") return;
  state.selected = event.target.value;
  render();
});

// The Vote / Change vote button is type="submit", so it fires "submit".
pollForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  if (state.selected === null || state.selected === state.myVote) return;

  if (state.myVote !== null) {
    findOption(state.myVote).votes -= 1; // take back the old vote first
  }
  findOption(state.selected).votes += 1;
  state.myVote = state.selected;
  render();
});

removeBtn.addEventListener("click", () => {
  if (state.myVote === null) return;
  findOption(state.myVote).votes -= 1;
  state.myVote = null;
  state.selected = null;
  render();
});

sortBtn.addEventListener("click", () => {
  state.sortByVotes = !state.sortByVotes;
  render();
});

// ---------- 7. First draw ----------

render();
