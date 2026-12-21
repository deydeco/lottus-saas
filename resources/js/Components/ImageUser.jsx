import React, { useState, useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import PropTypes from 'prop-types';

const defaultUrl = (() => {
  try {
    return new URL('../../img/user-default-light.svg', import.meta.url).href;
  } catch {
    return '../../img/user-default-light.svg';
  }
})();

async function resolveImgState(user, operator = null) {
  if (operator != null) {
    return { src: defaultUrl, className: '' };
  }
  if (!user?.id) return { src: defaultUrl, className: '' };
  try {
    let urlImage = `../../img/users/user-min/${user.id}.jpg?t=${Date.now()}`;
    const userImageUrl = new URL(
      urlImage,
      import.meta.url
    ).href;
    const loaded = await new Promise((resolve) => {
      const img = new window.Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = userImageUrl;
    });
    return loaded
      ? { src: userImageUrl, className: 'rounded-full border-[1px] bg-blue-100 p-[3px]' }
      : { src: defaultUrl, className: '' };
  } catch {
    return { src: defaultUrl, className: '' };
  }
}

export default function ImageUser({ className = '', operator = null }) {
  // 1. LLAMAMOS AL HOOK DE FORMA INCONDICIONAL PRIMERO
  const { auth } = usePage().props;

  // 2. LUEGO RESOLVEMOS EL USUARIO USANDO EL VALOR OBTENIDO
  const user = operator != null ? operator : auth?.user;

  const [imgState, setImgState] = useState({ src: '', className: '' });

  useEffect(() => {
    let cancelled = false;
    resolveImgState(user, operator).then((result) => {
      if (!cancelled) setImgState(result);
    });
    return () => { cancelled = true; };
  }, [user, operator]); // Añadido operator por seguridad en las dependencias

  return (
    <img src={imgState.src} className={`${imgState.className} ${className}`} alt="User" />
  );
}

ImageUser.propTypes = {
  className: PropTypes.string,
  operator: PropTypes.object,
};
