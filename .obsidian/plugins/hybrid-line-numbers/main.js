var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => HybridLineNumbersPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/extension.ts
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var import_language = require("@codemirror/language");

// src/numbers.ts
var NUMBER_MODES = ["hybrid", "relative", "absolute"];
function isNumberMode(value) {
  return typeof value === "string" && NUMBER_MODES.includes(value);
}
function hiddenSpans(folds) {
  const spans = [...folds].map(([start, end]) => [start + 1, end]).filter(([first, last]) => first <= last).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const span of spans) {
    const previous = merged[merged.length - 1];
    if (previous && span[0] <= previous[1] + 1)
      previous[1] = Math.max(previous[1], span[1]);
    else
      merged.push([span[0], span[1]]);
  }
  return merged;
}
var LineIndex = class {
  constructor(spans = []) {
    this.spans = spans;
    this.hiddenBefore = [0];
    for (const [first, last] of spans) {
      this.hiddenBefore.push(this.hiddenBefore[this.hiddenBefore.length - 1] + last - first + 1);
    }
  }
  /** Index of the last span starting at or before `line`, or -1. */
  spanAt(line) {
    let low = 0;
    let high = this.spans.length - 1;
    let found = -1;
    while (low <= high) {
      const mid = low + high >> 1;
      if (this.spans[mid][0] <= line) {
        found = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return found;
  }
  /** The line that shows on screen for `line`: itself, or the fold's first line when it is hidden. */
  shownLine(line) {
    const i = this.spanAt(line);
    if (i >= 0 && line <= this.spans[i][1])
      return this.spans[i][0] - 1;
    return line;
  }
  /** Position of `line` counting only lines that are on screen. */
  screenRow(line) {
    const shown = this.shownLine(line);
    const i = this.spanAt(shown);
    return shown - this.hiddenBefore[i + 1];
  }
  /**
   * The last line of the screen row `line` is on: the line itself, or the
   * last line its fold hides when it is a folded heading (or inside one).
   */
  rowEnd(line) {
    const shown = this.shownLine(line);
    const i = this.spanAt(shown + 1);
    if (i >= 0 && this.spans[i][0] === shown + 1)
      return this.spans[i][1];
    return shown;
  }
  /** The line shown at screen row `row` (1-based), the inverse of `screenRow`. */
  lineAtRow(row) {
    let line = row;
    for (const [first, last] of this.spans) {
      if (first > line)
        break;
      line += last - first + 1;
    }
    return line;
  }
  distance(line, cursorLine) {
    return Math.abs(this.screenRow(line) - this.screenRow(cursorLine));
  }
};
function lineLabel(line, { mode, cursorLine, index }) {
  if (mode === "absolute")
    return String(line);
  const onCursor = index.shownLine(cursorLine) === line;
  if (onCursor)
    return mode === "hybrid" ? String(line) : "0";
  return String(index.distance(line, cursorLine));
}
function widestLabel(lineCount) {
  return "9".repeat(String(Math.max(lineCount, 1)).length);
}
function vimFlags(enabled, mode) {
  return {
    number: enabled && mode !== "relative",
    relativenumber: enabled && mode !== "absolute"
  };
}
function fromVimFlags(flags, mode) {
  if (flags.number && flags.relativenumber)
    return { enabled: true, mode: "hybrid" };
  if (flags.relativenumber)
    return { enabled: true, mode: "relative" };
  if (flags.number)
    return { enabled: true, mode: "absolute" };
  return { enabled: false, mode };
}

// src/select.ts
function rowSpan(from, to, index) {
  return [index.shownLine(Math.min(from, to)), index.rowEnd(Math.max(from, to))];
}
function lineAfter(line, doc) {
  return line < doc.lines ? doc.lineStart(line + 1) : doc.length;
}
function lineSelection(anchor, head, doc) {
  if (head[0] >= anchor[0]) {
    return { anchor: doc.lineStart(anchor[0]), head: lineAfter(Math.max(anchor[1], head[1]), doc) };
  }
  return { anchor: lineAfter(anchor[1], doc), head: doc.lineStart(head[0]) };
}
function parseLineTarget(text) {
  const match = /^\s*([+\-−]?)\s*(\d{1,9})\s*$/.exec(text);
  if (!match)
    return null;
  const count = Number(match[2]);
  if (match[1] === "")
    return { kind: "absolute", line: count };
  return { kind: "relative", delta: match[1] === "+" ? count : -count };
}
function resolveTarget(target, cursorLine, lineCount, index) {
  const last = Math.max(lineCount, 1);
  if (target.kind === "absolute")
    return index.shownLine(Math.min(Math.max(target.line, 1), last));
  const lastRow = index.screenRow(last);
  const row = Math.min(Math.max(index.screenRow(cursorLine) + target.delta, 1), lastRow);
  return index.lineAtRow(row);
}
function firstNonBlank(text) {
  var _a, _b;
  return (_b = (_a = /^[ \t]*/.exec(text)) == null ? void 0 : _a[0].length) != null ? _b : 0;
}

// src/extension.ts
var DEFAULT_OPTIONS = { mode: "hybrid", absoluteInInsert: false, selectLines: true };
var optionsFacet = import_state.Facet.define({
  combine: (values) => {
    var _a;
    return (_a = values[0]) != null ? _a : DEFAULT_OPTIONS;
  }
});
var setVimInsert = import_state.StateEffect.define();
var vimInsert = import_state.StateField.define({
  create: () => false,
  update(value, tr) {
    for (const effect of tr.effects)
      if (effect.is(setVimInsert))
        value = effect.value;
    return value;
  }
});
var vimWatcher = import_view.ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.view = view;
      this.adapter = null;
      this.destroyed = false;
      this.onModeChange = (event) => {
        const insert = event.mode === "insert" || event.mode === "replace";
        queueMicrotask(() => {
          if (this.destroyed || this.view.state.field(vimInsert, false) === insert)
            return;
          this.view.dispatch({ effects: setVimInsert.of(insert) });
        });
      };
      this.attach();
    }
    update() {
      this.attach();
    }
    destroy() {
      var _a;
      this.destroyed = true;
      (_a = this.adapter) == null ? void 0 : _a.off("vim-mode-change", this.onModeChange);
      this.adapter = null;
    }
    attach() {
      var _a, _b;
      const adapter = (_a = this.view.cm) != null ? _a : null;
      if (adapter === this.adapter)
        return;
      (_b = this.adapter) == null ? void 0 : _b.off("vim-mode-change", this.onModeChange);
      this.adapter = adapter;
      adapter == null ? void 0 : adapter.on("vim-mode-change", this.onModeChange);
    }
  }
);
var NumberMarker = class extends import_view.GutterMarker {
  constructor(text, current2) {
    super();
    this.text = text;
    if (current2)
      this.elementClass = "hln-current";
  }
  eq(other) {
    return other instanceof NumberMarker && other.text === this.text && other.elementClass === this.elementClass;
  }
  toDOM(view) {
    return view.dom.ownerDocument.createTextNode(this.text);
  }
};
var contexts = /* @__PURE__ */ new WeakMap();
function labelContext(state) {
  var _a;
  let context = contexts.get(state);
  if (context)
    return context;
  const folds = [];
  (0, import_language.foldedRanges)(state).between(0, state.doc.length, (from, to) => {
    folds.push([state.doc.lineAt(from).number, state.doc.lineAt(to).number]);
  });
  const options = state.facet(optionsFacet);
  const insert = (_a = state.field(vimInsert, false)) != null ? _a : false;
  context = {
    mode: options.absoluteInInsert && insert ? "absolute" : options.mode,
    // The head, not the anchor: in a Vim visual selection it is the cursor.
    cursorLine: state.doc.lineAt(state.selection.main.head).number,
    index: new LineIndex(hiddenSpans(folds))
  };
  contexts.set(state, context);
  return context;
}
function labelsChanged(update) {
  const before = update.startState;
  const after = update.state;
  return update.docChanged || update.selectionSet || (0, import_language.foldedRanges)(before) !== (0, import_language.foldedRanges)(after) || before.facet(optionsFacet) !== after.facet(optionsFacet) || before.field(vimInsert, false) !== after.field(vimInsert, false);
}
function docLines(state) {
  const doc = state.doc;
  return { lines: doc.lines, length: doc.length, lineStart: (line) => doc.line(line).from };
}
function blockSpan(state, block) {
  const from = state.doc.lineAt(block.from).number;
  const to = state.doc.lineAt(block.to).number;
  return rowSpan(from, to, labelContext(state).index);
}
var SCROLL_RAMP = 80;
var SCROLL_MAX_STEP = 40;
var SCROLL_INTERVAL_MS = 30;
var lineSelector = import_view.ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.view = view;
      this.drag = null;
      /** The last selection this made and the rows it started from, so Shift-click extends from them. */
      this.last = null;
    }
    destroy() {
      this.stop();
    }
    /** The gutter's mousedown. True when it is handled here. */
    start(block, event) {
      var _a;
      const view = this.view;
      if (!view.state.facet(optionsFacet).selectLines)
        return false;
      if (event.button !== 0 || event.ctrlKey || event.metaKey)
        return false;
      this.stop();
      const state = view.state;
      const clicked = blockSpan(state, block);
      const add = event.altKey && state.facet(import_state.EditorState.allowMultipleSelections);
      let anchor = clicked;
      if (event.shiftKey && !add) {
        const last = this.last;
        const line = state.doc.lineAt(state.selection.main.anchor).number;
        anchor = (last == null ? void 0 : last.selection.eq(state.selection)) ? last.anchor : rowSpan(line, line, labelContext(state).index);
      }
      const others = add ? state.selection.ranges : [];
      const doc = view.dom.ownerDocument;
      const win = (_a = doc.defaultView) != null ? _a : activeWindow;
      const drag = {
        anchor,
        others,
        clientY: event.clientY,
        timer: win.setInterval(() => this.autoScroll(), SCROLL_INTERVAL_MS),
        move: (move) => {
          if ((move.buttons & 1) === 0)
            return this.stop();
          drag.clientY = move.clientY;
          this.extend();
        },
        up: () => this.stop()
      };
      this.drag = drag;
      doc.addEventListener("mousemove", drag.move);
      doc.addEventListener("mouseup", drag.up);
      view.focus();
      this.select(clicked);
      return true;
    }
    /** Selects from the drag's anchor to `head`, keeping the other selections when Alt added this one. */
    select(head) {
      const drag = this.drag;
      if (!drag)
        return;
      const state = this.view.state;
      const { anchor, head: to } = lineSelection(drag.anchor, head, docLines(state));
      const range = import_state.EditorSelection.range(anchor, to);
      const selection = import_state.EditorSelection.create([...drag.others, range], drag.others.length);
      if (!selection.eq(state.selection))
        this.view.dispatch({ selection, userEvent: "select.pointer" });
      this.last = { selection: this.view.state.selection, anchor: drag.anchor };
    }
    /** The rows under the pointer, held to the first and last line of the note. */
    extend() {
      const drag = this.drag;
      if (!drag)
        return;
      const view = this.view;
      const height = drag.clientY - view.documentTop;
      const block = view.lineBlockAtHeight(Math.min(Math.max(height, 0), Math.max(view.contentHeight - 1, 0)));
      this.select(blockSpan(view.state, block));
    }
    /** While the pointer is above or below the editor, scroll towards it and keep selecting. */
    autoScroll() {
      const drag = this.drag;
      if (!drag)
        return;
      const scroller = this.view.scrollDOM;
      const rect = scroller.getBoundingClientRect();
      let past = 0;
      if (drag.clientY < rect.top)
        past = drag.clientY - rect.top;
      else if (drag.clientY > rect.bottom)
        past = drag.clientY - rect.bottom;
      if (past === 0)
        return;
      const step = Math.sign(past) * Math.ceil(Math.min(Math.abs(past), SCROLL_RAMP) / SCROLL_RAMP * SCROLL_MAX_STEP);
      const before = scroller.scrollTop;
      scroller.scrollTop = before + step;
      if (scroller.scrollTop !== before)
        this.extend();
    }
    stop() {
      var _a;
      const drag = this.drag;
      if (!drag)
        return;
      this.drag = null;
      const doc = this.view.dom.ownerDocument;
      doc.removeEventListener("mousemove", drag.move);
      doc.removeEventListener("mouseup", drag.up);
      ((_a = doc.defaultView) != null ? _a : activeWindow).clearInterval(drag.timer);
    }
  }
);
function goToLine(view, text) {
  const target = parseLineTarget(text);
  if (!target)
    return false;
  const state = view.state;
  const cursorLine = state.doc.lineAt(state.selection.main.head).number;
  const line = state.doc.line(resolveTarget(target, cursorLine, state.doc.lines, labelContext(state).index));
  const pos = line.from + firstNonBlank(line.text);
  view.dispatch({ selection: import_state.EditorSelection.cursor(pos), scrollIntoView: true, userEvent: "select" });
  return true;
}
var numberGutter = (0, import_view.gutter)({
  // `cm-lineNumbers` picks up the theme's styling for line numbers.
  class: "cm-lineNumbers hln-gutter",
  lineMarker(view, block) {
    const line = view.state.doc.lineAt(block.from).number;
    const context = labelContext(view.state);
    const current2 = context.index.shownLine(context.cursorLine) === line;
    return new NumberMarker(lineLabel(line, context), current2);
  },
  lineMarkerChange: labelsChanged,
  domEventHandlers: {
    mousedown: (view, block, event) => {
      var _a, _b;
      return (_b = (_a = view.plugin(lineSelector)) == null ? void 0 : _a.start(block, event)) != null ? _b : false;
    }
  },
  initialSpacer: (view) => new NumberMarker(widestLabel(view.state.doc.lines), false),
  updateSpacer(spacer, update) {
    const widest = widestLabel(update.state.doc.lines);
    return spacer instanceof NumberMarker && spacer.text === widest ? spacer : new NumberMarker(widest, false);
  }
});
function hybridLineNumbers(options) {
  return [
    optionsFacet.of(options),
    vimInsert,
    vimWatcher,
    lineSelector,
    numberGutter,
    // Lets the stylesheet hide Obsidian's own line numbers in this editor,
    // so there is one column of numbers, not two.
    import_view.EditorView.editorAttributes.of({ class: options.selectLines ? "hln-active hln-select-lines" : "hln-active" })
  ];
}

