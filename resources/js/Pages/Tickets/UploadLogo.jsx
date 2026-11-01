import React, { useState, useEffect } from 'react';
import axios from "axios";
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from "@/Components/PrimaryButton";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '@/TranslationContext';
import { Head, Link, usePage } from '@inertiajs/react';
import { getImage, getFile, getFileHide, getFileExists } from "@/Utils/GetImages";
import { handlePrintDirectSimple } from "@/Utils/PrintTicket";

const MAX_GALLERY_ITEMS = 20;
const STORAGE_KEY = 'ticket_logos_gallery';

export default function LogoTicketUploader() {
  // Archivo actual a enviar
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewOriginal, setPreviewOriginal] = useState(null);
  const [imagenCentradaBase64, setImagenCentradaBase64] = useState(null);
  // 384 for 58mm, 576 for 80mm
  const [anchoPapel, setAnchoPapel] = useState(384);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [gallery, setGallery] = useState([]);
  const user = usePage().props.auth.user;

  const [headerText, setHeaderText] = useState('');
  const [hiddenHeaderText, setHiddenHeaderText] = useState(false);
  const [savingHeader, setSavingHeader] = useState(false);
  const [headerSuccess, setHeaderSuccess] = useState(null);
  // Current saved logo on the server (e.g., resources/img/logos_client/3.png)
  // Use a public/static URL or an asset path as needed
  const [currentServerLogo, setCurrentServerLogo] = useState(null);

  const { t } = useTranslation();

  // Load saved gallery and check current logo on the server on mount
