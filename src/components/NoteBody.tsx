import { useMemo } from 'react';
import { marked } from 'marked';

marked.use({ gfm: true, breaks: true });

export function NoteBody({ source }: { source: string }) {
  const html = useMemo(() => marked.parse(source, { async: false }), [source]);
  return <div className="note-body markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}
