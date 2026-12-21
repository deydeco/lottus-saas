import MenuDashboardOperator from './MenuDashboardOperator';
import MenuDashboardCustom from './MenuDashboardCustom';
import ScrollToTopButton from "@/Components/ScrollToTopButton";
import { usePage } from '@inertiajs/react';

export default function AuthenticatedLayout({ header, children, className = '', bgImage = '', sizeBgImage = 'auto 120px',}) {

  const user = usePage().props.auth;

  return (
    <div className={`h-dvh bg-gray-100 overflow-y-auto`}>
      {/* Opcional: puedes manejar un estado de carga si dataOperator es null al principio */}
      {user.operator && Object.keys(user.operator).length > 0 ? (
        <div>
          <MenuDashboardOperator header={header} children={children} sizeBgImage='auto 120px' operator={user.operator} />
        </div>
      ) : (
        <div>
            <MenuDashboardCustom header={header} children={children} sizeBgImage='auto 120px' />
        </div>
      )}
      <ScrollToTopButton />
    </div>
  );
}
