import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
  Strikethrough,
  Underline,
} from 'lucide-react';
import type { Person } from '../lib/types';
import { Avatar } from './shared';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  people: Person[];
  placeholder?: string;
  minHeightClass?: string;
}

export function RichTextEditor({
  value,
  onChange,
  people,
  placeholder = 'Tulis deskripsi task... ketik @ untuk mention member',
  minHeightClass = 'min-h-[112px]',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastHtmlRef = useRef<string>(value);

  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionIndex, setMentionIndex] = useState(0);

  // Sync external value changes (e.g. when switching edited task)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastHtmlRef.current) {
      el.innerHTML = value || '';
      lastHtmlRef.current = value || '';
    }
  }, [value]);

  const filteredPeople = useMemo(() => {
    const q = mentionQuery.trim().toLowerCase();
    if (!q) return people.slice(0, 6);
    return people
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.firstName.toLowerCase().includes(q) ||
          (p.username && p.username.toLowerCase().includes(q)) ||
          p.role.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [people, mentionQuery]);

  useEffect(() => {
    setMentionIndex(0);
  }, [mentionQuery, mentionOpen]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    lastHtmlRef.current = html;
    onChange(html);
  };

  const detectMentionTrigger = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      setMentionOpen(false);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!range.collapsed) {
      setMentionOpen(false);
      return;
    }
    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) {
      setMentionOpen(false);
      return;
    }
    const textBefore = (node.textContent ?? '').slice(0, range.startOffset);
    const match = textBefore.match(/(?:^|\s)@([a-zA-Z0-9._-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionOpen(true);
    } else {
      setMentionOpen(false);
    }
  };

  const insertMention = (person: Person) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const node = range.startContainer;
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent ?? '';
        const before = text.slice(0, range.startOffset);
        const match = before.match(/(?:^|\s)@([a-zA-Z0-9._-]*)$/);
        if (match) {
          const atIdx = before.lastIndexOf('@');
          range.setStart(node, atIdx);
          range.deleteContents();
        }
      }

      const chip = document.createElement('span');
      chip.className = 'mention-chip';
      chip.setAttribute('data-mention-id', person.id);
      chip.setAttribute('contenteditable', 'false');
      chip.textContent = `@${person.firstName}`;

      const space = document.createTextNode('\u00A0');
      range.insertNode(space);
      range.insertNode(chip);

      range.setStartAfter(space);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    }

    setMentionOpen(false);
    setMentionQuery('');
    emitChange();
  };

  const execFormat = (command: string, arg?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const handleInsertLink = () => {
    const url = window.prompt('Masukkan URL link (https://...):', 'https://');
    if (url && /^https?:\/\//i.test(url.trim())) {
      execFormat('createLink', url.trim());
    }
  };

  const handleInsertAtButton = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand('insertText', false, '@');
    setMentionQuery('');
    setMentionOpen(true);
    emitChange();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!mentionOpen || filteredPeople.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setMentionIndex((i) => (i + 1) % filteredPeople.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMentionIndex((i) => (i - 1 + filteredPeople.length) % filteredPeople.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      insertMention(filteredPeople[mentionIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setMentionOpen(false);
    }
  };

  const toolbarBtn =
    'w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer';

  return (
    <div
      className="relative rounded-xl overflow-visible"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
      }}
    >
      {/* Compact 1-Row Formatting Toolbar */}
      <div
        className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b rounded-t-xl"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <button type="button" title="Bold (Ctrl+B)" onMouseDown={(e) => { e.preventDefault(); execFormat('bold'); }} className={toolbarBtn}>
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Italic (Ctrl+I)" onMouseDown={(e) => { e.preventDefault(); execFormat('italic'); }} className={toolbarBtn}>
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Underline (Ctrl+U)" onMouseDown={(e) => { e.preventDefault(); execFormat('underline'); }} className={toolbarBtn}>
          <Underline className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Strikethrough" onMouseDown={(e) => { e.preventDefault(); execFormat('strikeThrough'); }} className={toolbarBtn}>
          <Strikethrough className="w-3.5 h-3.5" />
        </button>

        <span className="w-px h-4 mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

        <button type="button" title="Bullet list" onMouseDown={(e) => { e.preventDefault(); execFormat('insertUnorderedList'); }} className={toolbarBtn}>
          <List className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Numbered list" onMouseDown={(e) => { e.preventDefault(); execFormat('insertOrderedList'); }} className={toolbarBtn}>
          <ListOrdered className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Quote" onMouseDown={(e) => { e.preventDefault(); execFormat('formatBlock', 'blockquote'); }} className={toolbarBtn}>
          <Quote className="w-3.5 h-3.5" />
        </button>

        <span className="w-px h-4 mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

        <button type="button" title="Insert link" onMouseDown={(e) => { e.preventDefault(); handleInsertLink(); }} className={toolbarBtn}>
          <Link2 className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Clear formatting" onMouseDown={(e) => { e.preventDefault(); execFormat('removeFormat'); }} className={toolbarBtn}>
          <RemoveFormatting className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="Mention member (@)"
          onMouseDown={(e) => {
            e.preventDefault();
            handleInsertAtButton();
          }}
          className="ml-auto h-7 px-2 rounded-lg inline-flex items-center gap-1 text-[11.5px] font-bold transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <AtSign className="w-3.5 h-3.5" />
          <span>Mention</span>
        </button>
      </div>

      {/* Editable Content Area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={() => {
          emitChange();
          detectMentionTrigger();
        }}
        onKeyUp={detectMentionTrigger}
        onKeyDown={handleKeyDown}
        onClick={detectMentionTrigger}
        className={`rich-editor-content px-3.5 py-2.5 text-[13.5px] font-medium leading-relaxed outline-none ${minHeightClass} max-h-52 overflow-y-auto`}
      />

      {/* @Mention Autocomplete Popover */}
      {mentionOpen && filteredPeople.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-overlay)',
          }}
          className="absolute left-2 right-2 bottom-full mb-1.5 z-40 rounded-2xl p-1.5 max-h-52 overflow-y-auto"
        >
          <div
            className="px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Mention member
          </div>
          {filteredPeople.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                insertMention(p);
              }}
              style={{
                backgroundColor:
                  idx === mentionIndex ? 'var(--bg-surface-subtle)' : 'transparent',
              }}
              className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2.5 text-left hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              <Avatar person={p} size="xs" />
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold truncate">{p.name}</div>
                <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                  {p.role}
                </div>
              </div>
              <span className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                @{p.firstName.toLowerCase()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
