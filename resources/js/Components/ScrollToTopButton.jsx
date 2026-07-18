import React, { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons";

function getMainScrollElement() {
  // Busca el primero con overflowY scroll/auto y con scrollTop > 0 o scrollHeight > clientHeight
  const scrollable = Array.from(document.querySelectorAll('*')).find(el => {
    const style = window.getComputedStyle(el);
    const overflow = style.overflowY;
    return (
      (overflow === 'auto' || overflow === 'scroll') &&
      (el.scrollTop > 0 || el.scrollHeight > el.clientHeight + 10) && // le sumo margen
      el !== document.body &&
      el !== document.documentElement
    );
  });
  // Preferimos el scroll container si existe (como en AuthenticatedLayout...)
  return scrollable || document.scrollingElement || document.documentElement;
}

// Scroll animado personalizado para que suba más suave (más lento que el 'smooth' nativo)
function animateScrollToTop(element, speed = 40) {
  if (!element) return;
  let currentScroll = element.scrollTop;
  let rafId = null;

  function step() {
    // Scroll proporcional más pequeño para suavidad (4% del remanente por frame)
    const nextScroll = currentScroll - currentScroll * 0.04;
    if (currentScroll > 1) {
      element.scrollTop = nextScroll;
      currentScroll = nextScroll;
      rafId = requestAnimationFrame(step);
    } else {
      element.scrollTop = 0;
      if (rafId) cancelAnimationFrame(rafId);
    }
  }

  step();
}

export default function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Detecta principal scrollContainer
      const scrollEl = getMainScrollElement();

      let scrollTop = 0;
      if (scrollEl) {
        scrollTop = scrollEl.scrollTop;
      } else if (typeof window.scrollY !== "undefined") {
        scrollTop = window.scrollY;
      } else if (document.documentElement && document.documentElement.scrollTop) {
        scrollTop = document.documentElement.scrollTop;
      } else if (document.body && document.body.scrollTop) {
        scrollTop = document.body.scrollTop;
      }

      // Para evitar falso positivo en height muy pequeño, usa clientHeight del scrollEl
      const height = scrollEl ? scrollEl.clientHeight : window.innerHeight;
      setVisible(scrollTop > height);
    };

    // Hay que escuchar eventos de scroll en todos los elementos porque puede no ser window
    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    window.addEventListener("resize", handleScroll);

    // Lanza inmediatamente la detección por si ya hay scroll
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  const isAnimating = useRef(false);

  const scrollToTop = () => {
    // Encuentra el scroll container actual compatible
    const scrollEl = getMainScrollElement();

    // Si ya hay una animación activa, no empezar otra
    if (isAnimating.current) return;
    isAnimating.current = true;

    // Prefiere animación personalizada lenta
    if (scrollEl) {
      animateScrollToTop(scrollEl);
      // Fallback clásico por si todo falla tras un rato
      setTimeout(() => {
        isAnimating.current = false;
        scrollEl.scrollTop = 0;
      }, 1200); // Duración máxima de animación
    } else {
      // Fallback a window con animacion propia
      let y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop;
      function winStep() {
        if (y > 1) {
          y = y - y * 0.04;
          window.scrollTo(0, y);
          requestAnimationFrame(winStep);
        } else {
          window.scrollTo(0, 0);
          isAnimating.current = false;
        }
      }
      winStep();
      setTimeout(() => {
        isAnimating.current = false;
        window.scrollTo(0, 0);
      }, 1200);
    }
  };

  if (!visible) return null;

  return (
    <button
      onClick={scrollToTop}
      title="Ir arriba"
      aria-label="Ir arriba"
      className="scroll-to-top-btn"
      style={{
        position: 'fixed',
        right: '1.5rem',
        bottom: '2rem',
        zIndex: 1000,
        backgroundColor: '#1e40af',
        color: '#fff',
        border: 'none',
        borderRadius: '9999px',
        width: '3rem',
        height: '3rem',
        boxShadow: '0 4px 16px rgba(0,0,0,0.20)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '1.5rem',
        cursor: 'pointer',
        transition: 'opacity 0.3s ease, background 0.3s ease',
        opacity: 0.4,
        // opacity será override por hover via CSS
      }}
    >
      <FontAwesomeIcon icon={faArrowUp} />
      <style>
        {`
          .scroll-to-top-btn:hover,
          .scroll-to-top-btn:focus-visible {
            opacity: 1 !important;
            background-color: #1e40af;
          }
        `}
      </style>
    </button>
  );
}
