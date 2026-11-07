import React, { useState, useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import axios from 'axios';
import MenuDashboardOperator from './MenuDashboardOperator';
import MenuDashboardCustom from './MenuDashboardCustom';

import ScrollToTopButton from "@/Components/ScrollToTopButton";

export default function AuthenticatedLayout({ header, children, className = '', bgImage = '', sizeBgImage = 'auto 120px',}) {

  const [dataOperator, setDataOperator] = useState({});

  const user = usePage().props.auth.user;
  const fetchShareOperator = async () => {
    const apiUrl = '/share';
    const response = await axios.get(apiUrl);
    setDataOperator(response.data.auth.operator);
  };
  useEffect(()=>{
    fetchShareOperator();
  }, []);

  return (
    <div className={`h-dvh bg-gray-100 overflow-y-auto`}>
      {dataOperator != null ? (
        <div>
          <MenuDashboardOperator header={ header} children={ children} sizeBgImage = 'auto 120px' operator={dataOperator} />
        </div>
      )
      : (
        <div>
            <MenuDashboardCustom header={ header} children={ children} sizeBgImage = 'auto 120px' />
        </div>
      )}
      <ScrollToTopButton />
    </div >
  );
}
