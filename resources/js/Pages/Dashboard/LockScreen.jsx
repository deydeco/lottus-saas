import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Section from "@/Components/Section";
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getImage } from "@/Utils/GetImages";
import { useTranslation } from "@/TranslationContext";

export default function Dashboard() {
  const { t} = useTranslation();
  return (
    <AuthenticatedLayout
      header={
        <div>
          <h2 className="text-xl font-semibold leading-tight text-gray-800">
            <FontAwesomeIcon icon="couch" /> {t("Lobby")}
          </h2>
        </div>
      }
    >
      <Head title={t("Dashboard")} />
      <div className='mt-4 p-4'>

        <div
          className="fixed inset-0 w-screen h-screen flex items-center justify-center z-20 bg-white"
          style={{ overflow: "hidden" }}
        >
          <img
            src={getImage('lock')}
            className="w-full h-full object-cover object-center"
            style={{ pointerEvents: 'none' }}
            alt="Lock Screen"
          />
        </div>


      </div>

    </AuthenticatedLayout>
  );
}
