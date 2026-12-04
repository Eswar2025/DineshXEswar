import { basicSetup, EditorView } from "codemirror";
import { completeFromList } from "@codemirror/autocomplete";
import { indentWithTab, isolateHistory, redo } from "@codemirror/commands";
import { cpp } from "@codemirror/lang-cpp";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec } from "@codemirror/state";
import { keymap, placeholder } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const theme = EditorView.theme({
  "&": { height: "100%", color: "#e8e8ec", backgroundColor: "#121214" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--mono)", fontSize: "14px", lineHeight: "1.65" },
  ".cm-content": { padding: "12px 0" },
  ".cm-line": { padding: "0 12px" },
  ".cm-gutters": { backgroundColor: "#161618", color: "#9e9ea7", borderRight: "1px solid #26262b" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#252330" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#c9b8ff" },
  ".cm-placeholder": { color: "#9e9ea7" },
  ".cm-matchingBracket": { backgroundColor: "#3d3657", outline: "1px solid #c9b8ff" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "#493f70" },
  ".cm-tooltip": { backgroundColor: "#222226", border: "1px solid #38383f" },
  ".cm-tooltip-autocomplete > ul > li[aria-selected]": { color: "#111113", backgroundColor: "#c9b8ff" },
}, { dark: true });

const highlighting = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword], color: "#c9b8ff" },
  { tag: [tags.typeName, tags.standard(tags.typeName), tags.namespace], color: "#97e6f2" },
  { tag: [tags.string, tags.character], color: "#ffc2a8" },
  { tag: [tags.number, tags.bool, tags.null], color: "#e3f58a" },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: "#9e9ea7", fontStyle: "italic" },
  { tag: [tags.definition(tags.function(tags.variableName)), tags.function(tags.variableName)], color: "#97e6f2" },
  { tag: tags.meta, color: "#c9b8ff" },
]);

const keywords = [
  "auto", "bool", "break", "case", "char", "class", "const", "constexpr", "continue", "default",
  "delete", "double", "else", "enum", "false", "float", "for", "if", "int", "long", "namespace",
  "new", "nullptr", "private", "protected", "public", "return", "short", "signed", "sizeof",
  "static", "struct", "switch", "template", "throw", "true", "try", "typename", "unsigned",
  "using", "virtual", "void", "while",
].map((label) => ({ label, type: "keyword" }));
const stl = [
  "array", "deque", "greater", "int64_t", "map", "max", "min", "pair", "priority_queue", "queue",
  "set", "sort", "stack", "string", "unordered_map", "unordered_set", "vector",
].map((label) => ({ label, type: "class" }));

export function createCppEditor(parent, options) {
  const language = cpp();
  const extensions = [
    basicSetup,
    language,
    language.language.data.of({ autocomplete: completeFromList([...keywords, ...stl]) }),
    EditorState.tabSize.of(4),
    indentUnit.of("    "),
    placeholder("Write or paste your C++ attempt"),
    theme,
    syntaxHighlighting(highlighting),
    EditorView.contentAttributes.of({ "aria-label": "C++ code", spellcheck: "false" }),
    Prec.high(keymap.of([
      { key: "Shift-Alt-f", run: () => { options.onFormat(); return true; }, preventDefault: true },
      { key: "Mod-Shift-z", run: redo, preventDefault: true },
      indentWithTab,
    ])),
    EditorView.domEventHandlers({ paste: options.onPaste }),
    EditorView.updateListener.of((update) => {
      if (update.docChanged) options.onChange();
      if (update.docChanged || update.selectionSet) {
        const position = update.state.selection.main.head;
        const line = update.state.doc.lineAt(position);
        options.onCursor(line.number, position - line.from + 1);
      }
    }),
  ];
  const view = new EditorView({ parent, doc: options.initialCode, extensions });

  return {
    getValue: () => view.state.doc.toString(),
    reset() {
      view.setState(EditorState.create({ extensions }));
      options.onCursor(1, 1);
    },
    setValue(code) {
      const currentHead = view.state.selection.main.head;
      const currentLine = view.state.doc.lineAt(currentHead);
      const nextDoc = view.state.toText(code);
      const nextLine = nextDoc.line(Math.min(currentLine.number, nextDoc.lines));
      const nextHead = Math.min(nextLine.from + currentHead - currentLine.from, nextLine.to);
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: nextDoc },
        selection: { anchor: nextHead },
        annotations: isolateHistory.of("full"),
        scrollIntoView: true,
      });
    },
  };
}
