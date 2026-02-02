'use client';

import { useState } from 'react';

interface JsonViewerProps {
  data: unknown;
  initialExpanded?: boolean;
}

export function JsonViewer({ data, initialExpanded = true }: JsonViewerProps) {
  const [expanded, setExpanded] = useState(initialExpanded);

  const formatted = JSON.stringify(data, null, 2);

  return (
    <div className="relative">
      <div className="flex justify-between items-center mb-2">
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          {expanded ? 'Collapse' : 'Expand'}
        </button>
        <button
          onClick={() => navigator.clipboard.writeText(formatted)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          Copy
        </button>
      </div>
      {expanded && (
        <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
          <code>{formatted}</code>
        </pre>
      )}
    </div>
  );
}
