import React from 'react';
import PropTypes from 'prop-types';

export default function SocialButton({
  className = '',
  classImage = '',
  classChildren = '',
  disabled = false,
  children,
  image,
  ...props
}) {
  let google, microsoft, facebook;
  try {
    google = new URL('../../img/google.png', import.meta.url).href;
    microsoft = new URL('../../img/microsoft.png', import.meta.url).href;
    facebook = new URL('../../img/facebook.png', import.meta.url).href;
  } catch {
    google = '/img/google.png';
    microsoft = '/img/microsoft.png';
    facebook = '/img/facebook.png';
  }

  const finalClassImage = `bg-white rounded-[4px] border-[1px] border-yellow-500 ${classImage}`;
  const finalClassChildren = `flex-grow w-full text-center ${classChildren}`;
  let imageUrl = '';
  if (image === 'google') imageUrl = google;
  else if (image === 'microsoft') imageUrl = microsoft;
  else if (image === 'facebook') imageUrl = facebook;

  return (
    <button
      {...props}
      className={
        `flex items-center justify-center hover:opacity-90 rounded-md border border-transparent bg-gray-800 px-4 py-2 text-xs font-semibold tracking-widest text-white transition duration-150 ease-in-out hover:bg-gray-700 focus:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 active:bg-gray-900${disabled ? ' opacity-25' : ''} ${className}`
      }
      disabled={disabled}
    >
      {imageUrl && (
        <div className={finalClassImage}>
          <img src={imageUrl} className="w-5 p-[2px]" alt={`${image} logo`} />
        </div>
      )}
      <div className={finalClassChildren}>{children}</div>
    </button>
  );
}

SocialButton.propTypes = {
  className: PropTypes.string,
  classImage: PropTypes.string,
  classChildren: PropTypes.string,
  disabled: PropTypes.bool,
  children: PropTypes.node,
  image: PropTypes.oneOf(['google', 'microsoft', 'facebook']),
};
