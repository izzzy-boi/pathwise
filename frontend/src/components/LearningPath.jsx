import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import LearningIcon from './LearningIcon';
import { PathWiseMark } from './PathWiseBrand';
import { stepLabels, levelLabels } from '../lib/roadmap';

gsap.registerPlugin(useGSAP, MotionPathPlugin);

const stations = [50, 23, 23, 50, 77, 77];

export default function LearningPath({ steps, open, reduced, reward }) {
  const path = useRef(null);
  useGSAP(() => {
    if (!reward || reduced || reward.finished) return;
    const mascot = path.current.querySelector('.learning-mascot');
    if (!mascot) return;
    const draw = path.current.querySelector('[data-step="' + reward.id + '"] .learning-segment');
    if (draw) gsap.fromTo(draw, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .65 });
    gsap.fromTo(mascot, { opacity: 0 }, {
      opacity: 1, duration: .62,
      motionPath: { path: [{ x: -40, y: -24 }, { x: -18, y: -34 }, { x: 0, y: 0 }] },
    });
  }, { scope: path, dependencies: [reduced, reward], revertOnUpdate: true });

  return (
    <ol className="learning-path" ref={path} aria-label="Roadmap steps">
      {steps.map((step, index) => {
        const slot = index % stations.length;
        const previous = steps[index - 1];
        const unitStart = !previous || step.level !== previous.level;
        const from = stations[slot];
        const to = stations[(index + 1) % stations.length];
        const segmentDone = step.completed && (steps[index + 1]?.completed || steps[index + 1]?.isNext);
        return (
          <li className="learning-step" key={step.id} data-step={step.id}
            data-current={step.isNext} data-complete={step.completed} data-type={step.type}
            data-label-side={from > 50 ? 'left' : 'right'} style={{ '--node-position': `${from}%` }}>
            {unitStart && <h2 className="learning-unit">{levelLabels[step.level] || 'Learning steps'}</h2>}
            <div className="learning-station">
              <div className="learning-node-copy">
                <span>{String(index + 1).padStart(2, '0')} · {stepLabels[step.type]}</span>
                <strong>{step.title}</strong>
              </div>
              <button type="button" className="learning-node" id={`roadmap-step-${step.id}`} aria-haspopup="dialog"
                aria-label={`Step ${index + 1}, ${step.title}${step.completed ? ', completed' : step.isNext ? ', next step' : ''}`}
                onClick={() => open({ step, number: index + 1 })}>
                <LearningIcon type={step.completed ? 'CHECK' : step.type} size={step.type === 'PROJECT' ? 33 : 25} />
              </button>
              {step.isNext && (
                <div className="learning-mascot" aria-hidden="true"><PathWiseMark /><span>Start</span></div>
              )}
            </div>
            {index < steps.length - 1 && (
              <svg className="learning-connector" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path className={segmentDone ? 'learning-segment is-done' : 'learning-segment'} pathLength="1"
                  d={`M${from} 0 C${from} 53 ${to} 47 ${to} 100`} vectorEffect="non-scaling-stroke" />
              </svg>
            )}
          </li>
        );
      })}
    </ol>
  );
}
