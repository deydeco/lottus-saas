import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import History from "./History";

export default function Results() {
  const { t } = useTranslation();
  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="list-ol" /> {t("Game results")}
        </h2>
      }
      bgImage='banner_selva_right_animals'
    >
      <Head title={t("Game results")} />

      <div className="py-6">
        <div className="mx-auto max-w-screen-2xl sm:px-6 lg:px-8">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
            <div className="text-gray-900">
              <History />
            </div>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
