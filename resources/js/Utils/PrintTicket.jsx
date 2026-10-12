import Alert from "@/Components/Alert";
export const handleImprimir = async () => {
  try {
    // 1. Solicitar dispositivo USB
    const device = await navigator.usb.requestDevice({ filters: [] });

    await device.open();
    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }

    // Reclamar la interfaz principal (generalmente es la 0)
    await device.claimInterface(0);

    // 2. Buscar automáticamente el endpoint de salida correcto (OUT)
    const intf = device.configuration.interfaces[0];
    const endpointOut = intf.alternate.endpoints.find(
      e => e.direction === 'out'
    );

    if (!endpointOut) {
      throw new Error('No se encontró un canal de salida (endpoint OUT) para la impresora.');
    }

    // 3. Preparar comandos ESC/POS básicos
    const encoder = new TextEncoder();
    const ESC = '\x1B';
    const INIT = '\x1B\x40';
    const CUT = '\x1D\x56\x41\x03'; // Comando de corte de papel

    const contenidoTicket =
      INIT +
      ESC + '\x61\x01' + "TICKET DE PRUEBA\n" + // Centrado
      ESC + '\x61\x00' + "--------------------------------\n" +
      "Producto 1          $10.00\n" +
      "Producto 2           $5.00\n" +
      "--------------------------------\n" +
      "TOTAL:              $15.00\n\n\n" +
      CUT;

    const data = encoder.encode(contenidoTicket);

    // 4. Enviar los datos usando el endpoint detectado automáticamente
    await device.transferOut(endpointOut.endpointNumber, data);

    // Cerrar dispositivo correctamente
    await device.close();

    alert('¡Ticket impreso con éxito por WebUSB!');
  } catch (error) {
    console.error('Error WebUSB:', error);
    alert('Error al imprimir: ' + error.message);
  }
};

export const handlePrintDirectSimple = async (ticket) => {
  console.log(ticket);
  try {
    // 1. Consultar dispositivos a los que el navegador ya les dio acceso previamente
    let devices = await navigator.usb.getDevices();
    let device = devices.find(d => d.productName?.includes('POS') || d.productName?.includes('Printer') || true); // Puedes filtrar por nombre si tienes varias

    // 2. Si no hay Ninguna vinculada previamente, pedimos seleccionarla por única vez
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
    const contenidoTicket = `\x1B\x40${ticket}\n\n\n\x1D\x56\x41\x03`;

    await device.transferOut(endpointOut.endpointNumber, encoder.encode(contenidoTicket));
    await device.close();

    console.log('¡Impresión directa sin ventana emergente exitosa!');
  } catch (error) {
    console.error('Error al imprimir:', error);
    alert('Error al imprimir: No existe impresora conectada.');
  }
};

export const handlePrintDirect = async (tickets) => {
  try {
    // 1. Consultar dispositivos a los que el navegador ya les dio acceso previamente
    let devices = await navigator.usb.getDevices();
    let device = devices.find(d => d.productName?.includes('POS') || d.productName?.includes('Printer') || true);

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

    // 4. Iterar sobre cada elemento del arreglo para imprimir los tickets por separado
    for (const item of tickets) {
      // Accedemos a la propiedad ticket dentro de 'original'
      const textoTicket = item?.original?.ticket;

      if (textoTicket) {
          console.log(textoTicket);
        // Armamos el contenido con los comandos ESC/POS de inicio y corte
        const contenidoTicket = `\x1B\x40${textoTicket}\n\n\n\x1D\x56\x41\x03`;

        // Enviamos el ticket actual a la impresora
        await device.transferOut(endpointOut.endpointNumber, encoder.encode(contenidoTicket));

        // Pequeña pausa opcional (500ms) entre ticket y ticket para evitar saturar el buffer de la POS-58
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    // 5. Cerrar el dispositivo al finalizar todos los tickets
    await device.close();

    console.log('¡Todos los tickets se imprimieron con éxito!');
  } catch (error) {
    console.error('Error al imprimir:', error);
    alert('Error al imprimir: No existe impresora conectada.');
  }
};
