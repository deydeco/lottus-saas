<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class DownloadImagesController extends Controller
{
    public function downloadAnimalImages()
    {
        set_time_limit(0);

        // Incrementa el límite de memoria para no agotar la RAM manipulando imágenes en GD
        ini_set('memory_limit', '512M');
        // Crear array de imágenes desde 01.jpg hasta 75.jpg (origen en jpg, destino en png)
        $images = [];
        // Agregamos 0.jpg y 00.jpg al arreglo
        $images[] = "0.jpg";
        $images[] = "00.jpg";
        for ($i = 1; $i <= 99; $i++) {
            $number = str_pad($i, 2, '0', STR_PAD_LEFT);
            $images[] = "{$number}.jpg";
        }

        $savePath = public_path('imgNumber');
        $minPath = $savePath . DIRECTORY_SEPARATOR . 'min';

        // Crear las carpetas si no existen
        if (!is_dir($savePath)) {
            mkdir($savePath, 0755, true);
        }
        if (!is_dir($minPath)) {
            mkdir($minPath, 0755, true);
        }

        $downloaded = [];
        $errors = [];

        foreach ($images as $img) {

            $url = "https://www.selvaplus.com/images/animalitos/$img";
            // Cambiamos la extensión a .png para el guardado local
            $filenameWithoutExt = pathinfo($img, PATHINFO_FILENAME);
            $pngFilename = $filenameWithoutExt . '.png';

            $destination = $savePath . DIRECTORY_SEPARATOR . $pngFilename;
            $thumbDestination = $minPath . DIRECTORY_SEPARATOR . $pngFilename;

            try {
                // Descargar la imagen (el origen siempre está en .jpg)
                $imageContent = @file_get_contents($url);
                if ($imageContent === false) {
                    $errors[] = "No se pudo descargar: $img";
                    continue;
                }

                // Guardar la imagen como temporal para manipularla e inmediatamente borrar, o convertir directamente en memoria
                // Cargar la imagen en memoria como JPEG
                $image = @imagecreatefromstring($imageContent);
                if (!$image) {
                    $errors[] = "No se pudo abrir para convertir a PNG: $img";
                    continue;
                }

                // Guardar la imagen original como PNG
                if (!imagepng($image, $destination)) {
                    $errors[] = "No se pudo guardar localmente como PNG: $pngFilename";
                    imagedestroy($image);
                    continue;
                }

                // Crear miniatura 120x120
                $thumbWidth = 120;
                $thumbHeight = 120;

                // Obtener tamaño original
                $width = imagesx($image);
                $height = imagesy($image);

                // Crear recurso de la miniatura
                $thumbnail = imagecreatetruecolor($thumbWidth, $thumbHeight);
                // Rellenar con fondo blanco
                $white = imagecolorallocate($thumbnail, 255, 255, 255);
                imagefill($thumbnail, 0, 0, $white);

                // Calcular proporciones para mantener aspect ratio
                $aspectRatio = $width / $height;
                $thumbAspectRatio = $thumbWidth / $thumbHeight;

                if ($aspectRatio > $thumbAspectRatio) {
                    // Imagen más ancha
                    $newWidth = $thumbWidth;
                    $newHeight = intval($thumbWidth / $aspectRatio);
                } else {
                    // Imagen más alta
                    $newHeight = $thumbHeight;
                    $newWidth = intval($thumbHeight * $aspectRatio);
                }

                $dst_x = intval(($thumbWidth - $newWidth) / 2);
                $dst_y = intval(($thumbHeight - $newHeight) / 2);

                // Copiar y redimensionar a la miniatura
                imagecopyresampled(
                    $thumbnail,
                    $image,
                    $dst_x, $dst_y,
                    0, 0,
                    $newWidth, $newHeight,
                    $width, $height
                );

                // Guardar miniatura en PNG
                if (!imagepng($thumbnail, $thumbDestination)) {
                    $errors[] = "No se pudo guardar miniatura PNG de: $pngFilename";
                }

                // Liberar recursos
                imagedestroy($image);
                imagedestroy($thumbnail);

                $downloaded[] = $pngFilename;
            } catch (\Exception $e) {
                $errors[] = "Error con $img: " . $e->getMessage();
            }
        }

        return response()->json([
            'success' => count($errors) === 0,
            'downloaded' => $downloaded,
            'errors' => $errors,
        ]);
    }
}
