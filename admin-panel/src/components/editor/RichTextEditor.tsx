'use client';

import { useRef, useState, useEffect } from 'react';
import {
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
  ListBulletIcon,
  NumberedListIcon,
  LinkIcon,
  PhotoIcon,
} from '@heroicons/react/24/outline';
import { getApiUrl, getBaseUrl } from '@/lib/api';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  onImageUpload?: (file: File) => Promise<string>;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Enter content...',
  disabled = false,
  onImageUpload
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  // Update editor content when value prop changes
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const handleImageUpload = async () => {
    if (!onImageUpload) {
      alert('Image upload is not configured');
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        try {
          const imageUrl = await onImageUpload(file);
          console.log('Inserting image with URL:', imageUrl);

          // Convert relative URL to full URL for proper display
          const baseUrl = getBaseUrl();
          const fullImageUrl = imageUrl.startsWith('http')
            ? imageUrl
            : `${baseUrl}${imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl}`;

          console.log('Full image URL for editor:', fullImageUrl);

          // Focus the editor first
          if (editorRef.current) {
            editorRef.current.focus();

            // Create image HTML with full URL
            const imageHtml = `<img src="${fullImageUrl}" alt="Uploaded image" style="max-width: 100%; height: auto; display: block; margin: 10px 0;" />`;

            // Get current content
            const currentContent = editorRef.current.innerHTML;

            // Get current selection or place at end
            const selection = window.getSelection();
            if (selection && selection.rangeCount > 0) {
              const range = selection.getRangeAt(0);

              // Insert image at cursor position
              range.deleteContents();
              const tempDiv = document.createElement('div');
              tempDiv.innerHTML = imageHtml;
              const imageNode = tempDiv.firstChild;

              if (imageNode) {
                range.insertNode(imageNode);

                // Move cursor after the image
                range.setStartAfter(imageNode);
                range.setEndAfter(imageNode);
                selection.removeAllRanges();
                selection.addRange(range);
              }
            } else {
              // If no selection, append to end
              editorRef.current.innerHTML = currentContent + imageHtml;
            }

            // Trigger change event to update the parent component
            handleContentChange();
          }
        } catch (error) {
          console.error('Image upload failed:', error);
          alert('Failed to upload image. Please try again.');
        }
      }
    };
    input.click();
  };

  const handleLinkInsert = () => {
    if (linkUrl) {
      execCommand('createLink', linkUrl);
      setLinkUrl('');
      setShowLinkDialog(false);
    }
  };

  const handleContentChange = () => {
    if (editorRef.current) {
      const content = editorRef.current.innerHTML;
      console.log('Content changed:', content);
      onChange(content);
    }
  };

  const toolbarButtons = [
    { command: 'bold', icon: BoldIcon, title: 'Bold' },
    { command: 'italic', icon: ItalicIcon, title: 'Italic' },
    { command: 'underline', icon: UnderlineIcon, title: 'Underline' },
    { command: 'insertUnorderedList', icon: ListBulletIcon, title: 'Bullet List' },
    { command: 'insertOrderedList', icon: NumberedListIcon, title: 'Numbered List' },
  ];

  return (
    <div className="rich-text-editor border border-gray-300 rounded-md overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center space-x-1 p-2 bg-gray-50 border-b border-gray-300">
        {toolbarButtons.map((button) => {
          const Icon = button.icon;
          return (
            <button
              key={button.command}
              type="button"
              onClick={() => execCommand(button.command)}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-gray-200 rounded transition-colors"
              title={button.title}
              disabled={disabled}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}

        <div className="w-px h-6 bg-gray-300 mx-1" />

        <button
          type="button"
          onClick={() => setShowLinkDialog(true)}
          className="p-2 text-gray-600 hover:text-red-600 hover:bg-gray-200 rounded transition-colors"
          title="Insert Link"
          disabled={disabled}
        >
          <LinkIcon className="h-4 w-4" />
        </button>

        {onImageUpload && (
          <button
            type="button"
            onClick={handleImageUpload}
            className="p-2 text-gray-600 hover:text-red-600 hover:bg-gray-200 rounded transition-colors"
            title="Insert Image"
            disabled={disabled}
          >
            <PhotoIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable={!disabled}
        onInput={handleContentChange}
        onBlur={handleContentChange}
        onPaste={handleContentChange}
        className={`min-h-[200px] p-4 focus:outline-none ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}`}
        style={{
          fontSize: '14px',
          lineHeight: '1.6',
        }}
        data-placeholder={placeholder}
        suppressContentEditableWarning={true}
      />

      {/* Link Dialog */}
      {showLinkDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-medium mb-4">Insert Link</h3>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              autoFocus
            />
            <div className="flex justify-end space-x-3 mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowLinkDialog(false);
                  setLinkUrl('');
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLinkInsert}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                disabled={!linkUrl}
              >
                Insert
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .rich-text-editor [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
}
