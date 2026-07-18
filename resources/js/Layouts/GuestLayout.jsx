import { Link } from '@inertiajs/react';
import { useTranslation } from '../../js/TranslationContext';
import LanguageDropdown from '../Components/LanguageDropdown';

export default function GuestLayout({ children }) {
  const { t, changeLanguage, language } = useTranslation();
  let loginPlays;
  let logo;

  try {
    loginPlays = new URL('../../img/login_plays.png', import.meta.url).href;
    logo = new URL('../../img/logo_lottus.png', import.meta.url).href;
  } catch (e) {
    loginPlays = '/img/login_plays.png';
    logo = '/img/logo_lottus.png';
  }

  return (
    <div className="flex container-login-page bg-img-lottus">
      {/* <div className="hidden lg:inline-flex !justify-center fixed right-[5%] -top-10 !z-0">
        <Link href="/" className='w-fit h-fit'>
          <img src={logo} className="w-[280px] h-[280px] drop-shadow-2xl shadow-blue-900" alt="logo Lottus" />
        </Link>
      </div> */}
      <div className='flex-auto justify-center items-center min-w-fit'>

        <LanguageDropdown
          className="absolute right-5 top-5 flex flex-col items-end z-10"
          changeLanguage={changeLanguage}
          classNameImg="bg-white rounded-full"
          classNameBtnMain="rounded-full bg-gray-50"
          language={language} />

        <div className='flex min-h-screen items-center justify-center relative'>
          <div className='absolute inset-0 -z-10 bg-img-degraded-lottus bg-no-repeat bg-cover bg-center lg:block ' />
          <div className='absolute inset-0 -z-10 bg-img-lottus bg-no-repeat bg-cover bg-center lg:hidden' />
          {children}
        </div>
      </div>
    </div >
  );
}
