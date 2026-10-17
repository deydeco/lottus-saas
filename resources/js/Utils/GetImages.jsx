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
