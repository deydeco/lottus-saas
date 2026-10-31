// Carga de forma sincrónica las URLs de todas las imágenes dentro de src/resources/img
const images = import.meta.glob('/resources/img/*/*.{png,jpg,jpeg,svg,webp}', {
  eager: true,
  import: 'default'
});
const imagesRoot = import.meta.glob('/resources/img/*.{png,jpg,jpeg,svg,webp}', {
  eager: true,
  import: 'default'
});

/**
 * Obtiene la ruta absoluta procesada de la imagen.
 * @param {number|string} image - Número o nombre del animalito (ej: 1, 01, "05")
 * @param {string} folder - Nombre de la carpeta de la lotería (ej: "loteria1")
 * @param {string} extension - Extensión de la imagen (por defecto "png")
 * @returns {string|null} URL lista para usar en <img src="..." />
 */
export const getImage = (image, folder = '', extension = 'png') => {
  // Construir la ruta relativa de la imagen
  let relativePath = '';
  if (folder !== '') {
    relativePath = `/resources/img/${folder}/${image}.${extension}`;
    return images[relativePath] || imagesRoot['/resources/img/logo_lottus.png'];
  } else {
    relativePath = `/resources/img/${image}.${extension}`;
    return imagesRoot[relativePath] || imagesRoot['/resources/img/logo_lottus.png'];
  }
};

export const getImageExists = (image, folder = '', extension = 'png') => {
  // Construir la ruta relativa de la imagen
  let relativePath = '';
  if (folder !== '') {
    relativePath = `/resources/img/${folder}/${image}.${extension}`;
    return images[relativePath] || null;
  } else {
    relativePath = `/resources/img/${image}.${extension}`;
    return imagesRoot[relativePath] || null;
  }
};

export const getFile = (file, folder = '', extension = 'txt') => {
  if (extension === 'txt') {
    // Si ya trae la palabra '_header', la respetamos; si no, se la agregamos dinámicamente
    const fileName = String(file).includes('_header') ? file : `${file}_header`;
    return folder !== ''
      ? `/storage/${folder}/${fileName}.${extension}`
      : `/storage/${fileName}.${extension}`;
  }

  return folder !== ''
    ? `/storage/${folder}/${file}.${extension}`
    : `/storage/${file}.${extension}`;
};

/**
 * Obtiene y codifica los bytes del archivo de texto del header para ESC/POS.
 * @param {number|string} user_id
 * @returns {Promise<Uint8Array>} Bytes formateados para la impresora
 */
export const getHeaderTxt = async (url) => {

  const encoder = new TextEncoder();
  let headerBytes = new Uint8Array(0);

  try {
    const headerPath = url;
    if (headerPath) {
      const headerResponse = await fetch(headerPath); // <-- Faltaba await

      if (headerResponse.ok) {
        const headerTextContent = await headerResponse.text(); // <-- Faltaba await

        if (headerTextContent && headerTextContent.trim()) {
          // Alineación centrada (\x1B\x61\x01) y saltos de línea para separarlo del cuerpo
          const centerAlign = '\x1B\x61\x01';
          const headerFormatted = centerAlign + headerTextContent.trim() + '\n\n';
          headerBytes = encoder.encode(headerFormatted);
        }
      }
    }
  } catch (err) {
    console.warn('No se pudo cargar el archivo de texto del header:', err);
  }

  return headerBytes;
};
