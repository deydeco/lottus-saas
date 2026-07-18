import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';

export default function Help() {
  const { t } = useTranslation();
  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="life-ring" /> {t("Help")}
        </h2>
      }
    >
      <Head title={t("Game results")} />
      <div>
        {/* Contenido de Preguntas Frecuentes (Help) va aquí */}
        <h1>Help</h1>
        <p>Aquí irá la sección de preguntas frecuentes.</p>
      </div>
    </AuthenticatedLayout>
  );
}
