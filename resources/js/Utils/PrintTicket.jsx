import { getImage, getImageExists, getFile } from "./GetImages";

// export const handlePrintDirectSimple = async (ticketData, serial, user_id, urlLogo = 'logo-lottus-bw.png') => {
//   try {
//     // 1. Consultar dispositivos a los que el navegador ya les dio acceso previamente
//     let devices = await navigator.usb.getDevices();

//     // Filtro seguro para evitar seleccionar dispositivos incorrectos
//     let device = devices.find(d => d.productName?.includes('POS') || d.productName?.includes('Printer') || d.productName?.includes('CH340') || d.productName?.includes('USB')) || devices[0];

//     // 2. Si no hay ninguno vinculado previamente, pedimos seleccionarlo por única vez
//     if (!device) {
//       device = await navigator.usb.requestDevice({ filters: [] });
//     }
//     // 3. Proceder con la conexión y la impresión

//     await device.open();

//     if (device.configuration === null) {
//       await device.selectConfiguration(1);
//     }
//     await device.claimInterface(0);

//     const intf = device.configuration.interfaces[0];
//     const endpointOut = intf.alternate.endpoints.find(e => e.direction === 'out');

//     if (!endpointOut) {
//       throw new Error('No se encontró el canal de salida de la impresora.');
//     }

//     const encoder = new TextEncoder();

//     // Soportamos si 'ticketData' viene como string directo o como un objeto que trae el ticket
//     const textoTicket = typeof ticketData === 'string' ? ticketData : (ticketData?.ticket || '');
//     const serialTexto = serial || "SIN-SERIAL";

//     if (!textoTicket) {
//       throw new Error('No se encontró el contenido del ticket.');
//     }

//     // 4. Convertir el logo a comandos ESC/POS de mapa de bits
//     let logoBytes = null;
//     let urlLogoFinal = getImageExists(user_id, 'logos_client') ? user_id : urlLogo;
//     if (urlLogoFinal) {
//       try {
//         logoBytes = await convertirImagenAEscPos(urlLogoFinal);
//       } catch (e) {
//         console.warn('No se pudo cargar el logo, se imprimirá solo texto:', e);
//       }
//     }

//     // A. Inicializar impresora limpiamente (\x1B\x40)
//     const initBytes = encoder.encode('\n\x1B\x40');

//     // B. Si existe el logo procesado, añadimos comandos de centrado y un espacio limpio debajo
//     let logoHeaderBytes = new Uint8Array(0);
//     if (logoBytes) {
//       const centerAlign = encoder.encode('\x1B\x61\x01'); // Centrar logo
//       const lineFeed = encoder.encode('\n');          // Espacio limpio debajo del logo

//       logoHeaderBytes = new Uint8Array(centerAlign.length + logoBytes.length + lineFeed.length);
//       logoHeaderBytes.set(centerAlign, 0);
//       logoHeaderBytes.set(logoBytes, centerAlign.length);
//       logoHeaderBytes.set(lineFeed, centerAlign.length + logoBytes.length);
//     }

//     // C. Texto del ticket (Alineado a la izquierda para el cuerpo)
//     let comandosTexto = '\x1B\x61\x00COPIA\n';
//     comandosTexto += textoTicket + '\n';

//     // D. Configuración para el código de barras (Centrado)
//     comandosTexto += '\x1B\x61\x01'; // Centrar código de barras
//     comandosTexto += '\x1D\x68\x35'; // Altura de las barras
//     comandosTexto += '\x1D\x77\x02'; // Ancho de las barras
//     comandosTexto += '\x1D\x48\x00'; // Ocultar texto legible debajo del código

//     const textBytes = encoder.encode(comandosTexto);

//     // E. Generar comando nativo ESC/POS para Code 128
//     const serialBytes = encoder.encode(serialTexto);
//     const tipoBarcodeCode128 = 73; // ID Code 128
//     const barcodeCommand = new Uint8Array([
//       0x1D, 0x6B, tipoBarcodeCode128, serialBytes.length, ...serialBytes
//     ]);

//     // F. Espacio extra después del código y comando de corte automático (\x1D\x56\x41\x03)
//     const footerBytes = encoder.encode("\n\n\n\x1D\x56\x41\x03");

