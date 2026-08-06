"use client";

import type { Editor } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { upload } from "@vercel/blob/client";

import {
  UPLOAD_ALLOWED_CONTENT_TYPES,
  UPLOAD_MAX_BYTES,
} from "@/lib/content/upload";

type UploadListener = (uploading: boolean) => void;

const uploadListeners = new Set<UploadListener>();

export function subscribeImageUploading(listener: UploadListener): () => void {
  uploadListeners.add(listener);
  return () => {
    uploadListeners.delete(listener);
  };
}

function notifyImageUploading(uploading: boolean): void {
  for (const listener of uploadListeners) {
    listener(uploading);
  }
}

export function assertClientFileAllowed(file: File): void {
  if (
    !(UPLOAD_ALLOWED_CONTENT_TYPES as readonly string[]).includes(file.type)
  ) {
    throw new Error("Unsupported image type. Use JPEG, PNG, WebP, or GIF.");
  }
  if (file.size > UPLOAD_MAX_BYTES) {
    throw new Error("Image is too large. Maximum size is 4 MB.");
  }
}

export async function uploadEditorImage(
  file: File,
): Promise<{ url: string; alt: string }> {
  assertClientFileAllowed(file);
  const blob = await upload(file.name, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
  });
  const alt = file.name.replace(/\.[^.]+$/, "") || "Image";
  return { url: blob.url, alt };
}

function resolveImageInsertPosition(
  editor: Editor,
  position: number | undefined,
): number | undefined {
  if (position === undefined) {
    return undefined;
  }
  if (editor.isDestroyed || !editor.isEditable) {
    return undefined;
  }
  const docSize = editor.state.doc.content.size;
  if (position < 0 || position > docSize) {
    return undefined;
  }
  return position;
}

export async function insertUploadedImage(
  editor: Editor,
  file: File,
  position?: number,
): Promise<boolean> {
  notifyImageUploading(true);
  try {
    const { url, alt } = await uploadEditorImage(file);
    if (editor.isDestroyed || !editor.isEditable) {
      return false;
    }
    const image = { type: "image" as const, attrs: { src: url, alt } };
    const chain = editor.chain().focus();
    const insertAt = resolveImageInsertPosition(editor, position);
    if (insertAt !== undefined) {
      return chain.insertContentAt(insertAt, image).run();
    }
    return chain.setImage({ src: url, alt }).run();
  } catch (error) {
    window.alert(error instanceof Error ? error.message : "Upload failed");
    return false;
  } finally {
    notifyImageUploading(false);
  }
}

export function insertImageFromFilePicker(editor: Editor): void {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/jpeg,image/png,image/webp,image/gif";
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    await insertUploadedImage(editor, file);
  };
  input.click();
}

export function ImageAltField({
  alt,
  onChange,
}: Readonly<{
  alt: string;
  onChange: (alt: string) => void;
}>) {
  const missing = alt.trim().length === 0;

  return (
    <div className="flex flex-col gap-1" contentEditable={false}>
      <label className="text-xs text-muted-foreground">
        <span>Alt text</span>
        <input
          aria-label="Alt text"
          className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1 text-sm text-foreground"
          value={alt}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {missing ? (
        <p role="alert" className="text-xs text-destructive">
          Alt text is required.
        </p>
      ) : null}
    </div>
  );
}

function ImageView({
  node,
  updateAttributes,
  deleteNode,
}: Readonly<NodeViewProps>) {
  const src = String(node.attrs.src ?? "");
  const alt = String(node.attrs.alt ?? "");

  return (
    <NodeViewWrapper className="my-4 flex flex-col gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- editor preview; URL is author-controlled blob */}
      <img src={src} alt={alt} className="max-h-96 w-auto rounded-md" />
      <ImageAltField
        alt={alt}
        onChange={(next) => updateAttributes({ alt: next })}
      />
      <button
        type="button"
        className="self-start text-xs text-muted-foreground underline"
        onClick={deleteNode}
      >
        Remove image
      </button>
    </NodeViewWrapper>
  );
}

export const ImageBlock = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      alt: {
        default: "",
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
}).configure({
  inline: false,
  allowBase64: false,
});
