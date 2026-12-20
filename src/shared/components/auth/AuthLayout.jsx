import { ArrowUpRight, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import ThemeSwitcher from '@/shared/components/ThemeSwitcher';
import loginImage from '@/shared/assets/login.png';
import registerImage from '@/shared/assets/sign up.png';
import './AuthLayout.css';
import { translateText } from '@/shared/contexts/LanguageContext';

export default function AuthLayout({ children, page = 'login' }) {
  const isRegister = page === 'register';

  return (
    <main className="auth-page">
      <div className="auth-frame">
        <section className="auth-art-panel" aria-label={translateText("Welcome to kiranaGo")}>
          <Link to="/" className="auth-brand">
            <span className="auth-brand-mark"><Store size={20} /></span>
            <span>{translateText("kiranaGo")}</span>
          </Link>

          <div className="auth-art-copy">
            <span className="auth-art-eyebrow">{translateText("A BETTER DAY AT YOUR STORE")}</span>

            <img
              className="auth-art-image"
              src={isRegister ? registerImage : loginImage}
              alt={isRegister ? translateText("Shop owner preparing an order for delivery") : translateText("Delivery rider carrying a store order")}
            />
            <h1>{isRegister ? translateText("Your next chapter starts here.") : translateText("Welcome back to your store.")}</h1>

            <p>
              {isRegister
                ? translateText("Bring the everyday work of your business into one calm, easy place.")
                : translateText("Your billing, stock and customers are right where you left them.")}
            </p>
          </div>


          {/* <div className="auth-art-caption">
            <span>{translateText("Small steps. Stronger stores.")}</span>
            <span className="auth-art-caption-mark"><ArrowUpRight size={16} /></span>
          </div> */}
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-top">
            <Link to="/" className="auth-mobile-brand">
              <span className="auth-brand-mark"><Store size={18} /></span>
              <span>{translateText("kiranaGo")}</span>
            </Link>
            <ThemeSwitcher align="right" />
          </div>
          <div className="auth-form-content">
            {children}
          </div>
          <p className="auth-form-footer">{translateText("Simple tools for your everyday business.")}</p>
        </section>
      </div>
    </main>
  );
}
