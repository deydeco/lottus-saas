import '../css/app.css';
import './bootstrap';
import './fontawesome';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { ToastProvider } from '@/Components/ToastSystem/ToastContext';
import { TranslationProvider } from './TranslationContext';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createInertiaApp({
  title: (title) => `${title} - ${appName}`,
  resolve: (name) =>
    resolvePageComponent(
      `./Pages/${name}.jsx`,
      import.meta.glob('./Pages/**/*.jsx'),
    ),
  setup({ el, App, props }) {
    const root = createRoot(el);

    // root.render(<App {...props} />); //anterior
    root.render(
      <TranslationProvider>
        <ToastProvider>
          <App {...props} />
        </ToastProvider>
      </TranslationProvider>
    );
  },
  progress: {
    color: 'white',
  },
});