// src/locales/de.ts
var de = {
  "command.toggle": "Zeilennummern ein- oder ausblenden",
  "command.nextMode": "Zum n\xE4chsten Nummerierungsmodus wechseln",
  "command.goTo": "Zu relativer Zeile springen \u2026",
  "modal.title": "Zu relativer Zeile springen",
  "modal.placeholder": "+12, -5 oder 42",
  "modal.label": "Zeilen zum Verschieben oder eine Zeilennummer",
  "modal.hint": "+ geht so viele Zeilen nach unten, - nach oben; ein eingeklappter Abschnitt z\xE4hlt als eine Zeile. Eine einfache Zahl springt zu dieser Zeile.",
  "modal.invalid": "Gib +12 f\xFCr abw\xE4rts, -5 f\xFCr aufw\xE4rts oder 42 f\xFCr Zeile 42 ein.",
  "mode.hybrid": "Hybrid: Zeilennummer in der Cursorzeile, sonst der Abstand",
  "mode.relative": "Relativ: 0 in der Cursorzeile, sonst der Abstand",
  "mode.absolute": "Absolut: nur Zeilennummern",
  "setting.enabled.name": "Zeilennummern anzeigen",
  "setting.enabled.desc": "Ersetzt die Zeilennummern von Obsidian, solange es eingeschaltet ist \u2013 unabh\xE4ngig davon, ob diese unter \u201EEditor\u201C aktiviert sind.",
  "setting.mode.name": "Nummerierung",
  "setting.mode.desc": "Ein eingeklappter Abschnitt z\xE4hlt als eine Zeile, so wie Vim einen Sprung wie 5j z\xE4hlt.",
  "setting.absoluteInInsert.name": "Absolute Nummern im Vim-Einf\xFCgemodus",
  "setting.absoluteInInsert.desc": "Relative Nummern im Normal- und Visuell-Modus, Zeilennummern beim Tippen. Erfordert Vim-Tastenbelegung.",
  "setting.selectLines.name": "Zeilen per Klick auf die Nummern ausw\xE4hlen",
  "setting.selectLines.desc": "Klicke auf eine Nummer, um ihre Zeile auszuw\xE4hlen, ziehe, um mehrere auszuw\xE4hlen, Umschalt+Klick erweitert die Auswahl, Alt+Klick (Option auf dem Mac) f\xFCgt eine Zeile als weitere Auswahl hinzu."
};
var de_default = de;

