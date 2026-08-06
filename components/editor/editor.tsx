'use client';

import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';

import { saveDraft } from '@/actions/posts';
import { Input } from '@/components/ui/input';
import type { PostBody } from '@/lib/content/doc';

import { editorExtensions } from './editor-extensions';
import {
  insertUploadedImage,
  subscribeImageUploading,
} from './nodes/image';
import { PublishControls } from './publish-controls';
import { EditorToolbar } from './toolbar';

import 'tippy.js/dist/tippy.css';

function takeImageFile(
  dataTransfer: DataTransfer | null | undefined,
): File | undefined {
  return [...(dataTransfer?.files ?? [])].find((file) =>
    file.type.startsWith('image/'),
  );
}

export function PostEditor({
  postId,
  initialTitle,
  initialBody,
  published,
}: Readonly<{
  postId: string;
  initialTitle: string;
  initialBody: PostBody;
  published: boolean;
}>) {
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [uploading, setUploading] = useState(false);
  const titleRef = useRef(initialTitle);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scheduleSaveRef = useRef<() => void>(() => {});
  const saveSeqRef = useRef(0);
  const inflightRef = useRef<Promise<unknown> | null>(null);
  const editorRef = useRef<ReturnType<typeof useEditor>>(null);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => subscribeImageUploading(setUploading), []);

  const editor = useEditor({
    extensions: editorExtensions,
    content: initialBody,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'typeset typeset-article min-h-[18rem] focus:outline-none',
      },
      handlePaste(_view, event) {
        const file = takeImageFile(event.clipboardData);
        const current = editorRef.current;
        if (!file || !current) {
          return false;
        }
        event.preventDefault();
        insertUploadedImage(current, file);
        return true;
      },
      handleDrop(view, event) {
        const file = takeImageFile(event.dataTransfer);
        const current = editorRef.current;
        if (!file || !current) {
          return false;
        }
        event.preventDefault();
        insertUploadedImage(
          current,
          file,
          view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos,
        );
        return true;
      },
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const scheduleSave = () => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        const seq = ++saveSeqRef.current;
        setSaveState('saving');
        const request = saveDraft({
          id: postId,
          title: titleRef.current,
          // Stringify so Flight does not keep client refs on nested attrs (tiptap#6653).
          body: JSON.stringify(editor.getJSON()),
        }).then((result) => {
          if (seq === saveSeqRef.current) {
            setSaveState(result.ok ? 'saved' : 'error');
          }
          return result;
        });
        inflightRef.current = request.finally(() => {
          if (inflightRef.current === request) {
            inflightRef.current = null;
          }
        });
      }, 500);
    };

    scheduleSaveRef.current = scheduleSave;
    editor.on('update', scheduleSave);

    return () => {
      clearTimeout(timerRef.current);
      saveSeqRef.current += 1;
      scheduleSaveRef.current = () => {};
      editor.off('update', scheduleSave);
    };
  }, [editor, postId]);

  if (!editor) {
    return <p className='text-sm text-muted-foreground'>Loading editor…</p>;
  }

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap items-center justify-between gap-3 px-0.5'>
        <p className='text-xs text-muted-foreground' aria-live='polite'>
          {saveState === 'saving' && 'Saving…'}
          {saveState === 'saved' && 'Saved'}
          {saveState === 'error' && 'Save failed'}
        </p>
        <PublishControls
          postId={postId}
          published={published}
          getDraft={() => ({
            title: titleRef.current,
            body: JSON.stringify(editor.getJSON()),
          })}
          awaitPendingSave={async () => {
            clearTimeout(timerRef.current);
            const pending = inflightRef.current;
            if (pending !== null) {
              await pending;
            }
          }}
        />
      </div>
      <div className='overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-lg ring-1 ring-foreground/10'>
        <div className='border-b border-border px-4 py-3'>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              scheduleSaveRef.current();
            }}
            aria-label='Post title'
            placeholder='Untitled'
            className='font-heading h-auto border-0 bg-transparent px-0 text-2xl font-semibold text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 sm:text-3xl dark:bg-transparent'
          />
        </div>
        <EditorToolbar editor={editor} uploading={uploading} />
        <div className='px-4 py-5 sm:px-5 sm:py-6'>
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
