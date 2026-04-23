'use client';

import { useState, useRef, useEffect } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Bold, Italic, Underline, List, ListOrdered, Link as LinkIcon, Heading1, Heading2, Heading3, Code } from 'lucide-react';
import { Label } from '@/components/ui/label';

interface BlogEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

export function BlogEditor({ value, onChange, placeholder, rows = 15 }: BlogEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Insert text at cursor position
  const insertText = (before: string, after: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    const newText = value.substring(0, start) + before + selectedText + after + value.substring(end);
    
    onChange(newText);
    
    // Restore cursor position
    setTimeout(() => {
      textarea.focus();
      const newPosition = start + before.length + selectedText.length;
      textarea.setSelectionRange(newPosition, newPosition);
    }, 0);
  };

  const formatBold = () => {
    insertText('<strong>', '</strong>');
  };

  const formatItalic = () => {
    insertText('<em>', '</em>');
  };

  const formatUnderline = () => {
    insertText('<u>', '</u>');
  };

  const formatHeading = (level: 1 | 2 | 3) => {
    const tag = `h${level}`;
    insertText(`<${tag}>`, `</${tag}>`);
  };

  const formatList = (ordered: boolean = false) => {
    const tag = ordered ? 'ol' : 'ul';
    const listItem = '<li>Item</li>';
    insertText(`<${tag}>\n${listItem}\n</${tag}>`, '');
  };

  const formatLink = () => {
    const url = prompt('Enter URL:');
    if (url) {
      const text = textareaRef.current?.value.substring(
        textareaRef.current.selectionStart,
        textareaRef.current.selectionEnd
      ) || 'Link Text';
      insertText(`<a href="${url}">${text}</a>`, '');
    }
  };

  const formatCode = () => {
    insertText('<code>', '</code>');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>Content *</Label>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPreview(!showPreview)}
            className="text-xs"
          >
            {showPreview ? 'Edit' : 'Preview'}
          </Button>
        </div>
      </div>

      {!showPreview ? (
        <>
          {/* Formatting Toolbar */}
          <div className="flex flex-wrap items-center gap-1 p-2 border rounded-md bg-gray-50 dark:bg-gray-900">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={formatBold}
              title="Bold (Ctrl+B)"
              className="h-8 w-8 p-0"
            >
              <Bold className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={formatItalic}
              title="Italic (Ctrl+I)"
              className="h-8 w-8 p-0"
            >
              <Italic className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={formatUnderline}
              title="Underline (Ctrl+U)"
              className="h-8 w-8 p-0"
            >
              <Underline className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-gray-300 dark:bg-gray-700 mx-1" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => formatHeading(1)}
              title="Heading 1"
              className="h-8 w-8 p-0"
            >
              <Heading1 className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => formatHeading(2)}
              title="Heading 2"
              className="h-8 w-8 p-0"
            >
              <Heading2 className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => formatHeading(3)}
              title="Heading 3"
              className="h-8 w-8 p-0"
            >
              <Heading3 className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-gray-300 dark:bg-gray-700 mx-1" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => formatList(false)}
              title="Bullet List"
              className="h-8 w-8 p-0"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => formatList(true)}
              title="Numbered List"
              className="h-8 w-8 p-0"
            >
              <ListOrdered className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-gray-300 dark:bg-gray-700 mx-1" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={formatLink}
              title="Insert Link"
              className="h-8 w-8 p-0"
            >
              <LinkIcon className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={formatCode}
              title="Code"
              className="h-8 w-8 p-0"
            >
              <Code className="h-4 w-4" />
            </Button>
          </div>

          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || "Write your article content here. Use the toolbar above to format text."}
            rows={rows}
            className="font-mono text-sm"
          />
        </>
      ) : (
        <div className="border rounded-md p-4 bg-white dark:bg-gray-900 min-h-[200px]">
          <div 
            className="blog-content prose prose-lg max-w-none"
            dangerouslySetInnerHTML={{ __html: value || '<p class="text-gray-400">No content to preview</p>' }}
          />
        </div>
      )}

      <p className="text-xs text-gray-500 mt-1">
        Use the formatting toolbar above or type HTML tags directly (e.g., &lt;strong&gt;, &lt;h2&gt;, &lt;p&gt;, etc.)
      </p>
    </div>
  );
}

