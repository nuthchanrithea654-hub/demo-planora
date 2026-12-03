import { useState } from 'react';

export default function CopyLinkButton({ url, className = '' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy invitation link:', `${window.location.origin}${url}`);
    }
  };
  return (
    <button type="button" onClick={copy} className={className || 'btn btn-outline'}>
      {copied ? 'Link copied!' : 'Copy invitation link'}
    </button>
  );
}