// src/locales/en.ts
var en = {
  // Commands
  "command.toggle": "Toggle line numbers",
  "command.nextMode": "Switch to the next numbering mode",
  "command.goTo": "Go to relative line\u2026",
  // The go-to-line dialog
  "modal.title": "Go to relative line",
  "modal.placeholder": "+12, -5 or 42",
  "modal.label": "Rows to move, or a line number",
  "modal.hint": "+ moves down and - moves up that many lines, a folded section counting as one. A plain number goes to that line.",
  "modal.invalid": "Type +12 to move down, -5 to move up, or 42 to go to line 42.",
  // Settings
  "mode.hybrid": "Hybrid: line number on the cursor line, distance elsewhere",
  "mode.relative": "Relative: 0 on the cursor line, distance elsewhere",
  "mode.absolute": "Absolute: line numbers only",
  "setting.enabled.name": "Show line numbers",
  "setting.enabled.desc": "Replaces Obsidian's own line numbers while it is on, whether or not those are switched on under Editor.",
  "setting.mode.name": "Numbering",
  "setting.mode.desc": "A folded section counts as one line, the way Vim counts a jump such as 5j.",
  "setting.absoluteInInsert.name": "Absolute numbers in Vim insert mode",
  "setting.absoluteInInsert.desc": "Relative numbers in normal and visual mode, line numbers while typing. Needs Vim key bindings.",
  "setting.selectLines.name": "Select lines by clicking the numbers",
  "setting.selectLines.desc": "Click a number to select its line, drag to select several, Shift-click to extend the selection, Alt-click (Option on a Mac) to add a line as another selection."
};
var en_default = en;

// src/locales/es.ts
var es = {
  "command.toggle": "Mostrar u ocultar los n\xFAmeros de l\xEDnea",
  "command.nextMode": "Pasar al siguiente modo de numeraci\xF3n",
  "command.goTo": "Ir a una l\xEDnea relativa\u2026",
  "modal.title": "Ir a una l\xEDnea relativa",
  "modal.placeholder": "+12, -5 o 42",
  "modal.label": "Filas que mover, o un n\xFAmero de l\xEDnea",
  "modal.hint": "+ baja y - sube esa cantidad de l\xEDneas, y una secci\xF3n plegada cuenta como una. Un n\xFAmero solo va a esa l\xEDnea.",
  "modal.invalid": "Escribe +12 para bajar, -5 para subir o 42 para ir a la l\xEDnea 42.",
  "mode.hybrid": "H\xEDbrido: n\xFAmero de l\xEDnea en la l\xEDnea del cursor, distancia en el resto",
  "mode.relative": "Relativo: 0 en la l\xEDnea del cursor, distancia en el resto",
  "mode.absolute": "Absoluto: solo n\xFAmeros de l\xEDnea",
  "setting.enabled.name": "Mostrar n\xFAmeros de l\xEDnea",
  "setting.enabled.desc": "Sustituye los n\xFAmeros de l\xEDnea de Obsidian mientras est\xE1 activado, est\xE9n o no activados en Editor.",
  "setting.mode.name": "Numeraci\xF3n",
  "setting.mode.desc": "Una secci\xF3n plegada cuenta como una l\xEDnea, igual que Vim cuenta un salto como 5j.",
  "setting.absoluteInInsert.name": "N\xFAmeros absolutos en el modo de inserci\xF3n de Vim",
  "setting.absoluteInInsert.desc": "N\xFAmeros relativos en los modos normal y visual, n\xFAmeros de l\xEDnea mientras escribes. Requiere los atajos de teclado de Vim.",
  "setting.selectLines.name": "Seleccionar l\xEDneas haciendo clic en los n\xFAmeros",
  "setting.selectLines.desc": "Haz clic en un n\xFAmero para seleccionar su l\xEDnea, arrastra para seleccionar varias, May\xFAs+clic para ampliar la selecci\xF3n y Alt+clic (Opci\xF3n en Mac) para a\xF1adir una l\xEDnea como otra selecci\xF3n."
};
var es_default = es;

// src/locales/fr.ts
var fr = {
  "command.toggle": "Afficher ou masquer les num\xE9ros de ligne",
  "command.nextMode": "Passer au mode de num\xE9rotation suivant",
  "command.goTo": "Aller \xE0 une ligne relative\u2026",
  "modal.title": "Aller \xE0 une ligne relative",
  "modal.placeholder": "+12, -5 ou 42",
  "modal.label": "Lignes \xE0 parcourir, ou un num\xE9ro de ligne",
  "modal.hint": "+ descend et - monte de ce nombre de lignes, une section repli\xE9e comptant pour une. Un nombre seul m\xE8ne \xE0 cette ligne.",
  "modal.invalid": "Tapez +12 pour descendre, -5 pour monter, ou 42 pour aller \xE0 la ligne 42.",
  "mode.hybrid": "Hybride : num\xE9ro de ligne sur la ligne du curseur, distance ailleurs",
  "mode.relative": "Relatif : 0 sur la ligne du curseur, distance ailleurs",
  "mode.absolute": "Absolu : num\xE9ros de ligne uniquement",
  "setting.enabled.name": "Afficher les num\xE9ros de ligne",
  "setting.enabled.desc": "Remplace les num\xE9ros de ligne d\u2019Obsidian tant que c\u2019est activ\xE9, qu\u2019ils soient activ\xE9s ou non dans \xC9diteur.",
  "setting.mode.name": "Num\xE9rotation",
  "setting.mode.desc": "Une section repli\xE9e compte pour une ligne, comme Vim compte un saut tel que 5j.",
  "setting.absoluteInInsert.name": "Num\xE9ros absolus en mode insertion de Vim",
  "setting.absoluteInInsert.desc": "Num\xE9ros relatifs en modes normal et visuel, num\xE9ros de ligne pendant la saisie. N\xE9cessite les raccourcis clavier Vim.",
  "setting.selectLines.name": "S\xE9lectionner des lignes en cliquant sur les num\xE9ros",
  "setting.selectLines.desc": "Cliquez sur un num\xE9ro pour s\xE9lectionner sa ligne, faites glisser pour en s\xE9lectionner plusieurs, Maj+clic pour \xE9tendre la s\xE9lection, Alt+clic (Option sur Mac) pour ajouter une ligne comme s\xE9lection suppl\xE9mentaire."
};
var fr_default = fr;

