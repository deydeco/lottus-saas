import React, { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import axios from 'axios';
import WalletDinamic from '@/Components/Wallet/WalletDinamic';
import LogoLottus from '@/Components/LogoLottus';
import Dropdown from '@/Components/Dropdown';
import NavLink from '@/Components/NavLink';
import ResponsiveNavLink from '@/Components/ResponsiveNavLink';
import Notification from '@/Components/Notifications/Notification';
import ImageUser from '@/Components/ImageUser';
import { useTranslation } from '../../js/TranslationContext';
import LanguageDropdown from '../Components/LanguageDropdown';
import OfficialRate from '@/Utils/OfficialRate';
import ScrollToTopButton from "@/Components/ScrollToTopButton";
import ModalCustom from "@/Components/ModalCustom";
import BoxManager from "@/Pages/Box/BoxManager";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getImage } from "@/Utils/GetImages";
export default function MenuDashboardCustom({ header, children, className = '', bgImage = '', sizeBgImage = 'auto 120px' }) {
  const { t, changeLanguage, language } = useTranslation();
  const [balance, setBalance] = useState([]);
  const [boxStatus, setBoxStatus] = useState('closed');
  const [boxStatusMenu, setBoxStatusMenu] = useState(false);
  const [openModalInfo, setOpenModalInfo] = useState(false);

  const user = usePage().props.auth.user;

  const fetchBalance = async () => {
    try {
      const apiUrl = '/wallet/get-balance';
      const response = await axios.get(apiUrl);
      setBalance(response.data.balance.toFixed(2));
    } catch (e) {
      console.error("Fallo al cargar los datos del saldo:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;

      setError(`Error al cargar el saldo. ${errorMessage}`);
    }
  };

  const box = async () => {
    const apiUrl = '/box/status';
    const response = await axios.get(apiUrl);
    const data = response.data;

    setBoxStatusMenu(data.is_open);
    setBoxStatus(data.is_open ? 'open' : 'closed');
  };

  const boxOpenModal = async () => {
    await box();
    setOpenModalInfo(true);
  };

  let CLEAR;
  const boxCloseModal = async () => {
    clearTimeout(CLEAR);
    await box();
    setOpenModalInfo(false);

    CLEAR = setTimeout(() => {
      if (!boxStatusMenu) {
        const lobbyNavBtn = document.querySelector('.lobby-nav-btn');
        if (lobbyNavBtn) {
          setTimeout(() => {
            lobbyNavBtn.click();
          }, 1000);
        }
      }
    }, 1000);
  };

  useEffect(() => {
    fetchBalance();
    box();
    // Escuchar el evento personalizado
    window.addEventListener('update-balance', fetchBalance);

    // Limpiar el evento al desmontar
    return () => window.removeEventListener('update-balance', fetchBalance);
  }, []);

  const [showingNavigationDropdown, setShowingNavigationDropdown] =
    useState(false);

  return (
    <div className={`h-dvh bg-gray-100 overflow-y-auto`}>
      <ModalCustom
        open={openModalInfo}
        titleModal=''
        iconTitle=''
        showBtnClose={true}
        maxWidth='4xl'
        maxHeight='h100'
        onClose={() => boxCloseModal()}
        dialogClassName=''
      >
        {
          !boxStatus.is_open && (
            <BoxManager status={boxStatus} />
          )
        }
      </ModalCustom>

      <nav className="border-b border-gray-100 bg-blue-950 z-50 fixed w-[100%] top-0">
        <div className="mx-auto max-w-8xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 justify-between">
            <div className="flex">
              <div className="flex shrink-0 items-center">
                <Link href="/">
                  {/* Logo visible en todas las pantallas */}
                  <LogoLottus className="ms-[-12px] h-16 inline-flex justify-center items-center w-auto fill-current text-blue-400" />
                </Link>


                <div className="block lg:hidden me-36 absolute right-[0px]">
                  <LanguageDropdown
                    className="pe-4"
                    classNameImg="h-[28px] w-[28px] bg-white rounded-[50%]"
                    classNameBtnMain="bg-transparent text-white"
                    position="absolute"
                    changeLanguage={changeLanguage}
                    language={language} />
                </div>
                <div className="block lg:hidden me-28 w-auto absolute right-[0px]">
                  <WalletDinamic
                    className="w-auto !h-6"
                    classTooltip="place-left"
                    value={`${balance}`}
                    onClick={() => fetchBalance()} />
                </div>
                <div className="block lg:hidden me-64 w-auto absolute right-[0px]">
                  <Notification className="" />
                </div>
                <div className="block lg:hidden me-14 absolute right-[0px]">
                  <div className='rounded-full bg-transparent w-8 h-8  mr-2 flex'>
                    <ImageUser />
                  </div>
                </div>
              </div>

              <div className="hidden space-x-8 lg:-my-px lg:ms-10 lg:flex ">

                {boxStatusMenu ? (
                  <NavLink
                    href={route('dashboard')}
                    active={route().current('dashboard')}
                    className="lobby-nav-btn"
                  >
                    {t("Lobby")}
                  </NavLink>
                ) : (
                  <NavLink
                    href={route('dashboard-lock')}
                    active={route().current('dashboard-lock')}
                    className="lobby-nav-btn"
                  >
                    {t("Lobby")}
                  </NavLink>
                )}

              <NavLink
                href={route('box')}
                active={route().current('box')}
                className="lobby-nav-btn"
              >
                {t("Box")}
              </NavLink>

                {/*
                  <NavLink
                    as="button"
                    type="button"
                    href="#"
                    onClick={(e) => {
                      e.preventDefault(); // evita recarga de vista
                      boxOpenModal();
                    }}
                  >
                    {t("Box")}
                  </NavLink>
                */}

                {/* {boxStatusMenu && (
                  <NavLink
                    href={route('monitor')}
                    active={route().current('monitor')}
                  >
                    {t("Monitor")}
                  </NavLink>
                )}

                {boxStatusMenu && (
                  <NavLink
                    href={route('manager/animals')}
                    active={route().current('manager/animals')}
                  >
                    {t("Manager Animals")}
                  </NavLink>
                )}

                {boxStatusMenu && (
                  <NavLink
                    href={route('tickets')}
                    active={route().current('tickets')}
                  >
                    {t("Tickets")}
                  </NavLink>
                )} */}


                {/* <NavLink
                    href={route('deposit')}
                    active={route().current('deposit')}
                  >
                    {t("Deposits")}
                  </NavLink>

                  <NavLink
                    href={route('withdrawal')}
                    active={route().current('withdrawal')}
                  >
                    {t("Withdrawals")}
                  </NavLink> */}

                {boxStatusMenu && (
                  <div className="relative group flex">
                    <NavLink
                      href={route('room')}
                      active={route().current('room')}
                      className="flex items-center gap-1"
                    >
                      {t("Little animals")}
                      <svg className="w-3 h-3 ml-1 opacity-80 group-hover:opacity-100" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M19 9l-7 7-7-7" />
                      </svg>
                    </NavLink>
                    <div className="absolute top-[60px] left-0 z-20 mt-1 min-w-[240px] bg-white border border-gray-200 rounded shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-150">
                      <ul className="py-1">
                        <li>
                          <NavLink
                            href={route('thegoldcombination')}
                            active={route().current('thegoldcombination')}
                            className={`block px-4 !py-3 w-full hover:bg-slate-50 hover:!text-gray-600 !border-b-0 !border-l-4 hover:border-gray-400 ${route().current('thegoldcombination')
                              && 'bg-blue-50 !text-indigo-600 font-semibold border-l-4 !border-b-0 !border-indigo-600'
                              }`}
                          >
                            <FontAwesomeIcon icon='shield-dog' className='me-2 text-2xl' />
                            {t("The gold combination")}
                          </NavLink>
                        </li>
                        <li>
                          <NavLink
                            href={route('results')}
                            active={route().current('results')}
                            className={`block px-4 !py-3 w-full hover:bg-slate-50 hover:!text-gray-600 !border-b-0 !border-l-4 hover:border-gray-400 ${route().current('results')
                              && 'bg-blue-50 !text-indigo-600 font-semibold border-l-4 !border-b-0 !border-indigo-600'
                              }`}
                          >
                            <FontAwesomeIcon icon='list-ol' className='me-2 text-2xl' />
                            {t("Game results")}
                          </NavLink>
                        </li>
                        <li>
                          <NavLink
                            href={route('manager/animals')}
                            active={route().current('manager/animals')}
                            className={`block px-4 !py-3 w-full hover:bg-slate-50 hover:!text-gray-600 !border-b-0 !border-l-4 hover:border-gray-400 ${route().current('manager/animals')
                              && 'bg-blue-50 !text-indigo-600 font-semibold border-l-4 !border-b-0 !border-indigo-600'
                              }`}

                          >
                            <FontAwesomeIcon icon='gears' className='me-2 text-2xl' />
                            {t("Manager Animals")}
                          </NavLink>
                        </li>
                        <li>
                          <NavLink
                            href={route('tickets')}
                            active={route().current('tickets')}
                            className={`block px-4 !py-3 w-full hover:bg-slate-50 hover:!text-gray-600 !border-b-0 !border-l-4 hover:border-gray-400 ${route().current('tickets')
                              && 'bg-blue-50 !text-indigo-600 font-semibold border-l-4 !border-b-0 !border-indigo-600'
                              }`}
                          >
                            <FontAwesomeIcon icon='ticket' className='me-2 text-2xl' />
                            {t("Tickets management")}
                          </NavLink>
                        </li>
                        <li>
                          <NavLink
                            href={route('plays')}
                            active={route().current('plays')}
                            className={`block px-4 !py-3 w-full hover:bg-slate-50 hover:!text-gray-600 !border-b-0 !border-l-4 hover:border-gray-400 ${route().current('plays')
                              && 'bg-blue-50 !text-indigo-600 font-semibold border-l-4 !border-b-0 !border-indigo-600'
                              }`}
                          >
                            <FontAwesomeIcon icon='history' className='me-2 text-2xl' />
                            {t("Plays")}
                          </NavLink>
                        </li>
                      </ul>
                    </div>
                  </div>

                )}

                {boxStatusMenu && (
                  <div className="relative group flex">
                    <NavLink
                      href={route('triples')}
                      active={route().current('triples')}
                      className="flex items-center gap-1"
                    >
                      {t("Triples")}
                      <svg className="w-3 h-3 ml-1 opacity-80 group-hover:opacity-100" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M19 9l-7 7-7-7" />
                      </svg>
                    </NavLink>
                    <div className="absolute top-[60px] left-0 z-20 mt-1 min-w-[240px] bg-white border border-gray-200 rounded shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-150">
                      <ul className="py-1">
                        <li>
                          <NavLink
                            href={route('triples-dashboard')}
                            active={route().current('triples-dashboard')}
                            className={`block px-4 !py-3 w-full hover:bg-slate-50 hover:!text-gray-600 !border-b-0 !border-l-4 hover:border-gray-400 ${route().current('triples-dashboard')
                              && 'bg-blue-50 !text-indigo-600 font-semibold border-l-4 !border-b-0 !border-indigo-600'
                              }`}
                          >
                            <FontAwesomeIcon icon='ticket' className='me-2 text-2xl' />
                            {t("Triple management")}
                          </NavLink>
                        </li>
                        <li>
                          <NavLink
                            href={route('triples-results')}
                            active={route().current('triples-results')}
                            className={`block px-4 !py-3 w-full hover:bg-slate-50 hover:!text-gray-600 !border-b-0 !border-l-4 hover:border-gray-400 ${route().current('triples-results')
                              && 'bg-blue-50 !text-indigo-600 font-semibold border-l-4 !border-b-0 !border-indigo-600'
                              }`}
                          >
                            <FontAwesomeIcon icon='bar-chart' className='me-2 text-2xl' />
                            {t("Triples results")}
                          </NavLink>
                        </li>
                      </ul>
                    </div>
                  </div>

                )}

                <div className='flex !justify-center !items-center'>
                  <LanguageDropdown
                    className="pe-4"
                    classNameImg="h-[28px] w-[28px] bg-white rounded-[50%]"
                    classNameBtnMain="bg-transparent text-white"
                    position="absolute"
                    changeLanguage={changeLanguage}
                    language={language} />
                  {/* <WalletDinamic
                    className="w-auto !h-6"
                    value={`${balance}`}
                    onClick={() => fetchBalance()} /> */}
                  <Notification className="" />
                </div>
              </div>
            </div>

            {/* Dropdown de Usuario de Escritorio: visible en LG y superiores (hidden hasta lg) */}
            <div className="hidden lg:ms-6 lg:flex lg:items-center">
              <span className='text-gray-500'>|</span>
              <div className="relative ms-3">
                <Dropdown>
                  <Dropdown.Trigger>
                    <span className="inline-flex rounded-md">
                      <button
                        type="button"
                        className="inline-flex items-center rounded-md border border-transparent bg-transparent px-3 py-2 text-sm text-white font-medium leading-4 transition duration-150 ease-in-out hover:text-gray-300 focus:outline-none"
                      >
                        <div className='rounded-full bg-transparent  min-w-[32px] min-h-[32px] mr-2 flex'>
                          <ImageUser className="w-[32px] h-[32px] hover:scale-150" />
                        </div>
                        { user.name}

                        <svg
                          className="-me-0.5 ms-2 h-4 w-4"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </span>
                  </Dropdown.Trigger>

                  <Dropdown.Content>
                    <ResponsiveNavLink
                      href={route('profile.edit')}
                      className='text-blue-800'
                      active={route().current('profile.edit')}
                    >
                      {t("Profile")}
                    </ResponsiveNavLink>

                    <ResponsiveNavLink
                      href={route('image-user')}
                      className='text-blue-800'
                      active={route().current('image-user')}
                    >
                      {t("Profile picture")}
                    </ResponsiveNavLink>

                    <ResponsiveNavLink
                      href={route('notifications')}
                      active={route().current('notifications')}
                    >
                      {t("Notifications")}
                    </ResponsiveNavLink>

                    <ResponsiveNavLink
                      href={route('operators-manager')}
                      active={route().current('operators-manager')}
                    >
                      {t("Operator management")}
                    </ResponsiveNavLink>

                    <ResponsiveNavLink
                      href={route('configuration')}
                      active={route().current('configuration')}
                    >
                      {t("Ticket customization")}
                    </ResponsiveNavLink>

                    <ResponsiveNavLink
                      href={route('faq')}
                      active={route().current('faq')}
                    >
                      {t("FAQ")}
                    </ResponsiveNavLink>

                    {/*<ResponsiveNavLink
                      href={route('box-simulator')}
                      active={route().current('box-simulator')}
                    >
                      {t("Box simulator")}
                    </ResponsiveNavLink>*/}

                    {/* <ResponsiveNavLink
                      href={route('help')}
                      active={route().current('help')}
                    >
                      {t("Help")}
                    </ResponsiveNavLink> */}

                    <ResponsiveNavLink
                      href={route('logout')}
                      method="post"
                      as="button"
                      className=' text-blue-800'
                    >
                      {t("Logout")}
                    </ResponsiveNavLink>
                  </Dropdown.Content>
                </Dropdown>
              </div>
            </div>

            {/* Botón de Hamburguesa (Menú Móvil): visible en LG e inferiores */}
            <div className="-me-2 flex items-center lg:hidden ">
              <button
                onClick={() =>
                  setShowingNavigationDropdown(
                    (previousState) => !previousState
                  )
                }
                className="inline-flex items-center justify-center rounded-md p-2 text-gray-400 transition duration-150 ease-in-out hover:bg-gray-100 hover:text-gray-500 focus:bg-gray-100 focus:text-gray-500 focus:outline-none"
              >
                <svg
                  className="h-6 w-6"
                  stroke="currentColor"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    className={
                      !showingNavigationDropdown
                        ? 'inline-flex'
                        : 'hidden'
                    }
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                  <path
                    className={
                      showingNavigationDropdown
                        ? 'inline-flex'
                        : 'hidden'
                    }
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Contenido del Menú Móvil: visible en LG e inferiores */}
        <div
          className={
            (showingNavigationDropdown ? 'block overflow-y-auto h-[80dvh]' : 'hidden') +
            ' lg:hidden' // Aquí se aplica el cambio: se oculta sólo en LG y superiores.
          }
        >
          <div className="space-y-1 pb-3 pt-2 bg-white">
            {/* Asegúrate de incluir todos los enlaces aquí para la navegación móvil */}
            <ResponsiveNavLink
              href={route('dashboard')}
              active={route().current('dashboard')}
            >
              {t("Lobby")}
            </ResponsiveNavLink>

            <ResponsiveNavLink
              href={route('tickets')}
              active={route().current('tickets')}
            >
              {t("Tickets")}
            </ResponsiveNavLink>

            {/* <ResponsiveNavLink
              href={route('deposit')}
              active={route().current('deposit')}
            >
              {t("Deposits")}
            </ResponsiveNavLink>

            <ResponsiveNavLink
              href={route('withdrawal')}
              active={route().current('withdrawal')}
            >
              {t("Withdrawals")}
            </ResponsiveNavLink> */}

            <ResponsiveNavLink
              href={route('room')}
              active={route().current('room')}
            >
              {t("Game room")}
            </ResponsiveNavLink>

            {/*<ResponsiveNavLink
              href={route('parlay')}
              active={route().current('parlay')}
            >
              {t("Parlay")}
            </ResponsiveNavLink> */}

            <ResponsiveNavLink
              href={route('results')}
              active={route().current('results')}
            >
              {t("Game results")}
            </ResponsiveNavLink>

            <ResponsiveNavLink
              href={route('plays')}
              active={route().current('plays')}
            >
              {t("Plays")}
            </ResponsiveNavLink>

            {/* <ResponsiveNavLink
              href={route('notebook')}
              active={route().current('notebook')}
            >
              {t("Notebook")}
            </ResponsiveNavLink> */}

            {/*<ResponsiveNavLink
              href={route('alarms')}
              active={route().current('alarms')}
            >
              {t("My alarms")}
            </ResponsiveNavLink>*/}

            <ResponsiveNavLink
              href={route('notifications')}
              active={route().current('notifications')}
            >
              {t("My notifications")}
            </ResponsiveNavLink>

            <ResponsiveNavLink
              href={route('faq')}
              active={route().current('faq')}
            >
              {t("FAQ")}
            </ResponsiveNavLink>

            {/* <ResponsiveNavLink
              href={route('help')}
              active={route().current('help')}
            >
              {t("Help")}
            </ResponsiveNavLink> */}
          </div>

          <div className="border-t border-gray-200 pb-1 pt-4 bg-white">
            <div className="px-4 ">
              <div className="text-base font-medium text-gray-800">
                {user.name}
              </div>
              <div className="text-sm font-medium text-gray-500">
                {user.email}
              </div>
            </div>

            <div className="mt-3 space-y-1">
              <ResponsiveNavLink href={route('profile.edit')} className=' text-blue-800' active={route().current('profile.edit')}>
                {t("Profile")}
              </ResponsiveNavLink>
              <ResponsiveNavLink href={route('image-user')} className=' text-blue-800' active={route().current('image-user')}>
                {t("Profile picture")}
              </ResponsiveNavLink>
              <ResponsiveNavLink
                method="post"
                href={route('logout')}
                as="button"
                className=' text-red-600'
              >
                {t("Logout")}
              </ResponsiveNavLink>
            </div>
          </div>
        </div>
      </nav >

      {header && (

        <header
          className={`bg-white shadow ${className}`}
          // bgImage prop removed per warning, DO NOT pass this prop to DOM element
          style={
            bgImage !== ''
              ? {
                backgroundImage: `url(${getImage(bgImage)})`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right center',
                backgroundSize: sizeBgImage,
                backgroundPositionY: '6px',
                // Para aplicar opacidad solo a la imagen de fondo, se usa background-blend-mode con un color semitransparente superpuesto:
                backgroundColor: 'rgba(255,255,255,0.6)'
              }
              : undefined
          }

        >


          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 mt-[34px]">
            <OfficialRate />
            {header}
          </div>
        </header>
      )}

      <main>{children}</main>
      <ScrollToTopButton />
    </div >
  );
}
