"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";

import { saveDraft } from "@/actions/posts";
import { EditorToolbar } from "@/components/editor/toolbar";
import { PublishControls } from "@/components/editor/publish-controls";
import { Input } from "@/components/ui/input";
import type { PostBody } from "@/lib/content/doc";
import { editorExtensions } from "@/lib/editor/editor-extensions";

import "tippy.js/dist/tippy.css";

type PostEditorProps = {
  postId: string;
  initialTitle: string;
  initialBody: PostBody;
  published: boolean;
};

export function PostEditor({
  postId,
  initialTitle,
  initialBody,
  published,
}: PostEditorProps) {
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const titleRef = useRef(initialTitle);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const editor = useEditor({
    extensions: editorExtensions,
    content: initialBody,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "typeset typeset-article min-h-[20rem] px-1 py-4 focus:outline-none",
      },
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        setSaveState("saving");
        const body = editor.getJSON() as PostBody;
        const result = await saveDraft({
          id: postId,
          title: titleRef.current,
          body,
        });
        setSaveState(result.ok ? "saved" : "error");
      }, 500);
    };

    editor.on("update", schedule);
    return () => {
      clearTimeout(timer);
      editor.off("update", schedule);
    };
  }, [editor, postId]);

  useEffect(() => {
    if (!editor) {
      return;
    }
    const timer = setTimeout(async () => {
      setSaveState("saving");
      const result = await saveDraft({
        id: postId,
        title,
        body: editor.getJSON() as PostBody,
      });
      setSaveState(result.ok ? "saved" : "error");
    }, 500);
    return () => clearTimeout(timer);
  }, [title, editor, postId]);

  if (!editor) {
    return <p className="text-sm text-muted-foreground">Loading editor…</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {saveState === "saving" && "Saving…"}
          {saveState === "saved" && "Saved"}
          {saveState === "error" && "Save failed"}
        </p>
        <PublishControls postId={postId} published={published} />
      </div>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Post title"
        placeholder="Untitled"
        className="font-heading h-auto border-0 bg-transparent px-1 text-3xl font-semibold text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 md:text-3xl dark:bg-transparent"
      />
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}