// src/locales/ja.ts
var ja = {
  "command.toggle": "\u884C\u756A\u53F7\u306E\u8868\u793A\u3092\u5207\u308A\u66FF\u3048",
  "command.nextMode": "\u6B21\u306E\u756A\u53F7\u30E2\u30FC\u30C9\u306B\u5207\u308A\u66FF\u3048",
  "command.goTo": "\u76F8\u5BFE\u884C\u3078\u79FB\u52D5\u2026",
  "modal.title": "\u76F8\u5BFE\u884C\u3078\u79FB\u52D5",
  "modal.placeholder": "+12\u3001-5\u3001\u307E\u305F\u306F 42",
  "modal.label": "\u79FB\u52D5\u3059\u308B\u884C\u6570\u3001\u307E\u305F\u306F\u884C\u756A\u53F7",
  "modal.hint": "+ \u306F\u4E0B\u3078\u3001- \u306F\u4E0A\u3078\u305D\u306E\u884C\u6570\u3060\u3051\u79FB\u52D5\u3057\u307E\u3059\uFF08\u6298\u308A\u305F\u305F\u3093\u3060\u90E8\u5206\u306F 1 \u884C\u3068\u3057\u3066\u6570\u3048\u307E\u3059\uFF09\u3002\u6570\u5B57\u3060\u3051\u306A\u3089\u305D\u306E\u884C\u3078\u79FB\u52D5\u3057\u307E\u3059\u3002",
  "modal.invalid": "+12 \u3067\u4E0B\u3078\u3001-5 \u3067\u4E0A\u3078\u79FB\u52D5\u300142 \u3067 42 \u884C\u76EE\u3078\u79FB\u52D5\u3057\u307E\u3059\u3002",
  "mode.hybrid": "\u30CF\u30A4\u30D6\u30EA\u30C3\u30C9: \u30AB\u30FC\u30BD\u30EB\u884C\u306F\u884C\u756A\u53F7\u3001\u305D\u308C\u4EE5\u5916\u306F\u8DDD\u96E2",
  "mode.relative": "\u76F8\u5BFE: \u30AB\u30FC\u30BD\u30EB\u884C\u306F 0\u3001\u305D\u308C\u4EE5\u5916\u306F\u8DDD\u96E2",
  "mode.absolute": "\u7D76\u5BFE: \u884C\u756A\u53F7\u306E\u307F",
  "setting.enabled.name": "\u884C\u756A\u53F7\u3092\u8868\u793A",
  "setting.enabled.desc": "\u30AA\u30F3\u306E\u9593\u306F Obsidian \u6A19\u6E96\u306E\u884C\u756A\u53F7\u3092\u7F6E\u304D\u63DB\u3048\u307E\u3059\u3002\u300C\u30A8\u30C7\u30A3\u30BF\u300D\u3067\u6A19\u6E96\u306E\u884C\u756A\u53F7\u304C\u30AA\u30F3\u304B\u3069\u3046\u304B\u306F\u95A2\u4FC2\u3042\u308A\u307E\u305B\u3093\u3002",
  "setting.mode.name": "\u756A\u53F7\u306E\u4ED8\u3051\u65B9",
  "setting.mode.desc": "\u6298\u308A\u305F\u305F\u3093\u3060\u90E8\u5206\u306F 1 \u884C\u3068\u3057\u3066\u6570\u3048\u307E\u3059\u3002Vim \u304C 5j \u306E\u3088\u3046\u306A\u79FB\u52D5\u3092\u6570\u3048\u308B\u306E\u3068\u540C\u3058\u3067\u3059\u3002",
  "setting.absoluteInInsert.name": "Vim \u306E\u633F\u5165\u30E2\u30FC\u30C9\u3067\u306F\u7D76\u5BFE\u756A\u53F7\u3092\u4F7F\u3046",
  "setting.absoluteInInsert.desc": "\u30CE\u30FC\u30DE\u30EB\u30E2\u30FC\u30C9\u3068\u30D3\u30B8\u30E5\u30A2\u30EB\u30E2\u30FC\u30C9\u3067\u306F\u76F8\u5BFE\u756A\u53F7\u3001\u5165\u529B\u4E2D\u306F\u884C\u756A\u53F7\u306B\u306A\u308A\u307E\u3059\u3002Vim \u30AD\u30FC\u30D0\u30A4\u30F3\u30C9\u304C\u5FC5\u8981\u3067\u3059\u3002",
  "setting.selectLines.name": "\u756A\u53F7\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u884C\u3092\u9078\u629E",
  "setting.selectLines.desc": "\u756A\u53F7\u3092\u30AF\u30EA\u30C3\u30AF\u3059\u308B\u3068\u305D\u306E\u884C\u3092\u9078\u629E\u3057\u3001\u30C9\u30E9\u30C3\u30B0\u3067\u8907\u6570\u884C\u3092\u9078\u629E\u3057\u307E\u3059\u3002Shift+\u30AF\u30EA\u30C3\u30AF\u3067\u9078\u629E\u3092\u62E1\u5F35\u3001Alt+\u30AF\u30EA\u30C3\u30AF\uFF08Mac \u3067\u306F Option\uFF09\u3067\u5225\u306E\u9078\u629E\u3068\u3057\u3066\u884C\u3092\u8FFD\u52A0\u3057\u307E\u3059\u3002"
};
var ja_default = ja;

