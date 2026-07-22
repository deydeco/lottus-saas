import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Section from "@/Components/Section";
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getImage } from "@/Utils/GetImages";

export default function Dashboard() {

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
      <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4 p-4'>

        <Section classBody='!p-4 !rounded-[16px] !border-4 !border-blue-100'>
          <img src={getImage('lock')} />
        </Section>

      </div>

    </AuthenticatedLayout>
  );
}
