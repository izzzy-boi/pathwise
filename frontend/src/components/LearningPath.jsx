import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import LearningIcon from './LearningIcon';
import { PathWiseMark } from './PathWiseBrand';
import { formatStudyTime, levelLabels, stepLabels } from '../lib/roadmap';

gsap.registerPlugin(useGSAP, MotionPathPlugin);

const stations = [50, 23, 23, 50, 77, 77];

function getUnitStarts(steps) {
  const units = new Map();
  for (const [index, step] of steps.entries()) {
    if (index === 0 || step.level !== steps[index - 1].level) {
      units.set(index, units.size + 1);
    }
  }
  return units;
}

export default function LearningPath({ steps, open, reduced, reward }) {
  const path = useRef(null);
  const units = getUnitStarts(steps);
  useGSAP(() => {
    if (!reward || reduced || reward.finished) return;
    const mascot = path.current.querySelector('.learning-mascot');
    if (!mascot) return;
    const draw = path.current.querySelector('[data-step="' + reward.id + '"] .learning-segment.is-done');
    if (draw) gsap.fromTo(draw, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .65, clearProps: 'strokeDasharray,strokeDashoffset' });
    if (draw && draw.parentElement.parentElement.nextElementSibling?.contains(mascot)) {
      const start = draw.getPointAtLength(0).matrixTransform(draw.getScreenCTM());
      const middle = draw.getPointAtLength(draw.getTotalLength() / 2).matrixTransform(draw.getScreenCTM());
      const end = draw.getPointAtLength(draw.getTotalLength()).matrixTransform(draw.getScreenCTM());
      gsap.fromTo(mascot, { opacity: 0 }, {
        opacity: 1, duration: .62,
        motionPath: { path: [start, middle, end].map(({ x, y }) => ({ x: x - end.x, y: y - end.y })) },
      });
    } else {
      gsap.from(mascot, { opacity: 0, y: -8, duration: .32 });
    }
  }, { scope: path, dependencies: [reduced, reward], revertOnUpdate: true });

  return (
    <ol className="learning-path" ref={path} aria-label="Roadmap steps">
      {steps.map((step, index) => {
        const slot = index % stations.length;
        const unit = units.get(index);
        const from = stations[slot];
        const to = stations[(index + 1) % stations.length];
        const segmentDone = step.completed && (steps[index + 1]?.completed || steps[index + 1]?.isNext);
        return (
          <li className="learning-step" key={step.id} data-step={step.id}
            data-current={step.isNext} data-complete={step.completed} data-type={step.type} data-next-unit={units.has(index + 1)}
            data-label-side={from > 50 ? 'left' : 'right'} style={{ '--node-position': `${from}%` }}>
            {unit && <h2 className="learning-unit">Unit {unit} <span aria-hidden="true">·</span> {levelLabels[step.level] || 'Learning steps'}</h2>}
            <div className="learning-station">
              <div className="learning-node-copy">
                <span>{String(index + 1).padStart(2, '0')} · {stepLabels[step.type]}</span>
                <strong>{step.title}</strong>
                <span>{step.weight} XP{step.completed && ' · View proof'}</span>
                {step.estMinutes > 0 && <span>{formatStudyTime(step.estMinutes)}</span>}
              </div>
              <button type="button" className="learning-node" id={`roadmap-step-${step.id}`} aria-haspopup="dialog"
                aria-label={`Step ${index + 1}, ${step.title}${step.completed ? ', completed' : step.isNext ? ', next step' : ''}`}
                onClick={() => open({ step, number: index + 1 })}>
                <LearningIcon type={step.completed ? 'CHECK' : step.type} size={step.type === 'PROJECT' ? 33 : 25} />
              </button>
              {step.isNext && (
                <div className="learning-mascot" aria-hidden="true"><PathWiseMark /><span>{index === 0 ? 'Start' : 'Next'}</span></div>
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
