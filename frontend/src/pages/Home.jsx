import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMotionPreference } from '../hooks/useMotionPreference';
import MotionToggle from '../components/MotionToggle';
import LearningIcon from '../components/LearningIcon';
import { useAuth } from '../components/AuthContext';
import { PathWiseBrand, RouteArtwork } from '../components/PathWiseBrand';
import { careerTracks } from '../careerTracks';
import './home.css';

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
const team = [
  ['Folashade', 'Project Manager', 'Set up ClickUp, ran the daily standup and kept the five phases on schedule.'],
  ['Adanini Taiwo', 'Full-stack & Integration', 'Connected the screens to the API, built the progress bar, next-step button and track switching.'],
  ['Adesola Adeleye', 'Backend & Database', 'Designed the database and built the auth, onboarding, matching and progress APIs.'],
  ['Victor Matthew', 'Frontend & UI/UX', 'Drew the wireframes and built the login, onboarding, roadmap and profile screens.'],
  ['Israel Babalola', 'DevOps & Cloud', 'Set up the repository, hosting, database keys and the staging pipeline.'],
  ['Kayode', 'Quality Assurance', 'Wrote the test plan and tested login, matching, proof and progress.'],
  ['Samuel Afolabi', 'Backend Content & QA', 'Backend resource curation and full-flow testing.'],
  ['Fola (JA)', 'Frontend & API Integration', 'Connected the onboarding screens to the API.'],
  ['Best Nwadike', 'Business Analyst', 'Requirements, user needs and acceptance checks.'],
  ['Ebenezer', 'Business Analyst', 'Requirements, user needs and acceptance checks.'],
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

function getInitials(name) {
  const visibleName = name
    .replace(/\s*(?:\([^)]*\)|\[[^\]]*\]|<[^>]*>|\{[^}]*\})/g, '')
    .trim();
  return visibleName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

function HomeHero({ startPath, startLabel }) {
  const video = useRef(null);
  const pausedByUser = useRef(false);
  const reducedMotion = useMotionPreference();
  const [loadVideo, setLoadVideo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (reducedMotion) { player.pause(); return; }
    const connection = navigator.connection;
    const suitable = matchMedia('(min-width: 64rem)').matches && !connection?.saveData &&
      !['slow-2g', '2g', '3g'].includes(connection?.effectiveType);
    if (!suitable) return;
    const observe = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (pausedByUser.current) return;
        if (!loadVideo) {
          player.src = '/pathwise-coding.mp4';
          setLoadVideo(true);
        }
        player.play().catch(() => {});
      } else player.pause();
    }, { threshold: .25 });
    observe.observe(player);
    return () => observe.disconnect();
  }, [reducedMotion, loadVideo]);

  function toggleVideo() {
    const player = video.current;
    if (!player) return;
    if (player.paused) {
      pausedByUser.current = false;
      if (!loadVideo) {
        player.src = '/pathwise-coding.mp4';
        setLoadVideo(true);
      }
      player.play().catch(() => setVideoFailed(true));
    }
    else {
      pausedByUser.current = true;
      player.pause();
    }
  }

  return (
    <section className="home-hero" aria-labelledby="home-title">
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
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setVideoFailed(true)}
      />
      <div className="hero-overlay" aria-hidden="true" />
      <RouteArtwork className="hero-route" />

      <div className="home-copy">
        <h1 id="home-title"><span className="hero-title-line">Find your path</span>{' '}<span className="hero-title-line">into tech.</span></h1>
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

  useEffect(() => {
    if (reduced) return;
    const element = page.current;
    let cleanup;
    let active = true;
    const start = () => {
      if (!active) return;
      import('../motion/homeMotion').then(({ setupHomeMotion }) => {
        if (active) cleanup = setupHomeMotion(element);
      }).catch(() => { /* Static content stays visible. */ });
    };
    function loadOnScroll() {
      window.removeEventListener('scroll', loadOnScroll);
      start();
    }
    window.addEventListener('scroll', loadOnScroll, { passive: true });
    if (window.scrollY > 0) loadOnScroll();
    return () => {
      active = false;
      window.removeEventListener('scroll', loadOnScroll);
      cleanup?.();
    };
  }, [reduced]);

  return (
    <div ref={page} className="home-page">
      <HomeHero startPath={startPath} startLabel={startLabel} />

      <section className="home-facts" aria-label="What you can do with PathWise" data-scroll-section>
        <div data-slide><strong><span className="sr-only">3</span><span data-count="3" aria-hidden="true">3</span></strong><span>steps from questions to a plan</span></div>
        <div data-slide><strong><span className="sr-only">4</span><span data-count="4" aria-hidden="true">4</span></strong><span>ways to learn and practise</span></div>
        <div data-slide><strong><span className="sr-only">100%</span><span data-count="100" data-suffix="%" aria-hidden="true">100%</span></strong><span>your choice of track</span></div>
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
        <div className="home-tech-band" data-slide>
          <span>HTML · CSS · JavaScript · SQL · React · Git · Linux · Docker</span>
          <span aria-hidden="true">HTML · CSS · JavaScript · SQL · React · Git · Linux · Docker</span>
        </div>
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

      <section id="team" className="home-section home-team" aria-labelledby="team-title" data-scroll-section>
        <header className="home-section-heading" data-slide>
          <span className="home-team-kicker">The people behind PathWise</span>
          <h2 id="team-title">Meet the <span>Team</span></h2>
          <p>The students who planned, designed, built and tested PathWise.</p>
        </header>
        <ul className="home-team-grid">
          {team.map(([name, role, description]) => (
            <li key={name} data-slide>
              <span className="home-team-avatar" aria-hidden="true">{getInitials(name)}</span>
              <h3>{name}</h3>
              <strong>{role}</strong>
              <p>{description}</p>
            </li>
          ))}
        </ul>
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
          <a href="#team">Team</a>
          <a href="#faq">FAQ</a>
        </nav>
        <MotionToggle />
      </footer>
    </div>
  );
}
