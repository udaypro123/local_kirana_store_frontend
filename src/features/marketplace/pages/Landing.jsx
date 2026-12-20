import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Boxes,
  HeartHandshake,
  MapPin,
  Menu,
  PackageCheck,
  ShieldCheck,
  ShoppingBasket,
  Store,
  UserRound,
  X
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ThemeSwitcher from '@/shared/components/ThemeSwitcher';
import cartImage from '@/shared/assets/cart.png';
import './Landing.css';
import { translateText } from '@/shared/contexts/LanguageContext';

const promises = [
  {
    icon: MapPin,
    title: 'Nearby shops',
    description: 'See local stores around you and the everyday items they carry.'
  },
  {
    icon: HeartHandshake,
    title: 'Easy order updates',
    description: 'Share your list and stay up to date as your shop gets it ready.'
  },
  {
    icon: PackageCheck,
    title: 'Simple shop tools',
    description: 'Manage products, stock, billing and customer records in one place.'
  }
];

const capabilities = [
  { icon: ShoppingBasket, title: 'For customers', text: 'Find a nearby shop, share a list and check order updates.' },
  { icon: Boxes, title: 'For shopkeepers', text: 'Manage products, inventory, bills and customer credit.' },
  { icon: ShieldCheck, title: 'Local by nature', text: 'Connect with customers while keeping the personal service your shop is known for.' }
];

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="landing-page">
      <div className="landing-page-glow landing-page-glow-one" aria-hidden="true" />
      <div className="landing-page-glow landing-page-glow-two" aria-hidden="true" />

      <header className="landing-nav">
        <Link to="/" className="landing-brand" aria-label={translateText('KiranaGo home')}>
          <span className="landing-brand-icon"><Store size={20} /></span>
          <span>kirana<span>Go</span></span>
        </Link>

        <button
          type="button"
          className="landing-menu-toggle"
          aria-label={menuOpen ? translateText('Close menu') : translateText('Open menu')}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`landing-nav-links${menuOpen ? ' is-open' : ''}`} aria-label={translateText('Main navigation')}>
          <a href="#why-kiranago" onClick={closeMenu}>{translateText('Why kiranaGo')}</a>
          <a href="#how-it-works" onClick={closeMenu}>{translateText('How it works')}</a>
          <a href="#shopkeepers" onClick={closeMenu}>{translateText('For shopkeepers')}</a>
          <div className="landing-nav-actions">
            <ThemeSwitcher />
            <Link to="/login" className="landing-signin" onClick={closeMenu}>{translateText('Sign in')}</Link>
            <Link to="/register" className="landing-nav-join" onClick={closeMenu}>{translateText('Join free')}</Link>
          </div>
        </nav>
      </header>

      <section className="landing-hero" id="home">
        <div className="landing-hero-copy">
          <span className="landing-kicker"><span />{translateText('FIND YOUR LOCAL KIRANA')}</span>
          <h1>{translateText('Your neighbourhood shop,')} <em>{translateText('a little closer.')}</em></h1>
          <p>{translateText('Find nearby kirana shops, share your shopping list, and stay in touch with the stores you trust.')}</p>
          <div className="landing-hero-actions">
            <Link to="/register" className="landing-primary-button">
              <UserRound size={17} />{translateText('Create customer account')}<ArrowRight size={16} />
            </Link>
            <Link to="/shopkeeper-request" className="landing-secondary-button">
              <Store size={17} />{translateText('I run a store')}
            </Link>
          </div>
          <div className="landing-hero-note">
            <BadgeCheck size={16} />
            <span>{translateText('Local shops, simple lists and easy updates.')}</span>
          </div>
        </div>

        <div className="landing-hero-scene" aria-label={translateText('A 3D preview of kiranaGo for local stores')}>
          <div className="landing-scene-halo" />
          <div className="landing-scene-orbit landing-scene-orbit-one" />
          <div className="landing-scene-orbit landing-scene-orbit-two" />
          <div className="landing-scene-floor" />

          <div className="landing-device-card">
            <div className="landing-device-topbar">
              <span className="landing-device-dots"><i /><i /><i /></span>
              <span>{translateText('nearby stores')}</span>
              <MapPin size={14} />
            </div>
            <div className="landing-device-search">{translateText('What do you need today?')}<span>⌕</span></div>
            <div className="landing-device-store">
              <span className="landing-device-store-icon"><Store size={18} /></span>
              <span><strong>Sharma Kirana</strong><small>{translateText('Open now - 0.8 km away')}</small></span>
              <ArrowUpRight size={16} />
            </div>
            <div className="landing-device-list">
              <span><i className="landing-dot landing-dot-green" />{translateText('Fresh staples')}</span>
              <span><i className="landing-dot landing-dot-amber" />{translateText('Daily essentials')}</span>
            </div>
          </div>

          <img className="landing-cart-image" src={cartImage} alt="" />
          <div className="landing-scene-chip landing-scene-chip-one"><span><PackageCheck size={14} /></span>{translateText('List shared')}</div>
          <div className="landing-scene-chip landing-scene-chip-two"><span><ShieldCheck size={14} /></span>{translateText('Local & trusted')}</div>
        </div>
      </section>

      <section className="landing-paths" id="how-it-works">
        <div className="landing-section-intro">
          <span className="landing-kicker"><span />{translateText('GET STARTED')}</span>
          <h2>{translateText('Get started with kiranaGo')}</h2>
          <p>{translateText('Choose how you want to use kiranaGo.')}</p>
        </div>
        <div className="landing-path-grid">
          <Link to="/register" className="landing-path-card landing-path-card-customer">
            <span className="landing-path-number">01</span>
            <span className="landing-path-icon"><ShoppingBasket size={24} /></span>
            <span className="landing-path-content"><strong>{translateText('I am a customer')}</strong><small>{translateText('Find local shops, send your list and get order updates.')}</small></span>
            <ArrowUpRight className="landing-path-arrow" size={20} />
          </Link>
          <Link to="/shopkeeper-request" className="landing-path-card landing-path-card-owner" id="shopkeepers">
            <span className="landing-path-number">02</span>
            <span className="landing-path-icon"><Store size={24} /></span>
            <span className="landing-path-content"><strong>{translateText('I run a local store')}</strong><small>{translateText('Request access to tools for products, stock, billing and customers.')}</small></span>
            <ArrowUpRight className="landing-path-arrow" size={20} />
          </Link>
        </div>
      </section>

      <section className="landing-promises" id="why-kiranago">
        <div className="landing-section-intro landing-section-intro-centered">
          <span className="landing-kicker"><span />{translateText('WHAT YOU CAN DO')}</span>
          <h2>{translateText('Useful tools for shopping and shopkeeping.')}</h2>
          <p>{translateText('A simple way for customers and local stores to stay connected.')}</p>
        </div>
        <div className="landing-promise-grid">
          {promises.map(({ icon: Icon, title, description }) => (
            <article className="landing-promise-card" key={title}>
              <span className="landing-promise-icon"><Icon size={20} /></span>
              <h3>{translateText(title)}</h3>
              <p>{translateText(description)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-story">
        <div className="landing-story-stamp"><Store size={21} /><span>{translateText('Made for the neighbourhood')}</span></div>
        <div className="landing-story-copy">
          <span className="landing-kicker"><span />{translateText('THE KIRANA STORY')}</span>
          <h2>{translateText('Local shops are part of everyday life.')}</h2>
          <p>{translateText('kiranaGo helps customers connect with nearby shops and gives shopkeepers simple tools to manage daily work.')}</p>
        </div>
        <div className="landing-capability-list">
          {capabilities.map(({ icon: Icon, title, text }) => (
            <div className="landing-capability" key={title}>
              <span><Icon size={17} /></span>
              <p><strong>{translateText(title)}</strong>{translateText(text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-final-cta">
        <div>
          <span className="landing-kicker"><span />{translateText('GET STARTED')}</span>
          <h2>{translateText('Ready to get started?')}</h2>
          <p>{translateText('Create a customer account or request access for your store.')}</p>
        </div>
        <div className="landing-final-actions">
          <Link to="/register" className="landing-primary-button">{translateText('Join as a customer')}<ArrowRight size={16} /></Link>
          <Link to="/shopkeeper-request" className="landing-footer-request">{translateText('Shopkeeper access request')}<ArrowUpRight size={16} /></Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-main">
          <Link to="/" className="landing-brand">
            <span className="landing-brand-icon"><Store size={18} /></span>
            <span>kirana<span>Go</span></span>
          </Link>
          <p>{translateText('The warmer, simpler way to connect local stores and everyday shoppers.')}</p>
        </div>
        <div className="landing-footer-links">
          <div><strong>{translateText('Explore')}</strong><a href="#why-kiranago">{translateText('Why kiranaGo')}</a><a href="#how-it-works">{translateText('How it works')}</a></div>
          <div><strong>{translateText('Get started')}</strong><Link to="/register">{translateText('Customer sign up')}</Link><Link to="/login">{translateText('Customer sign in')}</Link><Link to="/shopkeeper-request">{translateText('Shopkeeper request')}</Link></div>
        </div>
        <div className="landing-footer-bottom"><span>© {new Date().getFullYear()} kiranaGo</span><span>{translateText('Built for neighbourhood commerce.')}</span><Link to="/login">{translateText('Already a member? Sign in')} <ArrowRight size={14} /></Link></div>
      </footer>
    </main>
  );
}
