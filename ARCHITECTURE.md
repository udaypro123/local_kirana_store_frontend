# Frontend architecture

The app uses a feature-first structure rather than forcing a server-style MVC
framework onto React. Pages/components are the view layer, feature services
encapsulate API/data access, and hooks or contexts coordinate UI state and
actions.

```text
src/
  app/                  App composition, route configuration, access guards
  features/
    admin/              Platform administration screens, navigation, services
    auth/               Login/registration screens and auth service
    business/           Shop-owner and staff workflows
    customer/           Customer workflows
    marketplace/        Public shop discovery and shop details
    supplier/           Supplier account experience
  shared/
    api/                Configured HTTP client
    assets/             Shared static assets
    components/         Reusable UI and application shell
    contexts/           Cross-feature session, language, and theme state
    i18n/               Shared translations
    styles/             Global styles
    utils/              Cross-feature helpers
```

Keep feature-specific routes, navigation, services, and UI inside that feature.
Put only genuinely reusable UI or infrastructure in `shared`. Route guards
improve navigation and user experience; backend authorization remains the
security boundary.

Imports use the `@/` alias for `src`, avoiding fragile relative paths as feature
folders grow.
