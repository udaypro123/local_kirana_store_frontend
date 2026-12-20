import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, Phone, Send, Store, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import ThemeSwitcher from '@/shared/components/ThemeSwitcher';
import api from '@/shared/api/axios';
import { translateText } from '@/shared/contexts/LanguageContext';
import './ShopkeeperRequest.css';

const initialForm = {
  name: '',
  phone: '',
  shopName: '',
  city: '',
  businessCategory: '',
  message: ''
};

export default function ShopkeeperRequest() {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/shopkeeper-requests', form);
      setSubmitted(true);
      setForm(initialForm);
    } catch (error) {
      toast.error(error.response?.data?.message || translateText('We could not send your request. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="shopkeeper-request-page">
      <header className="shopkeeper-request-nav">
        <Link to="/" className="shopkeeper-request-brand">
          <span><Store size={19} /></span>
          <strong>kirana<span>Go</span></strong>
        </Link>
        <div className="shopkeeper-request-nav-actions">
          <ThemeSwitcher />
          <Link to="/login">{translateText('Sign in')}</Link>
        </div>
      </header>

      <section className="shopkeeper-request-shell">
        <div className="shopkeeper-request-story">
          <Link to="/" className="shopkeeper-request-back"><ArrowLeft size={15} />{translateText('Back to kiranaGo')}</Link>
          <span className="shopkeeper-request-kicker"><span />{translateText('FOR LOCAL SHOPKEEPERS')}</span>
          <h1>{translateText('Your store has a story. Let us help it grow.')}</h1>
          <p>{translateText('Tell us a little about your shop. Our team will review your request and help you get access to the tools made for your everyday business.')}</p>

          <div className="shopkeeper-request-points">
            <div><span><Store size={17} /></span><p><strong>{translateText('A better day at your store')}</strong>{translateText('Bring billing, stock, customers and khata into one place.')}</p></div>
            <div><span><MapPin size={17} /></span><p><strong>{translateText('Stay discoverable locally')}</strong>{translateText('Help nearby customers find and connect with your shop.')}</p></div>
            <div><span><CheckCircle2 size={17} /></span><p><strong>{translateText('Human review, real support')}</strong>{translateText('We will contact you after reviewing your request.')}</p></div>
          </div>
        </div>

        <div className="shopkeeper-request-card">
          {submitted ? (
            <div className="shopkeeper-request-success">
              <span><CheckCircle2 size={30} /></span>
              <h2>{translateText('Request received.')}</h2>
              <p>{translateText('Thank you for reaching out. Our team will review your shop details and contact you soon.')}</p>
              <div><Link to="/" className="shopkeeper-request-button">{translateText('Back to home')}<ArrowRight size={16} /></Link><Link to="/login" className="shopkeeper-request-text-link">{translateText('Already have access? Sign in')}</Link></div>
            </div>
          ) : (
            <>
              <div className="shopkeeper-request-card-heading">
                <span className="shopkeeper-request-card-icon"><Send size={18} /></span>
                <div><span className="shopkeeper-request-card-overline">{translateText('ACCESS REQUEST')}</span><h2>{translateText('Tell us about your shop')}</h2></div>
              </div>

              <form onSubmit={handleSubmit} className="shopkeeper-request-form">
                <label><span>{translateText('Your name')}</span><div><UserRound size={15} /><input value={form.name} onChange={(event) => update('name', event.target.value)} placeholder={translateText('Enter your full name')} required /></div></label>
                <label><span>{translateText('Phone number')}</span><div><Phone size={15} /><input value={form.phone} onChange={(event) => update('phone', event.target.value.replace(/\D/g, '').slice(0, 10))} placeholder={translateText('10-digit mobile number')} inputMode="numeric" required /></div></label>
                <label><span>{translateText('Shop name')}</span><div><Store size={15} /><input value={form.shopName} onChange={(event) => update('shopName', event.target.value)} placeholder={translateText('What is your store called?')} required /></div></label>
                <label><span>{translateText('City')}</span><div><MapPin size={15} /><input value={form.city} onChange={(event) => update('city', event.target.value)} placeholder={translateText('Where is your store?')} required /></div></label>
                <label className="shopkeeper-request-wide"><span>{translateText('What do you sell?')} <small>{translateText('Optional')}</small></span><div><input value={form.businessCategory} onChange={(event) => update('businessCategory', event.target.value)} placeholder={translateText('Grocery, pharmacy, stationery...')} /></div></label>
                <label className="shopkeeper-request-wide"><span>{translateText('Anything we should know?')} <small>{translateText('Optional')}</small></span><textarea value={form.message} onChange={(event) => update('message', event.target.value)} placeholder={translateText('Tell us what you need help with')} rows="3" /></label>
                <button type="submit" className="shopkeeper-request-button shopkeeper-request-wide" disabled={submitting}>{submitting ? translateText('Sending request...') : translateText('Send access request')}<ArrowRight size={16} /></button>
              </form>
              <p className="shopkeeper-request-note">{translateText('We only use these details to review your request and contact you about kiranaGo access.')}</p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