//     // G. Unir todo en un solo buffer binario seguro (Payload)
//     const payloadLength = initBytes.length + logoHeaderBytes.length + textBytes.length + barcodeCommand.length + footerBytes.length;
//     const payload = new Uint8Array(payloadLength);

//     let offset = 0;
//     payload.set(initBytes, offset); offset += initBytes.length;
//     payload.set(logoHeaderBytes, offset); offset += logoHeaderBytes.length;
//     payload.set(textBytes, offset); offset += textBytes.length;
//     payload.set(barcodeCommand, offset); offset += barcodeCommand.length;
//     payload.set(footerBytes, offset);

//     // H. Enviar a la impresora USB
//     await device.transferOut(endpointOut.endpointNumber, payload);
//     await device.close();

//     console.log('¡Impresión directa con logo y código de barras exitosa!');
//   } catch (error) {
//     console.error('Error al imprimir:', error);
//     await navigator.usb.requestDevice({ filters: [] });
//     handleForgetAllDevices();
//   }
// };

export const handlePrintDirectSimple = async (ticketData, serial = '', user_id = null, urlLogo = 'logo-lottus-bw.png') => {
  try {
    // 1. Consultar dispositivos a los que el navegador ya les dio acceso previamente
    let devices = await navigator.usb.getDevices();

    // Filtro seguro para evitar seleccionar dispositivos incorrectos
    let device = devices.find(d => d.productName?.includes('POS') || d.productName?.includes('Printer') || d.productName?.includes('CH340') || d.productName?.includes('USB')) || devices[0];

    // 2. Si no hay ninguno vinculado previamente, pedimos seleccionarlo por única vez
    if (!device) {
      device = await navigator.usb.requestDevice({ filters: [] });
    }
    // 3. Proceder con la conexión y la impresión

    await device.open();

    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }
    await device.claimInterface(0);

    const intf = device.configuration.interfaces[0];
    const endpointOut = intf.alternate.endpoints.find(e => e.direction === 'out');

    if (!endpointOut) {
      throw new Error('No se encontró el canal de salida de la impresora.');
    }

    const encoder = new TextEncoder();

    // Soportamos si 'ticketData' viene como string directo o como un objeto que trae el ticket
    const textoTicket = typeof ticketData === 'string' ? ticketData : (ticketData?.ticket || '');
    const serialTexto = serial || "SIN-SERIAL";

    if (!textoTicket) {
      throw new Error('No se encontró el contenido del ticket.');
    }

    // 4. Convertir el logo a comandos ESC/POS de mapa de bits
    let logoBytes = null;
    let urlLogoFinal = getImageExists(user_id, 'logos_client') ? user_id : urlLogo;
    if (urlLogoFinal) {
      try {
        logoBytes = await convertirImagenAEscPos(urlLogoFinal);
      } catch (e) {
        console.warn('No se pudo cargar el logo, se imprimirá solo texto:', e);
      }
    }

    // 4.1. Cargar el archivo de texto del header guardado ({user_id}_header.txt)
    let headerBytes = new Uint8Array(0);
    try {
      const headerPath = getFile(user_id, 'logos_client', 'txt');
      if (headerPath) {
        const headerResponse = await fetch(headerPath);
        if (headerResponse.ok) {
          const headerTextContent = await headerResponse.text();
          if (headerTextContent.trim()) {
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

    // A. Inicializar impresora limpiamente (\x1B\x40)
    const initBytes = encoder.encode('\n\x1B\x40');

    // B. Si existe el logo procesado, añadimos comandos de centrado y un espacio limpio debajo
    let logoHeaderBytes = new Uint8Array(0);
    if (logoBytes) {
      const centerAlign = encoder.encode('\x1B\x61\x01'); // Centrar logo
      const lineFeed = encoder.encode('\n');          // Espacio limpio debajo del logo

      logoHeaderBytes = new Uint8Array(centerAlign.length + logoBytes.length + lineFeed.length);
      logoHeaderBytes.set(centerAlign, 0);
      logoHeaderBytes.set(logoBytes, centerAlign.length);
      logoHeaderBytes.set(lineFeed, centerAlign.length + logoBytes.length);
    }

    // C. Texto del ticket (Alineado a la izquierda para el cuerpo)
    let comandosTexto = '\x1B\x61\x00COPIA\n';
    comandosTexto += textoTicket + '\n';

    // D. Configuración para el código de barras (Centrado)
    comandosTexto += '\x1B\x61\x01'; // Centrar código de barras
    comandosTexto += '\x1D\x68\x35'; // Altura de las barras
    comandosTexto += '\x1D\x77\x02'; // Ancho de las barras
    comandosTexto += '\x1D\x48\x00'; // Ocultar texto legible debajo del código

    const textBytes = encoder.encode(comandosTexto);

    // E. Generar comando nativo ESC/POS para Code 128
    const serialBytes = encoder.encode(serialTexto);
    const tipoBarcodeCode128 = 73; // ID Code 128
    const barcodeCommand = new Uint8Array([
      0x1D, 0x6B, tipoBarcodeCode128, serialBytes.length, ...serialBytes
    ]);

    // F. Espacio extra después del código y comando de corte automático (\x1D\x56\x41\x03)
    const footerBytes = encoder.encode("\n\n\n\x1D\x56\x41\x03");

    // G. Unir todo en un solo buffer binario seguro (Payload: Init -> Logo -> HeaderTxt -> Texto -> Barcode -> Footer)
    const payloadLength = initBytes.length + logoHeaderBytes.length + headerBytes.length + textBytes.length + barcodeCommand.length + footerBytes.length;
    const payload = new Uint8Array(payloadLength);

    let offset = 0;
    payload.set(initBytes, offset); offset += initBytes.length;
    payload.set(logoHeaderBytes, offset); offset += logoHeaderBytes.length;
    payload.set(headerBytes, offset); offset += headerBytes.length; // <-- Encabezado de texto insertado aquí
    payload.set(textBytes, offset); offset += textBytes.length;
    payload.set(barcodeCommand, offset); offset += barcodeCommand.length;
    payload.set(footerBytes, offset);

    // H. Enviar a la impresora USB
    await device.transferOut(endpointOut.endpointNumber, payload);
    await device.close();

    console.log('¡Impresión directa con logo, encabezado y código de barras exitosa!');
  } catch (error) {
    console.error('Error al imprimir:', error);
    await navigator.usb.requestDevice({ filters: [] });
    handleForgetAllDevices();
  }
};

export const handleForgetAllDevices = async () => {
  try {
    const devices = await navigator.usb.getDevices();

    for (const device of devices) {
      await device.forget(); // Revoca el permiso de cada dispositivo vinculado
    }

    console.log('¡Todos los dispositivos USB vinculados han sido olvidados!');
  } catch (error) {
    console.error('Error al limpiar dispositivos:', error);
  }
};

export const handlePrintDirect_OLD = async (tickets, user_id, urlLogo = 'logo-lottus-bw.png') => {

  try {
    // 1. Consultar dispositivos a los que el navegador ya les dio acceso previamente
    let devices = await navigator.usb.getDevices();

    // Corregido: Filtro seguro para evitar que el '|| true' tome cualquier dispositivo erróneo
    let device = devices.find(d => d.productName?.includes('POS') || d.productName?.includes('Printer') || d.productName?.includes('CH340') || d.productName?.includes('USB')) || devices[0];

    // 2. Si no hay ninguno vinculado previamente, pedimos seleccionarlo por única vez
    if (!device) {
      device = await navigator.usb.requestDevice({ filters: [] });
    }

    // 3. Proceder con la conexión USB una sola vez
    await device.open();
    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }
    await device.claimInterface(0);

    const intf = device.configuration.interfaces[0];
    const endpointOut = intf.alternate.endpoints.find(e => e.direction === 'out');

    if (!endpointOut) {
      throw new Error('No se encontró el canal de salida de la impresora.');
    }

    const encoder = new TextEncoder();

    // 4. Convertir el logo a comandos ESC/POS de mapa de bits
    let logoBytes = null;
    let urlLogoFinal = getImageExists(user_id, 'logos_client') ? user_id : urlLogo;
    if (urlLogoFinal) {
      try {
        logoBytes = await convertirImagenAEscPos(urlLogoFinal);
      } catch (e) {
        console.warn('No se pudo cargar el logo, se imprimirá solo texto:', e);
      }
    }

    // 5. Iterar sobre cada ticket del arreglo
    for (const item of tickets) {
      const textoTicket = item?.original?.ticket;
      const serialTexto = item?.original?.data[0]?.serial || item?.original?.data?.serial || "SIN-SERIAL";

      if (textoTicket) {
        // A. Inicializar impresora de forma limpia
        const initBytes = encoder.encode('\n\x1B\x40');

        // B. Si existe el logo procesado, aseguramos el centrado limpio sin texto basura
        let logoHeaderBytes = new Uint8Array(0);
        if (logoBytes) {
          const centerAlign = encoder.encode('\x1B\x61\x01'); // Centrar
          const lineFeed = encoder.encode('\n');          // Espacio limpio antes del texto

          logoHeaderBytes = new Uint8Array(centerAlign.length  +  logoBytes.length + lineFeed.length);
          logoHeaderBytes.set(centerAlign, 0);
          logoHeaderBytes.set(logoBytes, centerAlign.length);
          logoHeaderBytes.set(lineFeed, centerAlign.length + logoBytes.length);
        }

        // C. Texto del ticket (alineado a la izquierda)
        let comandosTexto = '\x1B\x61\x00' + textoTicket + '\n';

        // D. Configuración para el código de barras centrado
        comandosTexto += '\x1B\x61\x01'; // Centrar
        comandosTexto += '\x1D\x68\x35'; // Altura de barras (ligeramente optimizada a 35)
        comandosTexto += '\x1D\x77\x02'; // Ancho de barras
        comandosTexto += '\x1D\x48\x00'; // Sin texto HRI legible abajo

        const textBytes = encoder.encode(comandosTexto);

        // E. Generar comando nativo ESC/POS para Code 128
        const serialBytes = encoder.encode(serialTexto);
        const tipoBarcodeCode128 = 73;
        const barcodeCommand = new Uint8Array([
          0x1D, 0x6B, tipoBarcodeCode128, serialBytes.length, ...serialBytes
        ]);

        // F. Footer: saltos de línea y comando de corte automático (\x1D\x56\x41\x03)
        const footerBytes = encoder.encode("\n\n\n\x1D\x56\x41\x03");

        // G. Combinar TODOS los bloques en un solo buffer binario seguro (Payload)
        const payloadLength = initBytes.length + logoHeaderBytes.length + textBytes.length + barcodeCommand.length + footerBytes.length;
        const payload = new Uint8Array(payloadLength);

        let offset = 0;
        payload.set(initBytes, offset); offset += initBytes.length;
        payload.set(logoHeaderBytes, offset); offset += logoHeaderBytes.length;
        payload.set(textBytes, offset); offset += textBytes.length;
        payload.set(barcodeCommand, offset); offset += barcodeCommand.length;
        payload.set(footerBytes, offset);

        // H. Enviar el paquete completo a la impresora USB
        await device.transferOut(endpointOut.endpointNumber, payload);

        // Pausa breve entre ticket y ticket para no saturar el buffer
        await new Promise(resolve => setTimeout(resolve, 600));
      }
    }

    await device.close();
    console.log('¡Todos los tickets, logos y códigos de barras se imprimieron con éxito!');
  } catch (error) {
    console.error('Error al imprimir:', error);
    // alert('Error al imprimir: ' + error.message);
  }
};

export const handlePrintDirect = async (tickets, user_id, urlLogo = 'logo-lottus-bw.png') => {
  try {
    // 1. Consultar dispositivos a los que el navegador ya les dio acceso previamente
    let devices = await navigator.usb.getDevices();
    let device = devices.find(d => d.productName?.includes('POS') || d.productName?.includes('Printer') || d.productName?.includes('CH340') || d.productName?.includes('USB')) || devices[0];

    // 2. Si no hay ninguno vinculado previamente, pedimos seleccionarlo
    if (!device) {
      device = await navigator.usb.requestDevice({ filters: [] });
    }

    // 3. Proceder con la conexión USB
    await device.open();
    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }
    await device.claimInterface(0);

    const intf = device.configuration.interfaces[0];
    const endpointOut = intf.alternate.endpoints.find(e => e.direction === 'out');

    if (!endpointOut) {
      throw new Error('No se encontró el canal de salida de la impresora.');
    }

    const encoder = new TextEncoder();

    // 4. Convertir el logo a comandos ESC/POS
    let logoBytes = null;
    let urlLogoFinal = getImageExists(user_id, 'logos_client') ? user_id : urlLogo;
    if (urlLogoFinal) {
      try {
        logoBytes = await convertirImagenAEscPos(urlLogoFinal);
      } catch (e) {
        console.warn('No se pudo cargar el logo, se imprimirá solo texto:', e);
      }
    }

    let headerBytes = new Uint8Array(0);
    try {

      const headerPath = getFile(user_id, 'logos_client', 'txt');

      if (headerPath) {
        const headerResponse = await fetch(headerPath);
        if (headerResponse.ok) {
          const headerTextContent = await headerResponse.text();
          if (headerTextContent.trim()) {
            const centerAlign = '\x1B\x61\x01'; // Centrar texto
            const headerFormatted = centerAlign + headerTextContent.trim() + '\n\n';
            headerBytes = encoder.encode(headerFormatted);
          }
        }
      }
    } catch (err) {
      console.warn('No se pudo cargar el archivo de texto del header:', err);
    }
    // 5. Iterar sobre cada ticket del arreglo
    for (const item of tickets) {
      const textoTicket = item?.original?.ticket;
      const serialTexto = item?.original?.data[0]?.serial || item?.original?.data?.serial || "SIN-SERIAL";

      if (textoTicket) {
        // A. Inicializar impresora de forma limpia
        const initBytes = encoder.encode('\n\x1B\x40');

        // B. Si existe el logo procesado, aseguramos el centrado limpio
        let logoHeaderBytes = new Uint8Array(0);
        if (logoBytes) {
          const centerAlign = encoder.encode('\x1B\x61\x01'); // Centrar
          const lineFeed = encoder.encode('\n');          // Espacio limpio

          logoHeaderBytes = new Uint8Array(centerAlign.length + logoBytes.length + lineFeed.length);
          logoHeaderBytes.set(centerAlign, 0);
          logoHeaderBytes.set(logoBytes, centerAlign.length);
          logoHeaderBytes.set(lineFeed, centerAlign.length + logoBytes.length);
        }

        // C. Texto del ticket (alineado a la izquierda)
        let comandosTexto = '\x1B\x61\x00' + textoTicket + '\n';

        // D. Configuración para el código de barras centrado
        comandosTexto += '\x1B\x61\x01'; // Centrar
        comandosTexto += '\x1D\x68\x35'; // Altura de barras
        comandosTexto += '\x1D\x77\x02'; // Ancho de barras
        comandosTexto += '\x1D\x48\x00'; // Sin texto HRI abajo

        const textBytes = encoder.encode(comandosTexto);

        // E. Generar comando nativo ESC/POS para Code 128
        const serialBytes = encoder.encode(serialTexto);
        const tipoBarcodeCode128 = 73;
        const barcodeCommand = new Uint8Array([
          0x1D, 0x6B, tipoBarcodeCode128, serialBytes.length, ...serialBytes
        ]);

        // F. Footer: saltos de línea y corte automático
        const footerBytes = encoder.encode("\n\n\n\x1D\x56\x41\x03");

        // G. Combinar TODOS los bloques (Inicialización + Logo + Header + Texto + Barcode + Footer)
        const payloadLength = initBytes.length + logoHeaderBytes.length + headerBytes.length + textBytes.length + barcodeCommand.length + footerBytes.length;
        const payload = new Uint8Array(payloadLength);

        let offset = 0;
        payload.set(initBytes, offset); offset += initBytes.length;
        payload.set(logoHeaderBytes, offset); offset += logoHeaderBytes.length;
        payload.set(headerBytes, offset); offset += headerBytes.length; // <-- Aquí se inserta el header dinámico del txt
        payload.set(textBytes, offset); offset += textBytes.length;
        payload.set(barcodeCommand, offset); offset += barcodeCommand.length;
        payload.set(footerBytes, offset);

        // H. Enviar el paquete completo a la impresora USB
        await device.transferOut(endpointOut.endpointNumber, payload);

        // Pausa breve entre ticket y ticket
        await new Promise(resolve => setTimeout(resolve, 600));
      }
    }

    await device.close();
    console.log('¡Tickets, logo, encabezado y códigos de barras impresos con éxito!');
  } catch (error) {
    console.error('Error al imprimir:', error);
    // alert('Error al imprimir: ' + error.message);
  }
};

export const handlePrintDirectQR = async (tickets) => {
  try {
    let devices = await navigator.usb.getDevices();
    let device = devices.find(d => d.productName?.includes('POS') || d.productName?.includes('Printer') || true);

    if (!device) {
      device = await navigator.usb.requestDevice({ filters: [] });
    }

    await device.open();
    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }
    await device.claimInterface(0);

    const intf = device.configuration.interfaces[0];
    const endpointOut = intf.alternate.endpoints.find(e => e.direction === 'out');

    if (!endpointOut) {
      throw new Error('No se encontró el canal de salida de la impresora.');
    }

    const encoder = new TextEncoder();

    for (const item of tickets) {
      const textoTicket = item?.original?.ticket;
      const qrText = item?.original?.data[0]?.serial || "SIN-SERIAL";

      if (textoTicket) {
        // 1. Inicializar impresora + Texto del ticket + Centrar
        let comandosTexto = `\x1B\x40${textoTicket}\n\x1B\x61\x01`;
        const headerTicket = encoder.encode(comandosTexto);

        // --- COMANDOS QR REDUCIDOS (Tamaño más pequeño: Módulo 3) ---
        const qrDataBytes = encoder.encode(qrText);
        const storeLen = qrDataBytes.length + 3;
        const pL = storeLen % 256;
        const pH = Math.floor(storeLen / 256);

        const qrCommands = new Uint8Array([
          // 1. Modelo QR (Modelo 2)
          0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00,
          // 2. Tamaño del módulo reducido a 3 (más pequeño y compacto para 58mm)
          0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x03,
          // 3. Nivel de corrección de errores (L = 48)
          0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x45, 0x30,
          // 4. Almacenar datos del QR
          0x1D, 0x28, 0x6B, pL, pH, 0x31, 0x50, 0x30, ...qrDataBytes,
          // 5. Imprimir QR
          0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30
        ]);

        const footerBytes = encoder.encode("\n\n\n\x1D\x56\x41\x03");

        const payload = new Uint8Array(headerTicket.length + qrCommands.length + footerBytes.length);
        payload.set(headerTicket, 0);
        payload.set(qrCommands, headerTicket.length);
        payload.set(footerBytes, headerTicket.length + qrCommands.length);

        await device.transferOut(endpointOut.endpointNumber, payload);

        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    await device.close();
    console.log('¡Impresión de QR exitosa!');
  } catch (error) {
    console.error('Error al imprimir:', error);
    // alert('Error al imprimir: No existe impresora conectada.');
  }
};

const convertirImagenAEscPos = async (urlImagen) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = getImage(urlImagen, 'logos_client');

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      const maxWidth = '100%'; // Ancho exacto para POS-58
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;

      // Fondo blanco para evitar artefactos transparentes
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const imgData = ctx.getImageData(0, 0, width, height);
      const pixels = imgData.data;

      const bytes = [];
      const bytesPerRow = Math.ceil(width / 8);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < bytesPerRow; x++) {
          let byte = 0;
          for (let bit = 0; bit < 8; bit++) {
            const pixelX = x * 8 + bit;
            if (pixelX < width) {
              const offset = (y * width + pixelX) * 4;
              const r = pixels[offset];
              const g = pixels[offset + 1];
              const b = pixels[offset + 2];
              const alpha = pixels[offset + 3];

              // Umbral estricto para evitar ruido en los bordes
              const luminance = (r * 0.299 + g * 0.587 + b * 0.114);
              if (alpha > 128 && luminance < 150) {
                byte |= (1 << (7 - bit));
              }
            }
          }
          bytes.push(byte);
        }
      }

      const xL = bytesPerRow & 0xFF;
      const xH = (bytesPerRow >> 8) & 0xFF;
      const yL = height & 0xFF;
      const yH = (height >> 8) & 0xFF;

      // Comando raster GS v 0 puro y sin interferencias
      const header = [0x1D, 0x76, 0x30, 0x00, xL, xH, yL, yH];
      resolve(new Uint8Array([...header, ...bytes]));
    };

    img.onerror = (err) => reject(err);
  });
};
