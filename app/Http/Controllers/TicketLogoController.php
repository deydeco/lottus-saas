<?php
namespace App\Http\Controllers;
use Illuminate\Support\Facades\Auth;
use Illuminate\Http\Request;
use Exception;

class TicketLogoController extends Controller
{
    public function centrarLogo(Request $request)
    {
        $request->validate([
            'logo' => 'required|image|mimes:jpeg,png,jpg,gif|max:2048',
            'ancho_papel' => 'nullable|integer|in:184,288,384,576'
        ]);

        try {
            $file = $request->file('logo');
            $rutaImagen = $file->getRealPath();
            $anchoPapel = $request->input('ancho_papel', 384);
            $altoMaximo = 96; // Límite máximo de alto en píxeles

            // 1. Cargar la imagen original
            $info = getimagesize($rutaImagen);
            if ($info === false) {
                return response()->json(['success' => false, 'error' => 'El archivo no es una imagen válida.'], 400);
            }

            $mime = $info['mime'];
            switch ($mime) {
                case 'image/jpeg': $imagenOriginal = imagecreatefromjpeg($rutaImagen); break;
                case 'image/png': $imagenOriginal = imagecreatefrompng($rutaImagen); break;
                case 'image/gif': $imagenOriginal = imagecreatefromgif($rutaImagen); break;
                default: return response()->json(['success' => false, 'error' => 'Formato no soportado.'], 400);
            }

            $anchoOriginal = imagesx($imagenOriginal);
            $altoOriginal = imagesy($imagenOriginal);

            // 2. Redimensionar proporcionalmente si excede el ancho del papel o el alto máximo de 128px
            if ($anchoOriginal > $anchoPapel || $altoOriginal > $altoMaximo) {
                $ratioAncho = $anchoPapel / $anchoOriginal;
                $ratioAlto = $altoMaximo / $altoOriginal;

                // Usamos el factor más restrictivo para que la imagen quepa perfectamente
                $ratio = min($ratioAncho, $ratioAlto);

                $nuevoAncho = floor($anchoOriginal * $ratio);
                $nuevoAlto = floor($altoOriginal * $ratio);

                $imagenRedimensionada = imagecreatetruecolor($nuevoAncho, $nuevoAlto);
                imagealphablending($imagenRedimensionada, false);
                imagesavealpha($imagenRedimensionada, true);

                imagecopyresampled($imagenRedimensionada, $imagenOriginal, 0, 0, 0, 0, $nuevoAncho, $nuevoAlto, $anchoOriginal, $altoOriginal);
                imagedestroy($imagenOriginal);
                $imagenOriginal = $imagenRedimensionada;
                $anchoOriginal = $nuevoAncho;
                $altoOriginal = $nuevoAlto;
            }

            // 3. Crear el lienzo final con el ancho total del papel y el alto de la imagen ajustada
            $lienzo = imagecreatetruecolor($anchoPapel, $altoOriginal);
            $blanco = imagecolorallocate($lienzo, 255, 255, 255);
            imagefilledrectangle($lienzo, 0, 0, $anchoPapel, $altoOriginal, $blanco);

            imagealphablending($lienzo, true);
            imagesavealpha($lienzo, true);

            // 4. Calcular la posición X para centrar el logo horizontalmente
            $posX = floor(($anchoPapel - $anchoOriginal) / 2);
            imagecopy($lienzo, $imagenOriginal, $posX, 0, 0, 0, $anchoOriginal, $altoOriginal);

            // 5. Generar bytes de la imagen resultante
            ob_start();
            imagepng($lienzo);
            $bytesImagenFinal = ob_get_clean();

            imagedestroy($imagenOriginal);
            imagedestroy($lienzo);

            // 6. Guardar en resources/img/logos_client
            $carpetaDestino = base_path('resources/img/logos_client');

            if (!file_exists($carpetaDestino)) {
                mkdir($carpetaDestino, 0775, true);
            }

            $nombreArchivo = Auth::user()->id . '.png';
            $rutaCompletaArchivo = $carpetaDestino . '/' . $nombreArchivo;

            file_put_contents($rutaCompletaArchivo, $bytesImagenFinal);

            // 7. Respuesta JSON final
            $base64Image = 'data:image/png;base64,' . base64_encode($bytesImagenFinal);

            return response()->json([
                'success' => true,
                'message' => 'Logo redimensionado (máx 128px de alto), centrado y guardado con éxito.',
                'archivo_guardado' => 'resources/img/logos_client/' . $nombreArchivo,
                'imagen_base64' => $base64Image
            ]);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
