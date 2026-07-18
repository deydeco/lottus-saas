import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Section from "@/Components/Section";
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../TranslationContext';

export default function Dashboard() {
  const { t } = useTranslation();
  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="couch" /> {t("Lobby")}
        </h2>
      }
    >
      <Head title={t("Dashboard")} />
      <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8 p-4'>

        <div className='lg:col-span-7'>
          <Section title={t("My last plays")} classTitle="bg-blue-200 !text-blue-800">
            <div className='h-[64vh] lg:h-[64.3vh] bg-blue-50 overflow-auto'>
              <p className='h-[100vh]'>{t("Only content")}</p>
            </div>
          </Section>
        </div>

        <div className='lg:col-span-5'>

          <Section className='mb-6' title={t("My sports data")} classTitle="bg-violet-200 !text-violet-800">
            <div className='h-[64vh] lg:h-[26.5vh] bg-violet-50 overflow-auto'>
              <p className='h-[100dvh]'>{t("Only content")}</p>
            </div>
          </Section>

          <Section title={t("Results")} classTitle="bg-green-200 !text-green-800">
            <div className='h-[64vh] lg:h-[26.5vh] bg-green-50 overflow-auto'>
              <p className='h-[100vh]'>{t("Only content")}</p>
            </div>
          </Section>

        </div>
      </div>

    </AuthenticatedLayout>
  );
}
