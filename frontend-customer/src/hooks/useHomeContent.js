import HOME_DEFAULTS from '../content/homeDefaults';
import useSiteContent from './useSiteContent';

// Home page + footer content edited in the admin (Content Management → Home Page).
export default function useHomeContent() {
  return useSiteContent('home', HOME_DEFAULTS);
}
