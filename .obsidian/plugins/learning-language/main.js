const { Plugin, MarkdownView, Notice } = require("obsidian");

module.exports = class LearningLanguage extends Plugin {
  onload() {
    this.language = this.app.loadLocalStorage("learning-language.selected") === "en" ? "en" : "ru";
    this.controls = new Map();
    const ws = this.app.workspace;
    this.registerEvent(ws.on("layout-change", () => this.syncControls()));
    this.registerEvent(ws.on("active-leaf-change", () => this.syncControls()));
    this.registerEvent(ws.on("file-open", file => {
      this.syncControls();
      const leaf = ws.activeLeaf;
      if (leaf && leaf.view.file === file) this.read(leaf);
    }));
    ws.onLayoutReady(() => {
      this.syncControls();
      for (const leaf of ws.getLeavesOfType("markdown")) this.read(leaf);
    });
    // Obsidian renders headings inside callouts, but its heading index omits them.
    // Follow an in-page link within the edition the reader actually sees.
    this.registerDomEvent(document, "click", event => {
      const link = event.target.closest?.("a.internal-link[data-href]");
      const dest = link?.dataset.href;
      const card = link?.closest(".markdown-reading-view .callout[data-callout]");
      if (!card || !dest?.startsWith("#") ||
          card.dataset.callout !== "learning-" + this.language) return;
      const heading = Array.from(card.querySelectorAll("h1,h2,h3,h4,h5,h6"))
        .find(h => h.textContent.trim() === dest.slice(1));
      if (!heading) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      heading.scrollIntoView({block:"start"});
    }, true);
    this.addCommand({
      id: "switch-edition",
      name: "Switch RU / EN",
      checkCallback: checking => {
        const leaf = ws.activeLeaf;
        if (!leaf || !this.isLesson(leaf.view)) return false;
        if (!checking) this.select(this.language === "ru" ? "en" : "ru", leaf);
        return true;
      }
    });
    this.register(() => {
      for (const [view, bar] of this.controls) this.remove(view, bar);
      this.controls.clear();
    });
  }

  isLesson(view) {
    if (!(view instanceof MarkdownView) || !view.file) return false;
    const path = view.file.path;
    if (!(path === "Английский.md" || path.startsWith("Английский/"))) return false;
    const text = view.getViewData();
    return /^> \[!learning-en\] /m.test(text) && /^> \[!learning-ru\] /m.test(text);
  }

  remove(view, bar) {
    bar.remove();
    delete view.containerEl.dataset.lessonLanguage;
    delete view.containerEl.dataset.lessonMode;
  }

  syncControls() {
    const leaves = this.app.workspace.getLeavesOfType("markdown");
    const visible = new Set();
    for (const leaf of leaves) {
      const view = leaf.view;
      if (!this.isLesson(view)) continue;
      visible.add(view);
      view.containerEl.dataset.lessonLanguage = this.language;
      view.containerEl.dataset.lessonMode = view.getMode();
      let bar = this.controls.get(view);
      if (!bar || !bar.isConnected) {
        const header = view.containerEl.querySelector(".view-header .view-actions");
        if (!header) continue;
        bar = header.createDiv({ cls: "learning-language-picker" });
        header.prepend(bar);
        bar.setAttribute("role", "group");
        bar.setAttribute("aria-label", "Язык урока / Lesson language");
        for (const [lang, label] of [["ru", "Русский"], ["en", "English"]]) {
          const button = bar.createEl("button", {text:lang.toUpperCase()});
          button.type = "button";
          button.dataset.lang = lang;
          button.setAttribute("aria-label", label);
          button.title = label;
          button.onclick = () => this.select(lang, leaf);
        }
        this.controls.set(view, bar);
      }
      for (const button of bar.children) button.setAttribute("aria-pressed", String(button.dataset.lang === this.language));
    }
    for (const [view, bar] of this.controls) {
      if (!visible.has(view)) { this.remove(view, bar); this.controls.delete(view); }
    }
  }

  async read(leaf) {
    const view = leaf.view;
    if (!this.isLesson(view) || view.getMode() === "preview") return;
    const state = leaf.getViewState();
    try {
      await leaf.setViewState({...state, state:{...state.state,mode:"preview"}}, {history:false});
      this.syncControls();
    } catch (error) {
      console.error("Learning Language:", error);
      new Notice("Open Reading view to display the selected language.");
    }
  }

  async select(lang, leaf) {
    this.language = lang;
    this.app.saveLocalStorage("learning-language.selected", lang);
    await this.read(leaf);
    this.syncControls();
    const scroll = leaf.view.containerEl.querySelector(".markdown-preview-view");
    if (scroll) scroll.scrollTop = 0;
  }
};
