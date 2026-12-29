"use client";

import React, { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { Mark, mergeAttributes, type ChainedCommands } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { storageUrl } from "../../../lib/cw/format";

export type EditorValue = { json: any; html: string };
export type RichEditorHandle = { getValue: () => EditorValue };

// inline text colour (span with a colour style)
const TextColor = Mark.create({
  name: "textColor",
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el: HTMLElement) => el.style.color || null,
        renderHTML: (attrs: Record<string, any>) => (attrs.color ? { style: `color: ${attrs.color}` } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span", getAttrs: (el: any) => (el.style?.color ? {} : false) }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

// module-level constants: they must NOT change between renders
const EXTENSIONS = [
  StarterKit.configure({ link: false, heading: { levels: [2, 3, 4] } }),
  Link.configure({ openOnClick: false, autolink: true }),
  Image,
  Highlight.configure({ multicolor: true }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TextColor,
];
const EDITOR_PROPS = { attributes: { class: "cw-prose min-h-[340px] px-4 py-3 outline-none" } };

const TEXT_COLORS = ["#d4af37", "#ffffff", "#ef4444", "#f97316", "#22c55e", "#3b82f6", "#a855f7", "#9ca3af"];
const MARK_COLORS = ["#fde047", "#86efac", "#93c5fd", "#f9a8d4", "#fdba74", "#c4b5fd"];
const ALIGNS = [
  { id: "left", label: "Align left" },
  { id: "center", label: "Align center" },
  { id: "right", label: "Align right" },
  { id: "justify", label: "Justify" },
];

// HTML that the visual editor cannot keep
const LOSSY = /<(table|iframe|video|audio|div|section|article|figure|form|style|script|svg|button|input)\b/i;
const pretty = (h: string) => h.replace(/(<\/(?:p|h[1-6]|ul|ol|li|blockquote|pre)>|<hr\s*\/?>)/gi, "$1\n").trim();

const previewDoc = (html: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:20px;font:16px/1.75 system-ui,sans-serif;color:#e5e7eb;background:#0b0b0d}
h2{font-size:1.6rem}h3{font-size:1.3rem}h4{font-size:1.1rem}a{color:#d4af37}img{max-width:100%;height:auto}
blockquote{border-left:3px solid #d4af37;margin:1rem 0;padding-left:1rem;opacity:.85}
pre{background:#1a1a1f;padding:12px;overflow:auto}code{background:#1a1a1f;padding:.1em .35em}
hr{border:0;border-top:1px solid #444}mark{color:#111;padding:0 .15em}
table{border-collapse:collapse}td,th{border:1px solid #444;padding:6px 10px}
</style></head><body>${html}</body></html>`;

function Pop({ label, title, active, children }: { label: React.ReactNode; title: string; active?: boolean; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" title={title} onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen((v) => !v)}
        className={`px-2.5 py-1.5 text-xs font-bold ${active || open ? "cw-btn-gold" : "cw-btn-ghost"}`}>
        {label}
      </button>
      {open && <div className="cw-panel absolute left-0 top-full z-30 mt-1 min-w-[10rem] p-2">{children(() => setOpen(false))}</div>}
    </div>
  );
}

function Toolbar({ editor }: { editor: NonNullable<ReturnType<typeof useEditor>> }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const st = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), h4: e.isActive("heading", { level: 4 }),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"),
      code: e.isActive("code"), codeBlock: e.isActive("codeBlock"), link: e.isActive("link"),
      color: !!e.getAttributes("textColor").color, mark: e.isActive("highlight"),
      align: ALIGNS.find((a) => e.isActive({ textAlign: a.id }))?.id ?? "left",
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });

  // commands run ONLY from click handlers
  const run = (fn: (c: ChainedCommands) => ChainedCommands) => fn(editor.chain().focus()).run();

  const Btn = ({ label, title, on, active, disabled }: { label: React.ReactNode; title: string; on: () => void; active?: boolean; disabled?: boolean }) => (
    <button type="button" title={title} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={on}
      className={`px-2.5 py-1.5 text-xs font-bold disabled:opacity-40 ${active ? "cw-btn-gold" : "cw-btn-ghost"}`}>
      {label}
    </button>
  );
  const Sep = () => <span className="mx-0.5 w-px self-stretch bg-current/20" />;

  async function upload(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return void alert("Use a JPG, PNG or WebP image.");
    if (file.size > 5 * 1024 * 1024) return void alert("The image must be under 5 MB.");
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `body/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabaseBrowser().storage.from("news").upload(path, file, { contentType: file.type });
    if (error) return void alert(error.message);
    run((c) => c.setImage({ src: storageUrl("news", path)!, alt: "" }));
  }

  function applyLink(close: () => void) {
    const v = url.trim();
    if (!/^(https:\/\/|\/)/.test(v)) return void alert("The link must start with https:// or /");
    run((c) => c.extendMarkRange("link").setLink({ href: v }));
    setUrl("");
    close();
  }

  return (
    <div className="sticky top-16 z-20 flex flex-wrap items-center gap-1 border-b border-current/10 bg-bg p-2">
      <Btn label="B" title="Bold" active={st.bold} on={() => run((c) => c.toggleBold())} />
      <Btn label={<em>I</em>} title="Italic" active={st.italic} on={() => run((c) => c.toggleItalic())} />
      <Sep />
      <Btn label="H2" title="Heading 2" active={st.h2} on={() => run((c) => c.toggleHeading({ level: 2 }))} />
      <Btn label="H3" title="Heading 3" active={st.h3} on={() => run((c) => c.toggleHeading({ level: 3 }))} />
      <Btn label="H4" title="Heading 4" active={st.h4} on={() => run((c) => c.toggleHeading({ level: 4 }))} />
      <Btn label="¶" title="Normal paragraph" on={() => run((c) => c.setParagraph())} />
      <Sep />
      <Pop title="Text color" active={st.color} label={<span>A<span className="block h-[3px] bg-gold" /></span>}>
        {(close) => (
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-1.5">
              {TEXT_COLORS.map((col) => (
                <button key={col} type="button" aria-label={col} onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { run((c) => c.setMark("textColor", { color: col })); close(); }}
                  style={{ background: col }} className="h-6 w-6 shadow-[inset_0_0_0_1px_rgba(127,127,127,0.5)]" />
              ))}
            </div>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { run((c) => c.unsetMark("textColor")); close(); }}
              className="w-full text-left text-xs font-bold uppercase text-muted hover:text-gold">Remove color</button>
          </div>
        )}
      </Pop>
      <Pop title="Highlight" active={st.mark} label="Mark">
        {(close) => (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {MARK_COLORS.map((col) => (
                <button key={col} type="button" aria-label={col} onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { run((c) => c.setHighlight({ color: col })); close(); }}
                  style={{ background: col }} className="h-6 w-8 shadow-[inset_0_0_0_1px_rgba(127,127,127,0.5)]" />
              ))}
            </div>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { run((c) => c.unsetHighlight()); close(); }}
              className="w-full text-left text-xs font-bold uppercase text-muted hover:text-gold">Remove highlight</button>
          </div>
        )}
      </Pop>
      <Pop title="Text alignment" label="≡ ▾">
        {(close) => (
          <div className="flex flex-col">
            {ALIGNS.map((a) => (
              <button key={a.id} type="button" onMouseDown={(e) => e.preventDefault()}
                onClick={() => { run((c) => c.setTextAlign(a.id)); close(); }}
                className={`px-2 py-1.5 text-left text-xs font-bold uppercase hover:text-gold ${st.align === a.id ? "text-gold" : ""}`}>
                {a.label}
              </button>
            ))}
          </div>
        )}
      </Pop>
      <Sep />
      <Btn label="• List" title="Bullet list" active={st.bullet} on={() => run((c) => c.toggleBulletList())} />
      <Btn label="1. List" title="Numbered list" active={st.ordered} on={() => run((c) => c.toggleOrderedList())} />
      <Btn label="Quote" title="Blockquote" active={st.quote} on={() => run((c) => c.toggleBlockquote())} />
      <Btn label="</>" title="Inline code" active={st.code} on={() => run((c) => c.toggleCode())} />
      <Btn label="{ }" title="Code block" active={st.codeBlock} on={() => run((c) => c.toggleCodeBlock())} />
      <Btn label="—" title="Divider line" on={() => run((c) => c.setHorizontalRule())} />
      <Sep />
      <Pop title="Link" active={st.link} label="Link">
        {(close) => (
          <div className="w-64 space-y-2">
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..."
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(close); } }}
              className="h-9 w-full bg-elevated px-2 text-sm text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none" />
            <button type="button" onClick={() => applyLink(close)} className="cw-btn-gold w-full py-1.5 text-xs font-bold uppercase">Apply link</button>
          </div>
        )}
      </Pop>
      <Btn label="Unlink" title="Remove link" disabled={!st.link} on={() => run((c) => c.extendMarkRange("link").unsetLink())} />
      <Btn label="Image" title="Upload image" on={() => fileRef.current?.click()} />
      <Sep />
      <Btn label="↶" title="Undo" disabled={!st.canUndo} on={() => run((c) => c.undo())} />
      <Btn label="↷" title="Redo" disabled={!st.canRedo} on={() => run((c) => c.redo())} />
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}

type Initial = { json?: any; html?: string; htmlMode?: boolean };
type View = "visual" | "html" | "preview";

const RichEditorInner = forwardRef<RichEditorHandle, { initial?: Initial }>(function RichEditorInner({ initial }, ref) {
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    extensions: EXTENSIONS,
    content: initial?.json ?? initial?.html ?? "",
    editorProps: EDITOR_PROPS,
  });

  const startHtml = !!initial?.htmlMode;
  const [view, setView] = useState<View>(startHtml ? "html" : "visual");
  const [src, setSrc] = useState<"visual" | "html">(startHtml ? "html" : "visual"); // which side holds the latest content
  const [htmlText, setHtmlText] = useState(startHtml ? initial?.html ?? "" : "");
  const live = useRef({ src, htmlText });
  live.current = { src, htmlText };

  useImperativeHandle(ref, () => ({
    getValue: () => {
      const { src: s, htmlText: h } = live.current;
      if (!editor) return { json: null, html: h };
      if (s === "html") {
        // keep the raw HTML as written; the JSON is only a re-editing copy and is flagged
        editor.commands.setContent(h, { emitUpdate: false });
        return { json: { ...editor.getJSON(), cw_html: true }, html: h };
      }
      return { json: editor.getJSON(), html: editor.getHTML() };
    },
  }), [editor]);

  function go(target: View) {
    if (!editor || target === view) return;
    if (target === "visual" && src === "html") {
      if (LOSSY.test(htmlText) && !window.confirm("Visual mode supports only basic formatting. Tables, embeds and other custom HTML will be removed if you switch. Continue?")) return;
      editor.commands.setContent(htmlText, { emitUpdate: false });
      setSrc("visual");
    }
    if (target === "html" && src === "visual") {
      setHtmlText(pretty(editor.getHTML()));
      setSrc("html");
    }
    setView(target);
  }

  if (!editor) return null;

  const tab = (id: View, label: string) => (
    <button key={id} type="button" onClick={() => go(id)}
      className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${view === id ? "cw-btn-gold" : "cw-btn-ghost"}`}>
      {label}
    </button>
  );
  const previewHtml = view === "preview" ? (src === "html" ? htmlText : editor.getHTML()) : "";

  return (
    <div className="cw-panel">
      <div className="flex flex-wrap items-center gap-2 border-b border-current/10 p-2">
        {tab("visual", "Visual")}
        {tab("html", "HTML")}
        {tab("preview", "Preview")}
        <span className="ml-auto hidden text-[11px] text-muted sm:block">
          {view === "html" ? "Write HTML here. It shows as a normal post, not as code." : view === "preview" ? "Preview (the live page applies the site design)" : ""}
        </span>
      </div>

      <div className={view === "visual" ? "" : "hidden"}>
        <Toolbar editor={editor} />
        <EditorContent editor={editor} />
      </div>

      {view === "html" && (
        <div className="space-y-2 p-2">
          <textarea
            value={htmlText}
            onChange={(e) => { setHtmlText(e.target.value); setSrc("html"); }}
            spellCheck={false}
            placeholder={"<h2>Heading</h2>\n<p>Your text with <strong>bold</strong> and <a href=\"https://example.com\">a link</a>.</p>"}
            className="min-h-[420px] w-full resize-y bg-elevated p-3 font-mono text-[13px] leading-relaxed text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none"
          />
          <p className="text-[11px] text-muted">
            Allowed on the live page: headings, paragraphs, links, https images, lists, quotes, code, tables, colors, alignment and YouTube embeds. Scripts and other unsafe tags are removed automatically.
          </p>
        </div>
      )}

      {view === "preview" && (
        <iframe title="Preview" sandbox="" srcDoc={previewDoc(previewHtml)} className="h-[560px] w-full border-0 bg-black" />
      )}
    </div>
  );
});

const RichEditor = memo(RichEditorInner);
export default RichEditor;