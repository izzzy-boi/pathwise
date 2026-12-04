import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotionPreference } from '../hooks/useMotionPreference';
import MotionToggle from '../components/MotionToggle';
import LearningIcon from '../components/LearningIcon';
import { useAuth } from '../components/AuthContext';
import { PathWiseBrand, RouteArtwork } from '../components/PathWiseBrand';
import { careerTracks } from '../careerTracks';
import './home.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const spotlightTracks = careerTracks.slice(0, 5);
const features = [
  ['TASK', 'Make something you can show', 'Save short notes, links to your solutions, and projects as proof of what you’ve learned.'],
  ['STAR', 'See the impact of bigger steps', 'A project counts for more than a video or article. Every completed step moves you forward.'],
  ['MAP', 'Know what to learn next', 'Follow ordered resources you can work through at your own pace.'],
];
const faqs = [
  ['Do I need to know how to code?', 'No. Pick a track that interests you and start with its beginner steps.'],
  ['Can I choose a different track?', 'Yes. Preview any track and switch whenever you want. Your earlier progress stays with that track.'],
  ['What counts as proof?', 'Write a note after a video or article, share your solution or a note for a task, or link to a finished project.'],
  ['Who is PathWise for?', 'PathWise is built for university students exploring software careers, including those just getting started.'],
];

const steps = [
  {
    title: 'Tell us what you enjoy',
    description: 'Answer short questions about the work you like, your goals, and the time you can make for learning.',
    preview: ['Build an interface', 'Solve a logic problem', 'Test an app'],
  },
  {
    title: 'Compare your matches',
    description: 'See why a track might fit your answers. You can compare the suggestions and choose any available track.',
    preview: ['Your interests', 'Your work style', 'What you want to learn'],
  },
  {
    title: 'Start your roadmap',
    description: 'Use the resources and practice tasks for your track to decide what to learn first.',
    preview: ['Learn a concept', 'Try it in practice', 'Build a small project'],
  },
];
const trackDescriptions = {
  frontend: 'Build websites and interfaces people can see and use.',
  backend: 'Build APIs, databases, and the logic that powers apps.',
  mobile: 'Create useful apps for phones and tablets.',
  qa: 'Find bugs and test that software works as expected.',
  devops: 'Set up deployments and keep cloud services running.',
};

function HomeHero({ startPath, startLabel }) {
  const hero = useRef(null);
  const video = useRef(null);
  const reducedMotion = useMotionPreference();
  const [loadVideo, setLoadVideo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (reducedMotion) return;
      gsap.from('[data-hero-enter]', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.to(hero.current.querySelector('.hero-route'), {
        yPercent: 18,
        ease: 'none',
        scrollTrigger: { trigger: hero.current, start: 'top top', end: 'bottom top', scrub: 0.45 },
      });
    }, hero);
    return () => media.revert();
  }, { scope: hero, dependencies: [reducedMotion], revertOnUpdate: true });

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (reducedMotion) { player.pause(); return; }
    const connection = navigator.connection;
    const suitable = !connection?.saveData && !['slow-2g', '2g', '3g'].includes(connection?.effectiveType);
    if (!suitable) return;
    const observe = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!loadVideo) setLoadVideo(true);
        else player.play().catch(() => {});
      } else player.pause();
    }, { threshold: .25 });
    observe.observe(player);
    return () => observe.disconnect();
  }, [reducedMotion, loadVideo]);

  function toggleVideo() {
    const player = video.current;
    if (!player) return;
    if (player.paused) {
      if (!loadVideo) {
        player.src = '/pathwise-coding.mp4';
        setLoadVideo(true);
      }
      player.play().catch(() => setVideoFailed(true));
    }
    else player.pause();
  }

  return (
    <section ref={hero} className="home-hero" aria-labelledby="home-title">
      <video
        ref={video}
        className="hero-video"
        aria-hidden="true"
        tabIndex={-1}
        muted
        loop
        playsInline
        preload="none"
        poster="/pathwise-coding-poster.jpg"
        src={loadVideo ? "/pathwise-coding.mp4" : undefined}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setVideoFailed(true)}
      />
      <div className="hero-overlay" aria-hidden="true" />
      <RouteArtwork className="hero-route" />

      <div className="home-copy">
        <h1 id="home-title" >Find your path <span data-hero-enter>into tech.</span></h1>
        <p data-hero-enter>Discover which software engineering tracks fit your interests and get a roadmap for what to learn next.</p>
        <div className="hero-actions" data-hero-enter>
          <Link className="pathwise-cta" to={startPath}>{startLabel} <span aria-hidden="true">↗</span></Link>
          <a className="hero-secondary" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
        </div>
      </div>

      <div className="hero-track-map" data-hero-enter>
        <RouteArtwork />
        <ul aria-label="Career tracks at a glance" className="hero-track-list">
          {spotlightTracks.map(({ id, name, color }) => (
            <li key={id}><span aria-hidden="true" style={{ backgroundColor: color }} />{name}</li>
          ))}
        </ul>
      </div>
      {!videoFailed && (
        <button type="button" onClick={toggleVideo} className="hero-video-control">
          <span aria-hidden="true">{playing ? 'Ⅱ' : '▷'}</span> {playing ? 'Pause video' : 'Play video'}
        </button>
      )}
    </section>
  );
}

