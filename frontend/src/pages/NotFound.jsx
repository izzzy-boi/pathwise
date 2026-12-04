import { Link } from 'react-router-dom';
import { RouteArtwork } from '../components/PathWiseBrand';
import LearningIcon from '../components/LearningIcon';

export default function NotFound() {
  return (
    <section className="lost-route">
      <RouteArtwork />
      <LearningIcon type="MAP" size={52} />
      <p>404</p>
      <h1>This path ends here.</h1>
      <p>That page may have moved. You can find your way back from home.</p>
      <Link to="/" className="pw-button pw-button--primary">Back to PathWise <span aria-hidden="true">↗</span></Link>
    </section>
  );
}
