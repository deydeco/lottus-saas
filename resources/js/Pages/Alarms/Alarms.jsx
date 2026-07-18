import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';

export default function Alarms() {
  const { t } = useTranslation();
  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="alarm-clock" /> {t("My alarms")}
        </h2>
      }
    >
      <Head title={t("My alarms")} />

      <div className="py-12">
        <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
            <div className="p-6 text-gray-900">
              {t("My alarms")}
            </div>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
