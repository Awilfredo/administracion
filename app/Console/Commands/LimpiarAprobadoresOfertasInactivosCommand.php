<?php

namespace App\Console\Commands;

use App\Models\Empleado;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class LimpiarAprobadoresOfertasInactivosCommand extends Command
{
    protected $signature = 'aprobadores-ofertas:limpiar-inactivos
                            {--dry-run : Solo mostrar lo que borraria, sin escribir.}';

    protected $description = 'Borra de cliente.pro_aprobadores_ofertas los permisos de empleados dados de baja (anasta distinto de A) o que no existen.';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');

        $filas = DB::connection('san')->select(
            "SELECT p.id, p.pais, p.anacod, p.rango_code, p.activo, a.anasta
             FROM cliente.pro_aprobadores_ofertas p
             LEFT JOIN aplicaciones.pro_anacod a ON UPPER(TRIM(a.anacod)) = UPPER(TRIM(p.anacod))
             WHERE a.anacod IS NULL OR a.anasta <> 'A'
             ORDER BY p.anacod, p.pais, p.rango_code"
        );

        if (empty($filas)) {
            $this->info('No hay permisos de empleados inactivos.');
            return self::SUCCESS;
        }

        $this->table(
            ['id', 'pais', 'anacod', 'rango', 'activo', 'anasta'],
            array_map(fn ($f) => [$f->id, $f->pais, $f->anacod, $f->rango_code, $f->activo ? 'si' : 'no', $f->anasta ?? '(no existe)'], $filas)
        );

        if ($dryRun) {
            $this->warn(count($filas) . ' fila(s) se borrarian. [DRY-RUN] No se escribio nada.');
            return self::SUCCESS;
        }

        $borradas = 0;
        foreach (array_unique(array_map(fn ($f) => $f->anacod, $filas)) as $anacod) {
            $res = Empleado::quitarAprobadorOfertas($anacod);
            $borradas += count($res);
            Log::info('Empleados: permisos de aprobacion de ofertas borrados (limpieza de inactivos)', [
                'anacod' => $anacod,
                'filas' => $res,
            ]);
        }

        $this->info("{$borradas} fila(s) borradas.");
        return self::SUCCESS;
    }
}