useEffect(() => {
  const savedGallery = localStorage.getItem(STORAGE_KEY);
  if (savedGallery) {
    try {
      setGallery(JSON.parse(savedGallery));
    } catch (e) {
      console.error(t("Error loading gallery"), e);
    }
  }

  // Carga del logo del servidor
  const serverLogoUrl = getImage(user.id, 'logos_client');
  const imgTest = new window.Image();
  imgTest.src = serverLogoUrl;
  imgTest.onload = () => setCurrentServerLogo(serverLogoUrl);
  imgTest.onerror = () => setCurrentServerLogo(null);

  // 🔹 Cargar el texto del encabezado desde el archivo .txt al montar la vista
  const fetchHeaderContent = async () => {
    try {
      setHiddenHeaderText(await getFileExists(user.id, 'logos_client', 'txt') ? true : false);
      const headerPath = await getFileExists(user.id, 'logos_client', 'txt') ? getFileHide(user.id, 'logos_client', 'txt') : getFile(user.id, 'logos_client', 'txt');
      if (headerPath) {
        const response = await fetch(headerPath);
        if (response.ok) {
          const text = await response.text();
          if (text.trim()) {
            setHeaderText(text);
          }
        }
      }
    } catch (e) {
      console.warn("No se pudo cargar el archivo de encabezado previo:", e);
    }
  };

  fetchHeaderContent();
}, []);

  // Save an image to the gallery (up to MAX_GALLERY_ITEMS), in Base64
  const saveToGallery = (base64Data, fileName) => {
    const newItem = { id: Date.now(), name: fileName, data: base64Data };
    const updatedGallery = [newItem, ...gallery.filter(item => item.data !== base64Data)].slice(0, MAX_GALLERY_ITEMS);
    setGallery(updatedGallery);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedGallery));
  };

  const handleSaveHeader = async () => {
    // if (!headerText.trim()) {
    //   setError(t("Por favor ingrese un encabezado válido"));
    //   return;
    // }

    setSavingHeader(true);
    setError(null);
    setHeaderSuccess(null);

    try {
      const response = await axios.post('/ticket/save-header', {
        header: headerText,
        hiden_header: hiddenHeaderText,
        user_id: user.id
      });

      if (response.data.success) {
        setHeaderSuccess(t("Encabezado guardado correctamente"));
      } else {
        setError(response.data.error || t("Error al guardar el encabezado"));
      }
    } catch (err) {
      console.error(err);
      setError(t("Error al conectar con el servidor"));
    } finally {
      setSavingHeader(false);
    }
  };

  // Handle file selection from input
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError(null);
    setSelectedImage(file);

    // Show preview
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      setPreviewOriginal(uploadEvent.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Select from existing gallery
  const handleSelectFromGallery = (item) => {
    setError(null);
    setPreviewOriginal(item.data);
    // Convert Base64 gallery image into File object for uploading
    fetch(item.data)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], item.name, { type: blob.type });
        setSelectedImage(file);
      });
  };

  // 1. Declarar el nuevo estado (128 por defecto, o "auto" / 256)
  const [dimension, setDimension] = useState(128);

  // 2. En la función handleProcessLogo, enviar el valor al backend
  const handleProcessLogo = async () => {
    if (!selectedImage) {
      setError(t("Please select or upload an image first"));
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('logo', selectedImage);
    formData.append('ancho_papel', anchoPapel);
    formData.append('dimension', dimension); // <-- Enviar la dimensión seleccionada

    try {
      const response = await axios.post('/ticket/centrar-logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const data = response.data;
      if (data.success) {
        setImagenCentradaBase64(data.imagen_base64);
        setCurrentServerLogo(data.imagen_base64);
        saveToGallery(previewOriginal, selectedImage.name || 'logo_ticket.png');
      } else {
        setError(data.error || t('An error occurred while processing the image'));
      }
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.error || err.response?.data?.message || t('Error connecting to server');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };


  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-bold leading-tight text-cyan-700" style={{ textShadow: '0 2px 3px rgba(255,255,255,1)' }}>
          <FontAwesomeIcon icon='image' className='text-2xl' /> {t("Logo Manager for Thermal Ticket")} <FontAwesomeIcon icon='print' className='text-2xl' />
        </h2>
      }
      bgImage='banner_selva_right_animals'
    >
      <Head title={t("Configure ticket")} />
      <div style={styles.container}>
        {/* 1. SECTION: CURRENT LOGO ON SERVER */}
        {currentServerLogo && (
          <div style={styles.serverLogoSection}>
            <p style={styles.subTitle}>
              <strong>{t("Current registered logo")}: </strong>
              <FontAwesomeIcon icon='print' />{' '}
              <a href="#" className="text-blue-700" onClick={() => handlePrintDirectSimple(t('Test sheet'), t('Test sheet'), user.id)}>
                {t('Print test')}
              </a>
            </p>

            {/* Simulación del ticket con Logo y Encabezado */}
            <div style={styles.ticketCanvasSim}>
              <img src={currentServerLogo} alt={t("Logo")} style={styles.imagePreview} />
              {headerText && (
                <p style={{ marginTop: '4px', fontSize: '13px', fontFamily: 'monospace', textAlign: 'center' }}>
                  {headerText}
                </p>
              )}
            </div>

            {/* Caja de texto (Textarea) y botón para guardar el encabezado */}
            <div style={{ marginTop: '15px', display: 'flex', flexDirection: 'column', gap: '18px', alignItems: 'center' }}>
              <textarea
                placeholder={t("Escribe el encabezado de tu ticket aquí...\nLínea 2\nLínea 3")}
                value={headerText}
                onChange={(e) => setHeaderText(e.target.value)}
                style={styles.inputHeader}
              />
             <PrimaryButton
  className="flex items-center justify-between gap-2 cursor-pointer xl:w-auto w-[100%] border-[1px] shadow-md !border-gray-300 !bg-gray-100 text-gray-950 px-4 py-2"
  onClick={() => setHiddenHeaderText(!hiddenHeaderText)}
  type="button"
>
  <span className={`font-normal flex text-[13px] cursor-pointer ${hiddenHeaderText ? 'text-gray-900 !font-bold' : 'text-gray-500'}`}>
    {t('Ocultar encabezado')}
  </span>

  <span
    type="button"
    id="hide_header"
    aria-pressed={hiddenHeaderText}
    className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors
      ${hiddenHeaderText ? 'bg-green-400' : 'bg-gray-200'}
      focus:outline-none focus:ring-2 focus:ring-green-400`}
    tabIndex={0}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform
        ${hiddenHeaderText ? 'translate-x-6' : 'translate-x-1'}`}
    />
  </span>
</PrimaryButton>
              <button
                onClick={handleSaveHeader}
                disabled={savingHeader}
                style={savingHeader ? styles.buttonDisabled : styles.buttonHeader}
              >
                {savingHeader ? t('Guardando...') : t('Guardar Encabezado')}
              </button>

              {headerSuccess && <p style={{ color: 'green', fontSize: '12px', marginTop: '4px' }}>{headerSuccess}</p>}
            </div>

          </div>
        )}
        {/* Paper configuration */}
        <div style={styles.section}>
          <label style={styles.label}>{t("Paper width")}:</label>
          <select
            value={anchoPapel}
            onChange={(e) => setAnchoPapel(Number(e.target.value))}
            style={styles.select}
          >
            <option value={184}>{t("28 mm (184 dots)")}</option>
            <option value={288}>{t("43 mm (288 dots)")}</option>
            <option value={384}>{t("58 mm (384 dots)")}</option>
            <option value={576}>{t("80 mm (576 dots)")}</option>
          </select>
        </div>

        {/* Configuración de dimensión del logo */}
      <div style={styles.section}>
        <label style={styles.label}>{t("Tamaño del logo")}:</label>
        <select
          value={dimension}
          onChange={(e) => setDimension(e.target.value)}
          style={styles.select}
        >
          <option value={128}>{t("128 px (Por defecto)")}</option>
          <option value={256}>{t("256 px")}</option>
          <option value="auto">{t("Ajustar al ancho del papel (Auto)")}</option>
        </select>
        </div>

        {/* File Upload */}
        <div style={styles.section}>
          <label style={styles.fileButton}>
            📁 {t("Upload New Logo")}
            <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
          </label>
        </div>

        {/* Limited Gallery (Max) */}
        {gallery.length > 0 && (
          <div style={styles.section}>
            <p style={styles.subTitle}>{t("Recent gallery (Max.")} {MAX_GALLERY_ITEMS}):</p>
            <div style={styles.galleryContainer}>
              {gallery.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectFromGallery(item)}
                  style={styles.galleryThumb}
                  title={item.name}
                >
                  <img src={item.data} alt={item.name} style={styles.thumbImg} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Preview and action button */}
        {previewOriginal && (
          <div style={styles.previewContainer}>
            <div style={styles.previewBox}>
              <p><strong>{t("Selected original")}:</strong></p>
              <img src={previewOriginal} alt={t("Original preview")} style={styles.imagePreview} />
            </div>

            <div style={styles.actionBox}>
              <button
                onClick={handleProcessLogo}
                disabled={loading}
                style={loading ? styles.buttonDisabled : styles.button}
              >
                {loading ? t('Processing...') : t('Center Logo for Ticket ↔')}
              </button>
            </div>

            {imagenCentradaBase64 && (
              <div style={styles.previewBox}>
                <p><strong>{t("Centered Result (With Padding)")}: </strong></p>
                <div style={styles.ticketCanvasSim}>
                  <img src={imagenCentradaBase64} alt={t("Centered logo")} style={styles.imagePreview} />
                </div>
              </div>
            )}
          </div>
        )}

        {error && <p style={styles.errorText}>{error}</p>}
      </div>
    </AuthenticatedLayout>
  );
}

