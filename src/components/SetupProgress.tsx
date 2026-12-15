import { Check } from 'lucide-react';

export function SetupProgress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <ol aria-label="First invoice setup" className="my-4 flex gap-2">
      {['Business', 'Client', 'Invoice'].map((name, i) => (
        <li key={name} aria-current={step === i + 1 ? 'step' : undefined}
          className={'flex flex-1 items-center gap-1 border-t-4 pt-2 text-xs font-medium ' +
            (i < step ? 'border-emerald-600 text-emerald-800 dark:text-emerald-300' : 'border-muted text-muted-foreground')}>
          {i + 1 < step ? <><Check aria-hidden size={15} /><span className="sr-only">Completed </span></> : (i + 1) + '. '}
          {name}
        </li>
      ))}
    </ol>
  );
}
