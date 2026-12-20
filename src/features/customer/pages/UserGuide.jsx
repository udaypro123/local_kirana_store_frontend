import { BookOpen, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage } from '@/shared/contexts/LanguageContext';

const CUSTOMER_STEPS = [
  'customer_guide_step_1',
  'customer_guide_step_2',
  'customer_guide_step_3',
  'customer_guide_step_4'
];

const SHOPKEEPER_STEPS = [
  'shopkeeper_guide_step_1',
  'shopkeeper_guide_step_2',
  'shopkeeper_guide_step_3',
  'shopkeeper_guide_step_4',
  'shopkeeper_guide_step_5'
];

export default function UserGuide() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const isCustomer = user?.role === 'customer';
  const steps = isCustomer ? CUSTOMER_STEPS : SHOPKEEPER_STEPS;

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <BookOpen className="h-6 w-6" />
          {t('user_guide_title')}
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">{t('user_guide_intro')}</p>
      </header>

      <section className="card space-y-4 border-2 border-primary-200 dark:border-primary-800">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <MapPin className="h-5 w-5 text-primary-600" />
          {t('location_guide_title')}
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {t(isCustomer ? 'customer_location_guide' : 'shopkeeper_location_guide')}
        </p>
        <ol className="list-inside list-decimal space-y-2 text-sm">
          <li>{t('location_guide_step_1')}</li>
          <li>{t('location_guide_step_2')}</li>
          <li>{t('location_guide_step_3')}</li>
        </ol>
        <Link to="/settings" className="btn-primary inline-flex">
          {t('location_open_settings')}
        </Link>
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">
          {t(isCustomer ? 'customer_guide_title' : 'shopkeeper_guide_title')}
        </h2>
        <ol className="list-inside list-decimal space-y-3 text-sm text-gray-700 dark:text-gray-200">
          {steps.map((key) => <li key={key}>{t(key)}</li>)}
        </ol>
      </section>
    </article>
  );
}