// src/locales/ko.ts
var ko = {
  "command.toggle": "\uC904 \uBC88\uD638 \uD45C\uC2DC \uC804\uD658",
  "command.nextMode": "\uB2E4\uC74C \uBC88\uD638 \uBAA8\uB4DC\uB85C \uC804\uD658",
  "command.goTo": "\uC0C1\uB300 \uC904\uB85C \uC774\uB3D9\u2026",
  "modal.title": "\uC0C1\uB300 \uC904\uB85C \uC774\uB3D9",
  "modal.placeholder": "+12, -5 \uB610\uB294 42",
  "modal.label": "\uC774\uB3D9\uD560 \uC904 \uC218 \uB610\uB294 \uC904 \uBC88\uD638",
  "modal.hint": "+\uB294 \uC544\uB798\uB85C, -\uB294 \uC704\uB85C \uADF8 \uC904 \uC218\uB9CC\uD07C \uC774\uB3D9\uD558\uBA70 \uC811\uD78C \uAD6C\uC5ED\uC740 \uD55C \uC904\uB85C \uC149\uB2C8\uB2E4. \uC22B\uC790\uB9CC \uC785\uB825\uD558\uBA74 \uADF8 \uC904\uB85C \uC774\uB3D9\uD569\uB2C8\uB2E4.",
  "modal.invalid": "\uC544\uB798\uB85C \uC774\uB3D9\uD558\uB824\uBA74 +12, \uC704\uB85C \uC774\uB3D9\uD558\uB824\uBA74 -5, 42\uBC88\uC9F8 \uC904\uB85C \uAC00\uB824\uBA74 42\uB97C \uC785\uB825\uD558\uC138\uC694.",
  "mode.hybrid": "\uD63C\uD569: \uCEE4\uC11C \uC904\uC5D0\uB294 \uC904 \uBC88\uD638, \uB098\uBA38\uC9C0\uB294 \uAC70\uB9AC",
  "mode.relative": "\uC0C1\uB300: \uCEE4\uC11C \uC904\uC740 0, \uB098\uBA38\uC9C0\uB294 \uAC70\uB9AC",
  "mode.absolute": "\uC808\uB300: \uC904 \uBC88\uD638\uB9CC",
  "setting.enabled.name": "\uC904 \uBC88\uD638 \uD45C\uC2DC",
  "setting.enabled.desc": "\uCF1C\uC838 \uC788\uB294 \uB3D9\uC548 Obsidian \uC790\uCCB4 \uC904 \uBC88\uD638\uB97C \uB300\uC2E0\uD569\uB2C8\uB2E4. \uD3B8\uC9D1\uAE30\uC5D0\uC11C \uC790\uCCB4 \uC904 \uBC88\uD638\uAC00 \uCF1C\uC838 \uC788\uB294\uC9C0\uB294 \uC0C1\uAD00\uC5C6\uC2B5\uB2C8\uB2E4.",
  "setting.mode.name": "\uBC88\uD638 \uB9E4\uAE30\uAE30",
  "setting.mode.desc": "\uC811\uD78C \uAD6C\uC5ED\uC740 \uD55C \uC904\uB85C \uC149\uB2C8\uB2E4. Vim\uC774 5j \uAC19\uC740 \uC774\uB3D9\uC744 \uC138\uB294 \uBC29\uC2DD\uACFC \uAC19\uC2B5\uB2C8\uB2E4.",
  "setting.absoluteInInsert.name": "Vim \uC0BD\uC785 \uBAA8\uB4DC\uC5D0\uC11C \uC808\uB300 \uBC88\uD638 \uC0AC\uC6A9",
  "setting.absoluteInInsert.desc": "\uC77C\uBC18 \uBC0F \uBE44\uC8FC\uC5BC \uBAA8\uB4DC\uC5D0\uC11C\uB294 \uC0C1\uB300 \uBC88\uD638, \uC785\uB825\uD558\uB294 \uB3D9\uC548\uC740 \uC904 \uBC88\uD638\uB97C \uD45C\uC2DC\uD569\uB2C8\uB2E4. Vim \uD0A4 \uBC14\uC778\uB529\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.",
  "setting.selectLines.name": "\uBC88\uD638\uB97C \uD074\uB9AD\uD574 \uC904 \uC120\uD0DD",
  "setting.selectLines.desc": "\uBC88\uD638\uB97C \uD074\uB9AD\uD558\uBA74 \uADF8 \uC904\uC774 \uC120\uD0DD\uB418\uACE0, \uB04C\uBA74 \uC5EC\uB7EC \uC904\uC774 \uC120\uD0DD\uB429\uB2C8\uB2E4. Shift+\uD074\uB9AD\uC740 \uC120\uD0DD\uC744 \uD655\uC7A5\uD558\uACE0, Alt+\uD074\uB9AD(Mac\uC740 Option)\uC740 \uC904\uC744 \uBCC4\uB3C4 \uC120\uD0DD\uC73C\uB85C \uCD94\uAC00\uD569\uB2C8\uB2E4."
};
var ko_default = ko;

// src/locales/pt-BR.ts
var ptBR = {
  "command.toggle": "Mostrar ou ocultar os n\xFAmeros de linha",
  "command.nextMode": "Mudar para o pr\xF3ximo modo de numera\xE7\xE3o",
  "command.goTo": "Ir para uma linha relativa\u2026",
  "modal.title": "Ir para uma linha relativa",
  "modal.placeholder": "+12, -5 ou 42",
  "modal.label": "Linhas a mover, ou um n\xFAmero de linha",
  "modal.hint": "+ desce e - sobe essa quantidade de linhas, e uma se\xE7\xE3o recolhida conta como uma. Um n\xFAmero simples vai para essa linha.",
  "modal.invalid": "Digite +12 para descer, -5 para subir ou 42 para ir \xE0 linha 42.",
  "mode.hybrid": "H\xEDbrido: n\xFAmero da linha na linha do cursor, dist\xE2ncia nas demais",
  "mode.relative": "Relativo: 0 na linha do cursor, dist\xE2ncia nas demais",
  "mode.absolute": "Absoluto: apenas n\xFAmeros de linha",
  "setting.enabled.name": "Mostrar n\xFAmeros de linha",
  "setting.enabled.desc": "Substitui os n\xFAmeros de linha do pr\xF3prio Obsidian enquanto estiver ativado, estejam eles ativados ou n\xE3o em Editor.",
  "setting.mode.name": "Numera\xE7\xE3o",
  "setting.mode.desc": "Uma se\xE7\xE3o recolhida conta como uma linha, do jeito que o Vim conta um salto como 5j.",
  "setting.absoluteInInsert.name": "N\xFAmeros absolutos no modo de inser\xE7\xE3o do Vim",
  "setting.absoluteInInsert.desc": "N\xFAmeros relativos nos modos normal e visual, n\xFAmeros de linha enquanto voc\xEA digita. Requer as teclas de atalho do Vim.",
  "setting.selectLines.name": "Selecionar linhas clicando nos n\xFAmeros",
  "setting.selectLines.desc": "Clique em um n\xFAmero para selecionar a linha, arraste para selecionar v\xE1rias, Shift+clique para ampliar a sele\xE7\xE3o e Alt+clique (Option no Mac) para adicionar uma linha como outra sele\xE7\xE3o."
};
var pt_BR_default = ptBR;