// --- Inline CSS styles ---
const styles = {
  container: {
    maxWidth: '600px',
    margin: '20px auto',
    padding: '20px',
    border: '1px solid #ccc',
    borderRadius: '8px',
    fontFamily: 'Arial, sans-serif',
    backgroundColor: '#f9f9f9'
  },
  serverLogoSection: {
    textAlign: 'center',
    marginBottom: '20px',
    paddingBottom: '15px',
    borderBottom: '1px dashed #ddd'
  },
  section: {
    marginBottom: '15px'
  },
  label: {
    marginRight: '10px',
    fontWeight: 'bold'
  },
  select: {
    padding: '5px 10px',
    borderRadius: '4px',
    border: '1px solid #ccc'
  },
  fileButton: {
    display: 'inline-block',
    padding: '10px 15px',
    backgroundColor: '#007bff',
    color: 'white',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  subTitle: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '8px'
  },
  galleryContainer: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap'
  },
  galleryThumb: {
    width: '50px',
    height: '50px',
    border: '2px solid #ddd',
    borderRadius: '4px',
    overflow: 'hidden',
    cursor: 'pointer',
    backgroundColor: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  thumbImg: {
    width: '100%',
    height: '100%',
    objectFit: 'contain'
  },
  previewContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    marginTop: '20px',
    borderTop: '1px solid #ddd',
    paddingTop: '15px'
  },
  previewBox: {
    textAlign: 'center'
  },
  ticketCanvasSim: {
    border: '1px dashed #333',
    padding: '10px',
    backgroundColor: 'white',
    display: 'inline-block'
  },
  imagePreview: {
    maxWidth: '100%',
    maxHeight: '120px',
    objectFit: 'contain'
  },
  actionBox: {
    textAlign: 'center'
  },
  button: {
    padding: '10px 20px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '16px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  buttonDisabled: {
    padding: '10px 20px',
    backgroundColor: '#6c757d',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '16px',
    cursor: 'not-allowed'
  },
  errorText: {
    color: 'red',
    marginTop: '10px',
    fontWeight: 'bold'
  },
  // --- Modifica o agrega estos estilos ---
  ticketCanvasSim: {
    border: '1px dashed #333',
    padding: '10px',
    backgroundColor: 'white',
    display: 'inline-block',
    textAlign: 'center',
    whiteSpace: 'pre-wrap', // <-- Mantiene los saltos de línea y espacios de forma literal
    wordBreak: 'break-word'
  },
  inputHeader: {
    width: '100%',
    maxWidth: '380px',
    minHeight: '160px', // Altura inicial para el textarea
    padding: '8px 12px',
    borderRadius: '4px',
    border: '1px solid #ccc',
    fontFamily: 'monospace', // Ideal para alinear tickets térmicos
    fontSize: '13px',
    resize: 'vertical',
    whiteSpace: 'pre-wrap'
  },
  buttonHeader: {
    padding: '8px 16px',
    backgroundColor: '#17a2b8',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '14px',
    cursor: 'pointer',
    fontWeight: 'bold'
  }
};
