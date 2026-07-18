<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Mike42\Escpos\PrintConnectors\DummyPrintConnector;
use Mike42\Escpos\Printer;

class PrinterController extends Controller
{
    public function generateTicket(Request $request)
    {
        // 1. Inicializar un conector virtual en memoria
        $connector = new DummyPrintConnector();
        $printer = new Printer($connector);

        // 2. Diseñar el ticket usando comandos ESC/POS
        $printer->setJustification(Printer::JUSTIFY_CENTER);
        $printer->selectPrintMode(Printer::MODE_DOUBLE_WIDTH | Printer::MODE_DOUBLE_HEIGHT);
        $printer->text("MI TIENDA S.A.\n");
        $printer->selectPrintMode(); // Reset modo
        $printer->text("Cod. Venta: #10294\n");
        $printer->feed();

        $printer->setJustification(Printer::JUSTIFY_LEFT);
        $printer->text("Item              Cant    Total\n");
        $printer->text("-------------------------------\n");
        $printer->text("Hamburguesa Doble   1    $10.00\n");
        $printer->text("Papas Fritas        1     $3.50\n");
        $printer->text("-------------------------------\n");

        $printer->setJustification(Printer::JUSTIFY_RIGHT);
        $printer->text("TOTAL: $13.50\n");
        $printer->feed(2);
        $printer->cut();

        // 3. Obtener los bytes generados y cerrar
        $datosRaw = $connector->getData();
        $printer->close();

        // 4. Retornar los bytes en Base64 a React
        return response()->json([
            'success' => true,
            'ticket_base64' => base64_encode($datosRaw)
        ]);
    }
}
