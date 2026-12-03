import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../components/AuthContext';
import { PathWiseBrand, RouteArtwork } from '../components/PathWiseBrand';
import { careerTracks } from '../careerTracks';
import './home.css';

gsap.registerPlugin(useGSAP);

const steps = [
  ['Tell us about yourself', 'Answer one question at a time about what you enjoy, how you work, and how much time you can spend learning.'],
  ['Compare your matches', 'See which tracks might suit you and why. Browse all five and choose the one you want to explore.'],
  ['Follow your roadmap', 'Work through resources and practice tasks in order, at a pace that fits around your studies.'],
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
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-hero-enter]', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, hero);
    return () => media.revert();
  }, { scope: hero });

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (reducedMotion) player.pause();
    else player.play().catch(() => {});
  }, [reducedMotion]);

  function toggleVideo() {
    const player = video.current;
    if (!player) return;
    if (player.paused) player.play().catch(() => setVideoFailed(true));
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
        src="/pathwise-coding.mp4"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setVideoFailed(true)}
      />
      <div className="hero-overlay" aria-hidden="true" />
      <RouteArtwork className="hero-route" />

      <div className="home-copy">
        <h1 id="home-title" data-hero-enter>Find your path <span>into tech.</span></h1>
        <p data-hero-enter>Discover which software engineering tracks fit your interests and get a roadmap for what to learn next.</p>
        <div className="hero-actions" data-hero-enter>
          <Link className="pathwise-cta" to={startPath}>{startLabel} <span aria-hidden="true">↗</span></Link>
          <a className="hero-secondary" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
        </div>
      </div>

      <div className="hero-track-map" data-hero-enter>
        <RouteArtwork />
        <ul aria-label="Career tracks at a glance" className="hero-track-list">
          {careerTracks.map(({ id, name, color }) => (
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
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const startPath = user ? '/onboarding' : '/register';
  const startLabel = user ? 'Continue your journey' : 'Find my track';
  const reveal = reduceMotion ? undefined : { opacity: 0.85, y: 14 };

  return (
    <MotionConfig reducedMotion="user">
      <div className="home-page">
        <HomeHero startPath={startPath} startLabel={startLabel} />

        <motion.section id="how-it-works" className="home-section" aria-labelledby="how-title"
          initial={reveal} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}>
          <h2 id="how-title">How it works</h2>
          <ol className="home-steps">
            {steps.map(([title, description], index) => (
              <li key={title}>
                <span className="home-station" aria-hidden="true">{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </motion.section>

        <motion.section id="career-tracks" className="home-section home-tracks" aria-labelledby="tracks-title"
          initial={reveal} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}>
          <h2 id="tracks-title">Explore the five tracks</h2>
          <ul className="home-track-grid">
            {careerTracks.map(({ id, name, color }) => (
              <li key={id} style={{ '--track-color': color }}>
                <h3><span aria-hidden="true" />{name}</h3>
                <p>{trackDescriptions[id]}</p>
              </li>
            ))}
          </ul>
        </motion.section>

        <motion.section id="about" className="home-section home-about" aria-labelledby="about-title"
          initial={reveal} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}>
          <RouteArtwork className="panel-route" />
          <div>
            <h2 id="about-title">About PathWise</h2>
            <p>PathWise helps software engineering students turn their interests into a learning plan. Recommendations give you a starting point, and you decide which track to follow.</p>
          </div>
          <Link className="pathwise-cta" to={startPath}>{startLabel} <span aria-hidden="true">↗</span></Link>
        </motion.section>

        <footer className="home-footer">
          <PathWiseBrand />
          <nav aria-label="Footer navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#career-tracks">Career tracks</a>
            <a href="#about">About</a>
          </nav>
        </footer>
      </div>
    </MotionConfig>
  );
}