// src/locales/ru.ts
var ru = {
  "command.toggle": "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0438\u043B\u0438 \u0441\u043A\u0440\u044B\u0442\u044C \u043D\u043E\u043C\u0435\u0440\u0430 \u0441\u0442\u0440\u043E\u043A",
  "command.nextMode": "\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043D\u0430 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0440\u0435\u0436\u0438\u043C \u043D\u0443\u043C\u0435\u0440\u0430\u0446\u0438\u0438",
  "command.goTo": "\u041F\u0435\u0440\u0435\u0439\u0442\u0438 \u043D\u0430 \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u0443\u044E \u0441\u0442\u0440\u043E\u043A\u0443\u2026",
  "modal.title": "\u041F\u0435\u0440\u0435\u0439\u0442\u0438 \u043D\u0430 \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u0443\u044E \u0441\u0442\u0440\u043E\u043A\u0443",
  "modal.placeholder": "+12, -5 \u0438\u043B\u0438 42",
  "modal.label": "\u041D\u0430 \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0441\u0442\u0440\u043E\u043A \u0441\u0434\u0432\u0438\u043D\u0443\u0442\u044C\u0441\u044F \u0438\u043B\u0438 \u043D\u043E\u043C\u0435\u0440 \u0441\u0442\u0440\u043E\u043A\u0438",
  "modal.hint": "+ \u0441\u0434\u0432\u0438\u0433\u0430\u0435\u0442 \u0432\u043D\u0438\u0437, \u0430 - \u0432\u0432\u0435\u0440\u0445 \u043D\u0430 \u0441\u0442\u043E\u043B\u044C\u043A\u043E \u0441\u0442\u0440\u043E\u043A, \u043F\u0440\u0438\u0447\u0451\u043C \u0441\u0432\u0451\u0440\u043D\u0443\u0442\u044B\u0439 \u0440\u0430\u0437\u0434\u0435\u043B \u0441\u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u0437\u0430 \u043E\u0434\u043D\u0443. \u041F\u0440\u043E\u0441\u0442\u043E \u0447\u0438\u0441\u043B\u043E \u2014 \u043F\u0435\u0440\u0435\u0445\u043E\u0434 \u043D\u0430 \u044D\u0442\u0443 \u0441\u0442\u0440\u043E\u043A\u0443.",
  "modal.invalid": "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 +12, \u0447\u0442\u043E\u0431\u044B \u0441\u0434\u0432\u0438\u043D\u0443\u0442\u044C\u0441\u044F \u0432\u043D\u0438\u0437, -5 \u2014 \u0432\u0432\u0435\u0440\u0445, \u0438\u043B\u0438 42, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0439\u0442\u0438 \u043D\u0430 \u0441\u0442\u0440\u043E\u043A\u0443 42.",
  "mode.hybrid": "\u0413\u0438\u0431\u0440\u0438\u0434\u043D\u0430\u044F: \u043D\u043E\u043C\u0435\u0440 \u0441\u0442\u0440\u043E\u043A\u0438 \u0443 \u043A\u0443\u0440\u0441\u043E\u0440\u0430, \u0440\u0430\u0441\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0443 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0445",
  "mode.relative": "\u041E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F: 0 \u0443 \u043A\u0443\u0440\u0441\u043E\u0440\u0430, \u0440\u0430\u0441\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0443 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0445",
  "mode.absolute": "\u0410\u0431\u0441\u043E\u043B\u044E\u0442\u043D\u0430\u044F: \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u043E\u043C\u0435\u0440\u0430 \u0441\u0442\u0440\u043E\u043A",
  "setting.enabled.name": "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043D\u043E\u043C\u0435\u0440\u0430 \u0441\u0442\u0440\u043E\u043A",
  "setting.enabled.desc": "\u0417\u0430\u043C\u0435\u043D\u044F\u0435\u0442 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u043D\u043E\u043C\u0435\u0440\u0430 \u0441\u0442\u0440\u043E\u043A Obsidian, \u043F\u043E\u043A\u0430 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E, \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u043E\u0442 \u0442\u043E\u0433\u043E, \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u044B \u043B\u0438 \u043E\u043D\u0438 \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \xAB\u0420\u0435\u0434\u0430\u043A\u0442\u043E\u0440\xBB.",
  "setting.mode.name": "\u041D\u0443\u043C\u0435\u0440\u0430\u0446\u0438\u044F",
  "setting.mode.desc": "\u0421\u0432\u0451\u0440\u043D\u0443\u0442\u044B\u0439 \u0440\u0430\u0437\u0434\u0435\u043B \u0441\u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u043E\u0434\u043D\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u043E\u0439 \u2014 \u0442\u0430\u043A \u0436\u0435, \u043A\u0430\u043A Vim \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u043F\u0435\u0440\u0435\u0445\u043E\u0434 \u0432\u0440\u043E\u0434\u0435 5j.",
  "setting.absoluteInInsert.name": "\u0410\u0431\u0441\u043E\u043B\u044E\u0442\u043D\u044B\u0435 \u043D\u043E\u043C\u0435\u0440\u0430 \u0432 \u0440\u0435\u0436\u0438\u043C\u0435 \u0432\u0441\u0442\u0430\u0432\u043A\u0438 Vim",
  "setting.absoluteInInsert.desc": "\u041E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043D\u043E\u043C\u0435\u0440\u0430 \u0432 \u043E\u0431\u044B\u0447\u043D\u043E\u043C \u0438 \u0432\u0438\u0437\u0443\u0430\u043B\u044C\u043D\u043E\u043C \u0440\u0435\u0436\u0438\u043C\u0430\u0445, \u043D\u043E\u043C\u0435\u0440\u0430 \u0441\u0442\u0440\u043E\u043A \u043F\u0440\u0438 \u0432\u0432\u043E\u0434\u0435. \u041D\u0443\u0436\u043D\u044B \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0438 \u043A\u043B\u0430\u0432\u0438\u0448 Vim.",
  "setting.selectLines.name": "\u0412\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438 \u0449\u0435\u043B\u0447\u043A\u043E\u043C \u043F\u043E \u043D\u043E\u043C\u0435\u0440\u0430\u043C",
  "setting.selectLines.desc": "\u0429\u0451\u043B\u043A\u043D\u0438\u0442\u0435 \u043F\u043E \u043D\u043E\u043C\u0435\u0440\u0443, \u0447\u0442\u043E\u0431\u044B \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443, \u043F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u044C \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E, Shift+\u0449\u0435\u043B\u0447\u043E\u043A \u0440\u0430\u0441\u0448\u0438\u0440\u044F\u0435\u0442 \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u0438\u0435, Alt+\u0449\u0435\u043B\u0447\u043E\u043A (Option \u043D\u0430 Mac) \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442 \u0441\u0442\u0440\u043E\u043A\u0443 \u043A\u0430\u043A \u0435\u0449\u0451 \u043E\u0434\u043D\u043E \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u0438\u0435."
};
var ru_default = ru;

