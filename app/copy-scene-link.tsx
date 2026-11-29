import {useState} from 'react';
import {Link2} from 'lucide-react';
import {Button} from '@/components/ui/button';

export function CopySceneLink({sl = false}: {sl?: boolean}) {
  const [copied, setCopied] = useState(false),
    [reveal, setReveal] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setReveal(true);
    }
  };
  return (
    <div className="scene-link-control">
      <Button
        variant="ghost"
        onClick={copy}
        aria-label={sl ? 'Kopiraj povezavo do trenutnega izbora' : 'Copy a link to this selection'}
      >
        <Link2 size={15} />
        {copied ? (sl ? 'Kopirano' : 'Copied') : sl ? 'Povezava' : 'Copy link'}
      </Button>
      <span role="status" className="sr-only">
        {copied ? (sl ? 'Povezava je kopirana.' : 'Link copied.') : ''}
      </span>
      {reveal && (
        <label className="copy-fallback">
          {sl ? 'Kopiraj naslov' : 'Copy this address'}
          <input
            autoFocus
            readOnly
            value={location.href}
            onFocus={(event) => event.currentTarget.select()}
            onBlur={() => setReveal(false)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                setReveal(false);
              }
            }}
          />
        </label>
      )}
    </div>
  );
}
