import { useState } from 'react';
import { Button } from './ui';

export function CopyButton({ value, label = 'Копіювати' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button size="sm" onClick={copy}>
      {copied ? 'Скопійовано' : label}
    </Button>
  );
}