// src/locales/zh.ts
var zh = {
  "command.toggle": "\u663E\u793A\u6216\u9690\u85CF\u884C\u53F7",
  "command.nextMode": "\u5207\u6362\u5230\u4E0B\u4E00\u79CD\u7F16\u53F7\u6A21\u5F0F",
  "command.goTo": "\u8DF3\u8F6C\u5230\u76F8\u5BF9\u884C\u2026",
  "modal.title": "\u8DF3\u8F6C\u5230\u76F8\u5BF9\u884C",
  "modal.placeholder": "+12\u3001-5 \u6216 42",
  "modal.label": "\u8981\u79FB\u52A8\u7684\u884C\u6570\uFF0C\u6216\u884C\u53F7",
  "modal.hint": "+ \u5411\u4E0B\u3001- \u5411\u4E0A\u79FB\u52A8\u76F8\u5E94\u884C\u6570\uFF0C\u6298\u53E0\u7684\u90E8\u5206\u7B97\u4E00\u884C\u3002\u76F4\u63A5\u8F93\u5165\u6570\u5B57\u5219\u8DF3\u8F6C\u5230\u8BE5\u884C\u3002",
  "modal.invalid": "\u8F93\u5165 +12 \u5411\u4E0B\u79FB\u52A8\uFF0C-5 \u5411\u4E0A\u79FB\u52A8\uFF0C\u6216\u8F93\u5165 42 \u8DF3\u8F6C\u5230\u7B2C 42 \u884C\u3002",
  "mode.hybrid": "\u6DF7\u5408\uFF1A\u5149\u6807\u6240\u5728\u884C\u663E\u793A\u884C\u53F7\uFF0C\u5176\u4ED6\u884C\u663E\u793A\u8DDD\u79BB",
  "mode.relative": "\u76F8\u5BF9\uFF1A\u5149\u6807\u6240\u5728\u884C\u4E3A 0\uFF0C\u5176\u4ED6\u884C\u663E\u793A\u8DDD\u79BB",
  "mode.absolute": "\u7EDD\u5BF9\uFF1A\u4EC5\u663E\u793A\u884C\u53F7",
  "setting.enabled.name": "\u663E\u793A\u884C\u53F7",
  "setting.enabled.desc": "\u5F00\u542F\u65F6\u4F1A\u66FF\u6362 Obsidian \u81EA\u5E26\u7684\u884C\u53F7\uFF0C\u65E0\u8BBA\u201C\u7F16\u8F91\u5668\u201D\u4E2D\u662F\u5426\u5DF2\u5F00\u542F\u81EA\u5E26\u884C\u53F7\u3002",
  "setting.mode.name": "\u7F16\u53F7\u65B9\u5F0F",
  "setting.mode.desc": "\u6298\u53E0\u7684\u90E8\u5206\u7B97\u4E00\u884C\uFF0C\u5C31\u50CF Vim \u8BA1\u7B97 5j \u8FD9\u6837\u7684\u8DF3\u8F6C\u4E00\u6837\u3002",
  "setting.absoluteInInsert.name": "Vim \u63D2\u5165\u6A21\u5F0F\u4E0B\u4F7F\u7528\u7EDD\u5BF9\u884C\u53F7",
  "setting.absoluteInInsert.desc": "\u666E\u901A\u548C\u53EF\u89C6\u6A21\u5F0F\u4E0B\u663E\u793A\u76F8\u5BF9\u884C\u53F7\uFF0C\u8F93\u5165\u65F6\u663E\u793A\u884C\u53F7\u3002\u9700\u8981 Vim \u952E\u4F4D\u3002",
  "setting.selectLines.name": "\u70B9\u51FB\u884C\u53F7\u9009\u62E9\u884C",
  "setting.selectLines.desc": "\u70B9\u51FB\u884C\u53F7\u9009\u4E2D\u8BE5\u884C\uFF0C\u62D6\u52A8\u53EF\u9009\u4E2D\u591A\u884C\uFF0CShift \u52A0\u70B9\u51FB\u53EF\u6269\u5C55\u9009\u533A\uFF0CAlt \u52A0\u70B9\u51FB\uFF08Mac \u4E0A\u4E3A Option\uFF09\u53EF\u628A\u4E00\u884C\u6DFB\u52A0\u4E3A\u53E6\u4E00\u4E2A\u9009\u533A\u3002"
};
var zh_default = zh;

// src/i18n.ts
var LOCALES = ["en", "zh", "ja", "ko", "es", "de", "fr", "pt-BR", "ru"];
var CATALOGS = { en: en_default, zh: zh_default, ja: ja_default, ko: ko_default, es: es_default, de: de_default, fr: fr_default, "pt-BR": pt_BR_default, ru: ru_default };
function resolveLocale(code) {
  var _a;
  const wanted = code == null ? void 0 : code.trim().toLowerCase();
  return (_a = LOCALES.find((l) => l.toLowerCase() === wanted)) != null ? _a : null;
}
var LANGUAGE_KEY = "language";
function detectLocale(getLanguage) {
  var _a;
  try {
    const code = getLanguage ? getLanguage() : typeof window === "undefined" ? null : window.localStorage.getItem(LANGUAGE_KEY);
    return (_a = resolveLocale(code)) != null ? _a : "en";
  } catch (e) {
    return "en";
  }
}
var current = detectLocale();
function format(text, vars) {
  if (!vars)
    return text;
  return text.replace(/\{(\w+)\}/g, (whole, name) => name in vars ? String(vars[name]) : whole);
}
function t(key, ...args) {
  const vars = args[0];
  return format(CATALOGS[current][key] || en_default[key], vars);
}

// src/more-list.ts
var PICKS = [
  { id: "url-cards", name: "URL Cards", desc: "Show web addresses as cards." },
  { id: "vim-config", name: "Vim Config", desc: "Load a vimrc-style file from your vault." },
  { id: "section-numbering", name: "Section Numbering", desc: "Number headings as an outline, links stay intact." }
];

