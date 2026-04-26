import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
// oxlint-disable-next-line no-unassigned-import
import "@blocknote/mantine/style.css";
import { useEffect, useRef } from "react";

type BlocknoteEditorProps = {
  /** Initial BlockNote JSON (string) — empty string starts blank. */
  initialJson: string;
  /**
   * Called on every change with serialized state.
   *  - `markdown`: lossy markdown export, what we save as canonical content
   *  - `json`: full BlockNote document JSON for round-trip editing
   */
  onChange: (state: { markdown: string; json: string }) => void;
};

export function BlocknoteEditor({
  initialJson,
  onChange,
}: BlocknoteEditorProps) {
  const initialBlocks = parseInitial(initialJson);
  const editor = useCreateBlockNote(
    initialBlocks ? { initialContent: initialBlocks } : {}
  );

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    const dispose = editor.onChange(async () => {
      const blocks = editor.document;
      const markdown = await editor.blocksToMarkdownLossy(blocks);
      if (cancelled) return;
      onChangeRef.current({
        markdown,
        json: JSON.stringify(blocks),
      });
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [editor]);

  return (
    <div className="rounded-md border border-border bg-background">
      <BlockNoteView editor={editor} />
    </div>
  );
}

function parseInitial(json: string) {
  if (!json || json.trim() === "") return null;
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return null;
  } catch {
    return null;
  }
}
