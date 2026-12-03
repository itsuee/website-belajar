import { Fragment } from 'react';
import katex from 'katex';
import { splitMathSegments } from '../utils/mathFormat';

interface MathTextProps {
  text: string;
  className?: string;
}

function renderKatexHtml(expr: string, displayMode: boolean): string {
  return katex.renderToString(expr, {
    displayMode,
    throwOnError: false,
    strict: false,
    output: 'htmlAndMathml',
  });
}

export function MathText({ text, className = '' }: MathTextProps) {
  const segments = splitMathSegments(text);

  if (segments.length === 0) {
    return null;
  }

  return (
    <span className={className}>
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          return <Fragment key={index}>{segment.content}</Fragment>;
        }
        if (segment.type === 'block-math') {
          const html = renderKatexHtml(segment.content, true);
          return (
            <span
              key={index}
              className="block my-1.5 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        const html = renderKatexHtml(segment.content, false);
        return (
          <span
            key={index}
            className="inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
