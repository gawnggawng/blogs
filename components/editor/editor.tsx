'use client';

import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';

import { saveDraft } from '@/actions/posts';
import { Input } from '@/components/ui/input';
import type { PostBody } from '@/lib/content/doc';

import { editorExtensions } from './editor-extensions';
import { PublishControls } from './publish-controls';
import { EditorToolbar } from './toolbar';

import 'tippy.js/dist/tippy.css';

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
  const titleRef = useRef(initialTitle);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scheduleSaveRef = useRef<() => void>(() => {});
  const saveSeqRef = useRef(0);
  const inflightRef = useRef<Promise<unknown> | null>(null);
  const editorRef = useRef<ReturnType<typeof useEditor>>(null);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const editor = useEditor({
    extensions: editorExtensions,
    content: initialBody,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'typeset typeset-article min-h-[20rem] px-1 py-4 focus:outline-none',
      },
      handlePaste(_view, event) {
        const file = [...(event.clipboardData?.files ?? [])].find((f) =>
          f.type.startsWith('image/'),
        );
        const current = editorRef.current;
        if (!file || !current) {
          return false;
        }
        event.preventDefault();
        void import('./nodes/image').then(({ insertUploadedImage }) => {
          const editor = editorRef.current;
          if (!editor) {
            return;
          }
          void insertUploadedImage(editor, file);
        });
        return true;
      },
      handleDrop(view, event) {
        const file = [...(event.dataTransfer?.files ?? [])].find((f) =>
          f.type.startsWith('image/'),
        );
        const current = editorRef.current;
        if (!file || !current) {
          return false;
        }
        event.preventDefault();
        const position = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        })?.pos;
        void import('./nodes/image').then(({ insertUploadedImage }) => {
          const editor = editorRef.current;
          if (!editor) {
            return;
          }
          void insertUploadedImage(editor, file, position);
        });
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
          body: editor.getJSON() as PostBody,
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
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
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
            body: editor.getJSON() as PostBody,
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
      <Input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          scheduleSaveRef.current();
        }}
        aria-label='Post title'
        placeholder='Untitled'
        className='font-heading h-auto border-0 bg-transparent px-1 text-3xl font-semibold text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 md:text-3xl dark:bg-transparent'
      />
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}
