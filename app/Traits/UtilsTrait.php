<?php
namespace App\Traits;
use App\Models\Configuration;

trait UtilsTrait {
    public function fixNumber($value): string {
        if ($value === '0' || $value === '00') {
            return $value;
        }
        $valueInt = (int) $value;
        return ($valueInt > 0 && $valueInt < 10 && strlen((string)$value) === 1)
            ? '0' . $value
            : (string)$value;
    }

    public function config($values = [], $single = false)
    {
        $result = [];
        if (empty($values)) {
            // Si $values es [] o null, obtener todos los registros
            $configRows = Configuration::all();
        } else {
            // Si $values contiene datos, obtener solo los registros seleccionados
            $configRows = Configuration::whereIn('action', $values)->get();
        }

        foreach ($configRows as $row) {
            $result[$row->action] = $row;
        }

        // Si solo se solicitó un valor, devolver solo ese valor (como string), NO array
        if (is_array($values) && count($values) === 1 && array_key_exists($values[0], $result)) {
            return $result[$values[0]];
        }

        // Si se va a mostrar en consola (por ejemplo, usando $this->info()), devolver json_encode para evitar "Array to string conversion"
        if (app()->runningInConsole() && !$single) {
            return json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        }

        return $result;
    }
}
