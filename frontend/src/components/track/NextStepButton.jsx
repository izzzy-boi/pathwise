export default function NextStepButton({ nextStep, completedCount, finished, onContinue }) {
  if (!nextStep && !finished) return null;

  const label = finished
    ? 'Review track'
    : completedCount === 0 ? 'Start your first step' : `Continue: ${nextStep.title}`;

  return <button type="button" className="pw-button pw-button--primary roadmap-continue"
    onClick={onContinue}>
    <span>{label}</span><span aria-hidden="true">↓</span>
  </button>;
}
