import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';

export default function FAQ() {
  const { t } = useTranslation();
  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="circle-question" /> {t("FAQ")}
        </h2>
      }
    >
      <Head title={t("Game results")} />
      <div>
        {/* Contenido de Preguntas Frecuentes (FAQ) va aquí */}
        <h1>FAQ</h1>
        <p>Aquí irá la sección de preguntas frecuentes.</p>
      </div>
    </AuthenticatedLayout>
  );
}
