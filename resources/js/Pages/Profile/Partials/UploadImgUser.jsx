import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import React, { useReducer, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import Section from '@/Components/Section';
import Alert from '@/Components/Alert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../../TranslationContext';
import { usePage } from '@inertiajs/react';
import axios from 'axios';

const initialState = {
  selectedImage: null,
  previewUrl: null,
  previewUrlOriginal: null,
  notify: {},
  classImgDefault: '',
};

function reducerFn(state, action) {
  switch (action.type) {
    case 'SET_SELECTED_IMAGE': return { ...state, selectedImage: action.payload };
    case 'SET_PREVIEW_URL': return { ...state, previewUrl: action.payload };
    case 'SET_PREVIEW_URL_ORIGINAL': return { ...state, previewUrlOriginal: action.payload };
    case 'SET_NOTIFY': return { ...state, notify: action.payload };
    case 'SET_CLASS_IMG_DEFAULT': return { ...state, classImgDefault: action.payload };
    default: return state;
  }
}

const UploadImgUser = () => {
  const user = usePage().props.auth.user;
  const { t } = useTranslation();
  const defaultImageUrl = new URL('../../../../img/user-default-dark.svg', import.meta.url).href;

  const [state, dispatch] = useReducer(reducerFn, initialState);
  const { selectedImage, previewUrl, previewUrlOriginal, notify, classImgDefault } = state;

  // Función para verificar si una imagen existe (devuelve promesa)
  const checkImageExists = (url) => {
    return new Promise((resolve) => {
      const img = new window.Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  };

  // El problema es el paréntesis extra después del useEffect, que hace que el efecto se ejecute en cada render.
  // Además, si userImage cambia frecuentemente, también puede causar múltiples ejecuciones.
  // Solución: corregir la sintaxis para que useEffect se ejecute correctamente solo cuando userImage cambie.

  // Solución: mover generación de userImage al useEffect y evitar que userImage desencadene el useEffect.
  useEffect(() => {
    const userImagePath = `../../../../img/users/user-min/${user.id}.jpg?t=${new Date().getTime()}`;
    const generatedUserImage = new URL(userImagePath, import.meta.url).href;

    checkImageExists(generatedUserImage)
      .then(exists => {
        dispatch({ type: 'SET_PREVIEW_URL_ORIGINAL', payload: exists ? generatedUserImage : defaultImageUrl });
        if (!exists) {
          dispatch({ type: 'SET_CLASS_IMG_DEFAULT', payload: "mt-[2px] ms-[2px]" });
        }
      });
    // Dependencias solo deben ser user.id y defaultImageUrl, no userImage/generado cada render
  }, [user.id, defaultImageUrl]);


  // Manejar la selección del archivo
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      dispatch({ type: 'SET_SELECTED_IMAGE', payload: file });
      // Crear una URL temporal para mostrar la imagen antes de subirla
      dispatch({ type: 'SET_PREVIEW_URL', payload: URL.createObjectURL(file) });
    }
  };

  const handleUpload = async () => {
    if (!selectedImage) return alert("Por favor selecciona una imagen");

    // Aquí iría tu lógica para enviar a Firebase, AWS S3 o tu API
    const formData = new FormData();
    formData.append('logo', selectedImage);

    if (!selectedImage) return;

    try {
      const response = await axios.post('/upload-logo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        // Opcional: Para ver el progreso de la subida
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          console.log(`Progreso: ${percentCompleted}%`);
        }
      });

      if (response?.data?.success) {
        router.reload({ only: ['auth'] });
        dispatch({ type: 'SET_NOTIFY', payload: {
          status: true,
          type: 'success',
          title: 'Upload successful',
          message: response?.data?.message,
        }
        });

      } else {
        dispatch({ type: 'SET_NOTIFY', payload: {
          status: true,
          type: 'error',
          title: t('Loading failed'),
          message: t(response.data.message.logo[0]),
        }
        });

      }

    } catch (error) {
      // Extraemos el mensaje de error de forma segura
      const serverError = error.response?.data?.message;

      // Si es un objeto de errores de Laravel (como validator->errors())
      // tomamos el primer mensaje del campo 'logo'
      const errorMessage = typeof serverError === 'object'
        ? serverError.logo?.[0] || 'Error de validación'
        : (error.response?.data?.message || "Ocurrió un error inesperado");
      const errorMessage2 = typeof serverError === 'object'
        ? serverError?.logo?.[1] || ''
        : (error.response?.data?.message || "Ocurrió un error inesperado");

      dispatch({ type: 'SET_NOTIFY', payload: {
        status: true,
        type: 'error',
        title: t('Loading failed'),
        message: `${t(errorMessage)} ${t(errorMessage2)}`, // Ahora pasamos un STRING, no un objeto
      }});

      console.error("Error al subir:", error.response?.data || error.message);
    }
    setTimeout(() => {
      dispatch({ type: 'SET_NOTIFY', payload: {
        status: false
      }
      });
      console.log('error al carga la imagen');
    }, 8000);
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="image" /> {t("Profile picture")}
        </h2>
      }
    >
      <Head title={t("Profile picture")} />
      <div style={styles.container}>
        {notify.status && (
          <Alert className="mb-4 fixed z-50 top-[5%] right-[5%] shadow-lg shadow-gray-400" typeTitle={notify.type} title={notify.title}>
            {t(notify.message)}
          </Alert>
        )}
        <Section
          title={t("Profile picture")}
          className='text-center'
          classBody='min-h-[320px] grid align-items-center place-items-center'>
          <h3>{t("Preview")}</h3>

          <div style={styles.previewContainer}>
            {previewUrl ? (
              <img src={previewUrl} alt="Preview" style={styles.previewImage} />
            ) : (
              <img src={previewUrlOriginal} alt="Preview" style={styles.previewImage} className={`${classImgDefault}`} />
              // <div style={styles.placeholder}>{t("No image")}</div>
            )}
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            id="logo-input"
            style={{ display: 'none' }}
          />

          <label htmlFor="logo-input" style={styles.buttonLabel}>
            {t("Select Image")}
          </label>

          {selectedImage && (
            <button onClick={handleUpload} style={styles.uploadButton}>
              <FontAwesomeIcon icon="upload" />
              {t("Confirm and Save")}
            </button>
          )}
        </Section>
      </div>
    </AuthenticatedLayout>
  );
};

// Estilos básicos rápidos
const styles = {
  container: { width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px', padding: '20px', border: '1px solid #ddd', borderRadius: '10px' },
  previewContainer: { width: '120px', height: '120px', borderRadius: '50%', overflow: 'hidden', backgroundColor: '#f0f0f0', border: '2px solid #007bff' },
  previewImage: { width: '100%', height: '100%', objectFit: 'cover' },
  placeholder: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#888' },
  buttonLabel: { backgroundColor: '#007bff', color: 'white', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', marginTop: '20px', width: '-webkit-fill-available' },
  uploadButton: { backgroundColor: '#28a745', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer', marginTop: '10px', width: '--webkit-fill-available' }
};

export default UploadImgUser;