// src/more-link.ts
var ENGLISH = { heading: "More plugins by Siulved54", button: "View" };
var TEXT = {
  en: ENGLISH,
  zh: { heading: "Siulved54 \u7684\u66F4\u591A\u63D2\u4EF6", button: "\u67E5\u770B" },
  ja: { heading: "Siulved54 \u306E\u305D\u306E\u4ED6\u306E\u30D7\u30E9\u30B0\u30A4\u30F3", button: "\u8868\u793A" },
  ko: { heading: "Siulved54\uC758 \uB2E4\uB978 \uD50C\uB7EC\uADF8\uC778", button: "\uBCF4\uAE30" },
  es: { heading: "M\xE1s plugins de Siulved54", button: "Ver" },
  de: { heading: "Weitere Plugins von Siulved54", button: "Ansehen" },
  fr: { heading: "Autres plugins de Siulved54", button: "Voir" },
  "pt-BR": { heading: "Mais plugins do Siulved54", button: "Ver" },
  ru: { heading: "\u0414\u0440\u0443\u0433\u0438\u0435 \u043F\u043B\u0430\u0433\u0438\u043D\u044B Siulved54", button: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C" }
};
function moreText(lang = defaultLang()) {
  var _a, _b, _c;
  return (_c = (_b = TEXT[lang]) != null ? _b : TEXT[(_a = lang.split("-")[0]) != null ? _a : ""]) != null ? _c : ENGLISH;
}
function defaultLang() {
  return typeof document !== "undefined" && document.documentElement.lang || "en";
}
function moreUrl(id) {
  return `obsidian://show-plugin?id=${encodeURIComponent(id)}`;
}
function openMore(id) {
  if (PICKS.some((p) => p.id === id))
    window.open(moreUrl(id));
}
function renderMore(containerEl, make, lang) {
  if (!PICKS.length)
    return;
  const text = moreText(lang);
  make(containerEl).setName(text.heading).setHeading();
  for (const pick of PICKS) {
    make(containerEl).setName(pick.name).setDesc(pick.desc).addButton((b) => b.setButtonText(text.button).onClick(() => openMore(pick.id)));
  }
}
function moreDefinitions(lang) {
  if (!PICKS.length)
    return [];
  const text = moreText(lang);
  return [
    {
      type: "group",
      heading: text.heading,
      items: PICKS.map((pick) => ({
        name: pick.name,
        desc: pick.desc,
        searchable: false,
        render: (setting) => {
          setting.addButton((b) => b.setButtonText(text.button).onClick(() => openMore(pick.id)));
        }
      }))
    }
  ];
}

// main.ts
var DEFAULT_SETTINGS = {
  enabled: true,
  mode: "hybrid",
  absoluteInInsert: false,
  selectLines: true
};
var BOOLEAN_SETTINGS = ["enabled", "absoluteInInsert", "selectLines"];
function editorView(editor) {
  var _a;
  return (_a = editor.cm) != null ? _a : null;
}
var GoToLineModal = class extends import_obsidian.Modal {
  constructor(app, editor, view) {
    super(app);
    this.editor = editor;
    this.view = view;
  }
  onOpen() {
    this.titleEl.setText(t("modal.title"));
    const input = this.contentEl.createEl("input", {
      type: "text",
      cls: "hln-goto-input",
      attr: { placeholder: t("modal.placeholder"), "aria-label": t("modal.label") }
    });
    const hint = this.contentEl.createDiv({
      cls: "setting-item-description",
      text: t("modal.hint")
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing)
        return;
      event.preventDefault();
      if (goToLine(this.view, input.value)) {
        this.close();
        this.editor.focus();
      } else {
        hint.setText(t("modal.invalid"));
        hint.addClass("mod-warning");
      }
    });
    input.focus();
  }
  onClose() {
    this.contentEl.empty();
  }
};
function vimApi() {
  var _a, _b;
  return (_b = (_a = window.CodeMirrorAdapter) == null ? void 0 : _a.Vim) != null ? _b : null;
}
var VIM_OPTIONS = [
  ["number", "nu"],
  ["relativenumber", "rnu"]
];
var MODE_NAMES = {
  hybrid: t("mode.hybrid"),
  relative: t("mode.relative"),
  absolute: t("mode.absolute")
};
var HybridLineNumbersPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
    /**
     * Registered once and refilled in place: Obsidian re-reads it on
     * `updateOptions()`, so settings apply to open notes without a reload.
     */
    this.editorExtension = [];
  }
  async onload() {
    await this.loadSettings();
    this.registerEditorExtension(this.editorExtension);
    this.applySettings();
    this.addCommand({
      id: "toggle",
      name: t("command.toggle"),
      icon: "list-ordered",
      callback: () => {
        this.settings.enabled = !this.settings.enabled;
        void this.saveSettings();
      }
    });
    this.addCommand({
      id: "next-mode",
      name: t("command.nextMode"),
      icon: "arrow-right-left",
      callback: () => {
        const next = NUMBER_MODES[(NUMBER_MODES.indexOf(this.settings.mode) + 1) % NUMBER_MODES.length];
        this.settings.mode = next;
        this.settings.enabled = true;
        void this.saveSettings();
      }
    });
    this.addCommand({
      id: "go-to-relative-line",
      name: t("command.goTo"),
      icon: "arrow-down-up",
      editorCheckCallback: (checking, editor) => {
        const view = editorView(editor);
        if (!view)
          return false;
        if (!checking)
          new GoToLineModal(this.app, editor, view).open();
        return true;
      }
    });
    this.addSettingTab(new HybridLineNumbersSettingTab(this.app, this));
    this.defineVimOptions();
  }
  onunload() {
    const vim = vimApi();
    for (const [name, alias] of VIM_OPTIONS)
      vim == null ? void 0 : vim.defineOption(name, false, "boolean", [alias]);
  }
  /**
   * `:set number`, `:set relativenumber`, their `no`, `inv` and `!` forms,
   * and `:set nu?`, in the Vim command line or a vimrc. They drive this
   * plugin's settings the way they drive Vim: `nu rnu` is hybrid.
   */
  defineVimOptions() {
    const vim = vimApi();
    if (!vim)
      return;
    for (const [name, alias] of VIM_OPTIONS) {
      vim.defineOption(name, void 0, "boolean", [alias], (value) => {
        const flags = vimFlags(this.settings.enabled, this.settings.mode);
        if (value === void 0)
          return flags[name];
        if (flags[name] === (value === true))
          return void 0;
        flags[name] = value === true;
        Object.assign(this.settings, fromVimFlags(flags, this.settings.mode));
        void this.saveSettings();
        return void 0;
      });
    }
  }
  async loadSettings() {
    const stored = await this.loadData();
    this.settings = { ...DEFAULT_SETTINGS, ...stored };
    if (!isNumberMode(this.settings.mode))
      this.settings.mode = DEFAULT_SETTINGS.mode;
  }
  async saveSettings() {
    this.applySettings();
    await this.saveData(this.settings);
  }
  applySettings() {
    this.editorExtension.length = 0;
    if (this.settings.enabled) {
      this.editorExtension.push(
        hybridLineNumbers({
          mode: this.settings.mode,
          absoluteInInsert: this.settings.absoluteInInsert,
          selectLines: this.settings.selectLines
        })
      );
    }
    this.app.workspace.updateOptions();
  }
};
var _HybridLineNumbersSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  /**
   * The settings, described rather than drawn, so Obsidian 1.13 and later
   * renders them itself and finds them in the settings search. Older
   * versions do not know this method and call `display()` instead.
   */
  getSettingDefinitions() {
    const text = _HybridLineNumbersSettingTab.TEXT;
    return [
      {
        ...text.enabled,
        control: { type: "toggle", key: "enabled", defaultValue: DEFAULT_SETTINGS.enabled }
      },
      {
        ...text.mode,
        control: { type: "dropdown", key: "mode", defaultValue: DEFAULT_SETTINGS.mode, options: MODE_NAMES }
      },
      {
        ...text.absoluteInInsert,
        control: { type: "toggle", key: "absoluteInInsert", defaultValue: DEFAULT_SETTINGS.absoluteInInsert }
      },
      {
        ...text.selectLines,
        control: { type: "toggle", key: "selectLines", defaultValue: DEFAULT_SETTINGS.selectLines }
      },
      ...moreDefinitions()
    ];
  }
  getControlValue(key) {
    return this.plugin.settings[key];
  }
  async setControlValue(key, value) {
    const settings = this.plugin.settings;
    if (key === "mode") {
      if (isNumberMode(value))
        settings.mode = value;
    } else if (BOOLEAN_SETTINGS.includes(key)) {
      settings[key] = value === true;
    }
    await this.plugin.saveSettings();
  }
  /** The pre-1.13 rendering; a current Obsidian never calls it. */
  display() {
    const { containerEl } = this;
    const text = _HybridLineNumbersSettingTab.TEXT;
    containerEl.empty();
    new import_obsidian.Setting(containerEl).setName(text.enabled.name).setDesc(text.enabled.desc).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.enabled).onChange((value) => this.setControlValue("enabled", value))
    );
    new import_obsidian.Setting(containerEl).setName(text.mode.name).setDesc(text.mode.desc).addDropdown(
      (dropdown) => dropdown.addOptions(MODE_NAMES).setValue(this.plugin.settings.mode).onChange((value) => this.setControlValue("mode", value))
    );
    new import_obsidian.Setting(containerEl).setName(text.absoluteInInsert.name).setDesc(text.absoluteInInsert.desc).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.absoluteInInsert).onChange((value) => this.setControlValue("absoluteInInsert", value))
    );
    new import_obsidian.Setting(containerEl).setName(text.selectLines.name).setDesc(text.selectLines.desc).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.selectLines).onChange((value) => this.setControlValue("selectLines", value))
    );
    renderMore(this.containerEl, (el) => new import_obsidian.Setting(el));
  }
};
var HybridLineNumbersSettingTab = _HybridLineNumbersSettingTab;
HybridLineNumbersSettingTab.TEXT = {
  enabled: { name: t("setting.enabled.name"), desc: t("setting.enabled.desc") },
  mode: { name: t("setting.mode.name"), desc: t("setting.mode.desc") },
  absoluteInInsert: { name: t("setting.absoluteInInsert.name"), desc: t("setting.absoluteInInsert.desc") },
  selectLines: { name: t("setting.selectLines.name"), desc: t("setting.selectLines.desc") }
};

/* nosourcemap */