import React, { useState } from "react";
// Supongamos que tienes estas imágenes en tu carpeta src/assets
import { Link } from '@inertiajs/react';
import logo from './../../img/logo_lottus.png';
import stadiumBg from './../../img/landing/stadium_bg.png';
import { useTranslation } from "@/TranslationContext";
const LandingPage = ({ auth }) => {
  const { t, language } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  // Funciones de navegación para integrarlas con tus vistas existentes
  const handleRegisterClick = () => {
    // Redirigir a tu vista de login/registro (imagen_3.png)
    // Por ejemplo: window.location.href = '/login';
    alert('Redirigiendo a tu Login/Registro existente...');
  };

  const handleLoginClick = () => {
    // Redirigir a tu dashboard (imagen_4.png)
    // Por ejemplo: window.location.href = '/dashboard';
    alert('Redirigiendo a tu Dashboard existente...');
  };

  return (
    <div className="font-sans text-gray-100 bg-[#0A0D11]"> {/* Fondo oscuro base */}

      {/* --- HEADER (Basado en el modelo visual) --- */}
      <header className="fixed top-0 left-0 w-full h-24 z-50 flex items-center bg-[#0A0D11] border-b border-gray-800">
        {/* MENU RESPONSIVO */}
        <nav className="container mx-auto flex items-center justify-between p-4 relative">
          {/* Logo */}
          <div className="flex items-center z-20">
            <img src={logo} alt="Lottus Bets Logo" className="h-20 -mt-4 absolute" />
          </div>

          {/* Icono hamburguesa solo visible en móvil */}
          <div className="lg:hidden z-30">
            <button
              type="button"
              className="text-gray-100 focus:outline-none"
              onClick={() => setMenuOpen(prev => !prev)}
              aria-label="Abrir menú"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
              </svg>
            </button>
          </div>

          {/* Menú de navegación (desktop) */}
          <div className="hidden xl:flex items-center gap-6 text-lg">
            <a href="#deportes-live" className="hover:text-[#E3BF6B]">Deportes Live</a>
            <a href="#parley" className="hover:text-[#E3BF6B]">Parley</a>
            <a href="#little-animals" className="hover:text-[#E3BF6B]">Animalitos</a>
            <a href="#promotions" className="hover:text-[#E3BF6B]">Promociones</a>
            <a href="#about-us" className="hover:text-[#E3BF6B]">Sobre Nosotros</a>
          </div>

          {/* Botones (desktop) */}
          <div className="hidden xl:grid grid-cols-2 gap-4">
            {auth.user ? (
                  <Link
                    href={window.route('dashboard')}
                    className="rounded-md px-4 py-2 text-[18px] text-white ring-1 ring-transparent transition hover:text-[#D4A757] focus:outline-none focus-visible:ring-[#FF2D20]  dark:focus-visible:ring-white"
                  >
                    {t('Dashboard')}
                  </Link>
                ) : (
                  <>
                    <Link
                      href={window.route('login')}
                      className="px-4 py-2 bg-green-100 text-gray-900 font-semibold rounded hover:bg-[#c1ddc4] transition uppercase text-center"
                    >
                      Log in
                    </Link>
                    <Link
                      href={window.route('register')}
                      className="px-4 py-2 bg-[#E3BF6B] text-gray-900 font-semibold rounded hover:bg-[#D4A757] transition uppercase text-center"
                    >
                      Register now
                    </Link>
                  </>
                )}

          </div>

          {/* Menú móvil desplegable */}
          {/* Menú móvil desplegable inline */}
          {typeof menuOpen !== 'undefined' && menuOpen && (
            <div className="fixed inset-0 bg-black bg-opacity-80 flex flex-col z-40 xl:hidden transition-all duration-300">
              <button
                type="button"
                className="absolute top-6 right-6 text-3xl text-white focus:outline-none z-50"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
              >
                &times;
              </button>
              <nav className="flex flex-col items-center justify-center h-full gap-10">
                <a
                  href="#deportes-live"
                  className="text-white text-2xl font-semibold hover:text-[#E3BF6B] transition"
                  onClick={() => setMenuOpen(false)}
                >
                  Deportes Live
                </a>
                <a
                  href="#parley"
                  className="text-white text-2xl font-semibold hover:text-[#E3BF6B] transition"
                  onClick={() => setMenuOpen(false)}
                >
                  Parley
                </a>
                <a
                  href="#little-animals"
                  className="text-white text-2xl font-semibold hover:text-[#E3BF6B] transition"
                  onClick={() => setMenuOpen(false)}
                >
                  Animalitos
                </a>
                <a
                  href="#promotions"
                  className="text-white text-2xl font-semibold hover:text-[#E3BF6B] transition"
                  onClick={() => setMenuOpen(false)}
                >
                  Promociones
                </a>
                <a
                  href="#about-us"
                  className="text-white text-2xl font-semibold hover:text-[#E3BF6B] transition"
                  onClick={() => setMenuOpen(false)}
                >
                  Sobre Nosotros
                </a>
                {auth.user ? (
                  <Link
                    href={window.route('dashboard')}
                    className="rounded-md px-3 py-2 text-[24px] text-white font-bold ring-1 ring-transparent transition  focus:outline-none focus-visible:ring-[#FF2D20]  hover:text-[#D4A757] dark:focus-visible:ring-white"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      href={window.route('login')}
                      className="px-4 py-2 w-[180px] bg-green-100 text-gray-900 font-semibold rounded hover:bg-[#c1ddc4] transition uppercase text-center"
                    >
                      Log in
                    </Link>
                    <Link
                      href={window.route('register')}
                      className="px-4 py-2 w-[180px] bg-[#E3BF6B] text-gray-900 font-semibold rounded hover:bg-[#D4A757] transition uppercase text-center"
                    >
                      Register now
                    </Link>
                  </>
                )}

              </nav>
            </div>
          )}
        </nav>
      </header>

      {/* --- HERO SECTION (Basado en el modelo visual, con fondo de estadio) --- */}
      <section className="relative pt-24 pb-32 flex items-center justify-center">
        {/* Imagen de fondo del estadio (reemplazar por la tuya) */}
        <img src={stadiumBg} alt="Estadio de fútbol" className=" inset-0 w-full h-screen object-cover" />
        <div className="absolute inset-0 w-full h-full bg-cover bg-center opacity-60" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1518091043644-c1d445bcc9f2?q=80&w=2000)' }}></div>
        <div className="container w-full mx-auto px-4 py-12 absolute z-10 text-center flex flex-col items-center">
          <div className='absolute top-0 h-full w-[100%] lg:w-[100%] rounded-lg lg:rounded-full bg-black opacity-40 -z-10' style={{boxShadow: '-20px -10px 70px black'}}></div>
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight max-w-4xl" style={{ textShadow: '3px 4px 5px black' }}>
            LOTTUS BETS: EL LOTO <span className='text-[#E3BF6B]'>DE LA SUERTE</span> EN CADA APUESTA
          </h1>
          <p className="text-xl text-white-300 mb-10 max-w-3xl" style={{ textShadow: '3px 4px 5px black' }}>
            Apuesta en vivo con las mejores cuotas en miles de eventos deportivos y disfruta de los mejores juegos de casino. ¡Tu próxima victoria comienza aquí!
          </p>
          <Link
            href={window.route('register')}
            className="px-10 py-4 bg-[#E3BF6B] text-gray-900 font-bold text-lg rounded-full hover:bg-[#D4A757] transition shadow-lg"
          >

            COMIENZA A GANAR HOY

          </Link>
        </div>
      </section>

      {/* --- VENTAJAS ÚNICAS (Tarjetas basadas en el modelo) --- */}
      <section className="py-20 bg-gray-950">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-semibold mb-16 text-white">Nuestras Ventajas Únicas</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">

            {/* Tarjeta 1 */}
            <div className="bg-[#12161D] p-10 rounded-xl border border-gray-800 flex flex-col items-center text-center">
              <div className="mb-6">
                {/* <img src={sportsIcon} alt="Icono Deportes" className="h-16 w-16" /> */}
                <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center">🏆</div>
              </div>
              <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Mejores Cuotas en Deportes</h3>
              <p className="text-gray-400">Mejores cuotas en deportes en miles de eventos deportivos y disfruta de juegos de casino.</p>
            </div>

            {/* Tarjeta 2 */}
            <div className="bg-[#12161D] p-10 rounded-xl border border-gray-800 flex flex-col items-center text-center">
              <div className="mb-6">
                {/* <img src={paymentsIcon} alt="Icono Pagos" className="h-16 w-16" /> */}
                <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center">💳</div>
              </div>
              <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Pagos Rápidos y Seguros</h3>
              <p className="text-gray-400">Apuesta en vivo con mejores cuotas, pagos rápidos y seguros, disfruta de miles de juegos.</p>
            </div>

            {/* Tarjeta 3 */}
            <div className="bg-[#12161D] p-10 rounded-xl border border-gray-800 flex flex-col items-center text-center">
              <div className="mb-6">
                {/* <img src={supportIcon} alt="Icono Soporte" className="h-16 w-16" /> */}
                <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center">📞</div>
              </div>
              <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Atención 24/7 en Español</h3>
              <p className="text-gray-400">Atención 24/7 en Español y WhatsApp, respondemos a tus preguntas en español.</p>
            </div>

          </div>
        </div>
      </section>

      {/* DEPORTES EN VIVO */}
      <section id="deportes-live">
        <div className="container mx-auto px-4 text-center">
          DEPORTES EN VIVO
        </div>
        <div className="bg-[#12161D] p-10 rounded-xl border border-gray-800 flex flex-col items-center text-center transition hover:border-[#E3BF6B]/50">
          <div className="mb-6">
            <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center text-3xl">⚽</div>
          </div>
          <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Deportes en Vivo</h3>
          <p className="text-gray-400">
            La emoción del estadio en tiempo real. Cuotas actualizadas al segundo y la mayor cobertura de eventos mundiales.
          </p>
        </div>
      </section>

      {/* PARLEY */}
      <section id="parley">
        <div className="container mx-auto px-4 text-center">
          PARLEY
        </div>
        <div className="bg-[#12161D] p-10 rounded-xl border border-gray-800 flex flex-col items-center text-center transition hover:border-[#E3BF6B]/50">
        <div className="mb-6">
          <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center text-3xl">📈</div>
        </div>
          <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Parley</h3>
          <p className="text-gray-400">
            Combina, multiplica y gana. Crea tus propios tickets con los mejores logros para maximizar tus ganancias diarias.
          </p>
        </div>
      </section>

      {/* ANIMALITOS */}
      <section id="little-animals">
        <div className="container mx-auto px-4 text-center">
          ANIMALITOS
        </div>
        <div className="bg-[#12161D] p-10 rounded-xl border border-gray-800 flex flex-col items-center text-center transition hover:border-[#E3BF6B]/50">
          <div className="mb-6">
            <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center text-3xl">🐬</div>
          </div>
          <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Animalitos</h3>
          <p className="text-gray-400">
            Lotto Activo y La Granjita. Sorteos cada hora con pagos inmediatos y resultados verificados al instante.
          </p>
        </div>
      </section>

      {/* PROMOCIONES */}
      <section id="promotions">
        <div className="container mx-auto px-4 text-center">
          PROMOCIONES
        </div>
        <div className="bg-[#12161D] p-10 rounded-xl border border-[#E3BF6B]/30 flex flex-col items-center text-center transition hover:bg-[#1a1f29]">
          <div className="mb-6">
            <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center text-3xl">🎁</div>
          </div>
          <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Promociones</h3>
          <p className="text-gray-400">
            Duplicamos tu primer depósito. Disfruta de bonos exclusivos, sorteos semanales y cashback en tus jugadas.
          </p>
        </div>
      </section>

      {/* SOBRE NOSOTROS */}
      <section id="about-us">
        <div className="container mx-auto px-4 text-center">
          SOBRE NOSOTROS
        </div>
        <div className="bg-[#12161D] p-10 rounded-xl border border-gray-800 flex flex-col items-center text-center">
          <div className="mb-6">
            <div className="h-16 w-16 bg-[#E3BF6B] rounded-full flex items-center justify-center text-3xl">🤝</div>
          </div>
          <h3 className="text-2xl font-semibold mb-4 text-[#E3BF6B]">Sobre Nosotros</h3>
          <p className="text-gray-400">
            Seguridad y transparencia garantizada. Somos tu plataforma aliada con atención 24/7 y pagos 100% seguros.
          </p>
        </div>
      </section>

      {/* --- FOOTER SIMPLIFICADO --- */}
      <footer className="py-12 bg-[#0A0D11] border-t border-gray-800">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-100">&copy; 2025 LOTTUS BETS. Todos los derechos reservados.</p>
          <p className="text-sm text-gray-300 mt-2">Juego Responsable. +18</p>
          {/* Aquí podrías añadir un enlace a tu dashboard para probar */}
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;