export default function Home() {
  const page = useRef(null);
  const { user } = useAuth();
  const reduced = useMotionPreference();
  const startPath = user ? '/onboarding' : '/register';
  const startLabel = user ? 'Continue your journey' : 'Find my track';

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (reduced) return;
      for (const section of page.current.querySelectorAll('[data-scroll-section]')) {
        const items = Array.from(section.querySelectorAll('[data-slide]'));
        gsap.from(items, {
          x: (index) => index % 2 === 0 ? -26 : 26,
          y: 14,
          opacity: 0.4,
          duration: 0.68,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: section, start: 'clamp(top 89%)', once: true },
        });
      }
    });
    return () => media.revert();
  }, { scope: page, dependencies: [reduced], revertOnUpdate: true });

  return (
    <div ref={page} className="home-page">
      <HomeHero startPath={startPath} startLabel={startLabel} />

      <section className="home-facts" aria-label="What you can do with PathWise" data-scroll-section>
        <div data-slide><strong>3</strong><span>steps from questions to a plan</span></div>
        <div data-slide><strong>4</strong><span>ways to learn and practise</span></div>
        <div data-slide><strong>100%</strong><span>your choice of track</span></div>
      </section>
      <section id="how-it-works" className="home-section home-process" aria-labelledby="how-title" data-scroll-section>
        <header className="home-section-heading" data-slide>
          <h2 id="how-title">How it works</h2>
          <p>Three stops from your first answer to a plan you can follow.</p>
        </header>
        <ol className="home-steps">
          {steps.map(({ title, description, preview }, index) => (
            <li key={title} data-slide>
              <span className="home-station" aria-hidden="true">{index + 1}</span>
              <h3>{title}</h3>
              <p>{description}</p>
              <div className="step-preview" aria-hidden="true">
                {preview.map((item, position) => (
                  <span key={item} className={position === 0 ? 'step-preview-current' : undefined}>
                    <i />{item}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="career-tracks" className="home-section home-tracks" aria-labelledby="tracks-title" data-scroll-section>
        <header className="home-section-heading" data-slide>
          <h2 id="tracks-title">Explore career tracks</h2>
        </header>
        <ul className="home-track-grid">
          {spotlightTracks.map(({ id, name, color }) => (
            <li key={id} style={{ '--track-color': color }} data-slide>
              <h3><span aria-hidden="true" />{name}</h3>
              <p>{trackDescriptions[id]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="home-section home-feature-section" aria-labelledby="features-title" data-scroll-section>
        <header className="home-section-heading" data-slide><h2 id="features-title">Turn learning into work you can show.</h2></header>
        <div className="home-bento">
          {features.map(([icon, title, copy]) => (
            <article key={title} data-slide><LearningIcon type={icon} size={32} /><h3>{title}</h3><p>{copy}</p></article>
          ))}
        </div>
        <div className="home-tech-band" data-slide aria-label="Technologies you can explore">HTML · CSS · JavaScript · SQL · React · Git · Linux · Docker</div>
      </section>
      <section id="about" className="home-section home-about" aria-labelledby="about-title" data-scroll-section>
        <div className="home-about-copy" data-slide>
          <h2 id="about-title">About PathWise</h2>
          <p>PathWise is built for software engineering students who are figuring out where they fit in tech. It connects what you enjoy doing with a track you can explore and gives you a place to start learning.</p>
          <p>Each recommendation explains why it might suit you. The choice of which track to follow is yours.</p>
          <Link className="pathwise-cta" to={startPath}>{startLabel} <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="home-about-map" data-slide>
          <RouteArtwork />
          <ol aria-label="Your learning journey">
            <li>Your interests</li>
            <li>Your track</li>
            <li>Your learning plan</li>
          </ol>
        </div>
      </section>

      <section id="faq" className="home-section home-faq" aria-labelledby="faq-title" data-scroll-section>
        <h2 id="faq-title" data-slide>Questions before you start?</h2>
        <div>{faqs.map(([question, answer]) => (
          <details key={question} data-slide><summary>{question}</summary><p>{answer}</p></details>
        ))}</div>
      </section>
      <section className="home-section home-final" aria-labelledby="home-final-title" data-scroll-section>
        <RouteArtwork />
        <h2 id="home-final-title" data-slide>Your first step is yours to choose.</h2>
        <Link className="pathwise-cta" to={startPath} data-slide>{startLabel} <span aria-hidden="true">↗</span></Link>
      </section>
      <footer className="home-footer" data-scroll-section>
        <div data-slide><PathWiseBrand /></div>
        <nav aria-label="Footer navigation" data-slide>
          <a href="#how-it-works">How it works</a>
          <a href="#career-tracks">Career tracks</a>
          <a href="#about">About</a>
          <a href="#faq">FAQ</a>
        </nav>
        <MotionToggle />
      </footer>
    </div>
  );
}
