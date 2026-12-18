<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Empleado extends Model {
    protected $connection = 'san';
    public $timestamps = false;
    public $id = false;
    protected $primaryKey = 'anacod';
    public $incrementing = false;
    protected $table = 'aplicaciones.pro_anacod';
    protected $fillable = [
        'anacod',
        'ananam',
        'anamai',
        'anasta',
        'anaprf',
        'anapai',
        'anatel',
        'anarad',
        'anajef',
        'anarea',
        'folcod',
        'anaext',
        'anatip',
        'anaimg',
        'anapos',
        'anasuc',
        'anames',
        'anadia',
        'telreg',
        'teltip',
        'segundo_jefe',
        'fecha_ingreso',
        'fecha_baja',
        'lider_area',
        'folcodreal',
        'horario_id',
        'freelance'
    ];

    public static function empleados() {
        $empleados = DB::connection( 'san' )->select( "select a.*, h.nombre as horario from aplicaciones.pro_anacod a left join aplicaciones.pro_horarios h on h.id = a.horario_id where anatip = 'U' ;
        " );
        return $empleados;
    }

    public static function jefes() {
        $jefes = DB::connection( 'san' )->select( "SELECT DISTINCT anajef FROM aplicaciones.pro_anacod WHERE anasta='A' AND anatip='U'" );
        return $jefes;
    }

    public static function areas() {
        $areas = DB::connection( 'san' )->select( "SELECT DISTINCT anarea FROM aplicaciones.pro_anacod WHERE anasta='A' AND anatip='U'" );
        return $areas;
    }

    /**
     * Jefe activo actual de un area.
     *
     * pro_anacod no guarda quien es jefe, asi que se deduce de anajef: entre los
     * empleados activos del area, se agrupan por su jefe (que tambien debe estar
     * activo) y se toma el que tiene mas empleados a cargo. Cuenta como jefe del
     * area solo si pertenece a ella o si tiene a cargo a mas de la mitad del area;
     * asi un gerente de otra area que solo supervisa al jefe no se confunde con el.
     *
     * @return array{anacod:string,ananam:string,anarea:string,a_cargo:int}|null
     */
    public static function jefeActualDeArea( string $area ): ?array {
        $area = strtoupper( trim( $area ) );
        if ( $area === '' ) {
            return null;
        }

        $total = (int) DB::connection( 'san' )->selectOne(
            "SELECT COUNT(*) AS total FROM aplicaciones.pro_anacod
             WHERE UPPER(TRIM(anarea)) = ? AND anasta = 'A' AND anatip = 'U'",
            [ $area ]
        )->total;

        $candidatos = DB::connection( 'san' )->select(
            "SELECT j.anacod, j.ananam, j.anarea, COUNT(*) AS a_cargo
             FROM aplicaciones.pro_anacod e
             JOIN aplicaciones.pro_anacod j
               ON UPPER(TRIM(j.anacod)) = UPPER(TRIM(e.anajef))
              AND j.anasta = 'A' AND j.anatip = 'U'
             WHERE UPPER(TRIM(e.anarea)) = ? AND e.anasta = 'A' AND e.anatip = 'U'
               AND UPPER(TRIM(e.anacod)) <> UPPER(TRIM(e.anajef))
             GROUP BY j.anacod, j.ananam, j.anarea
             ORDER BY a_cargo DESC",
            [ $area ]
        );

        foreach ( $candidatos as $c ) {
            $esDelArea = strtoupper( trim( (string) $c->anarea ) ) === $area;
            if ( $esDelArea || $c->a_cargo * 2 > $total ) {
                return [
                    'anacod' => trim( $c->anacod ),
                    'ananam' => $c->ananam,
                    'anarea' => trim( (string) $c->anarea ),
                    'a_cargo' => (int) $c->a_cargo,
                ];
            }
        }

        return null;
    }

    /**
     * Jefe activo por area para una lista de areas: [area => jefe|null].
     */
    public static function jefesActualesDeAreas( array $areas ): array {
        $resultado = [];
        foreach ( array_unique( array_filter( array_map( fn( $a ) => strtoupper( trim( (string) $a ) ), $areas ) ) ) as $area ) {
            $resultado[ $area ] = self::jefeActualDeArea( $area );
        }
        return $resultado;
    }

    /**
     * Empleados activos de las areas indicadas, para proponer cambiarles el jefe.
     */
    public static function empleadosActivosDeAreas( array $areas, array $excluir = [] ): array {
        $areas = array_values( array_unique( array_filter( array_map( fn( $a ) => strtoupper( trim( (string) $a ) ), $areas ) ) ) );
        if ( empty( $areas ) ) {
            return [];
        }
        $excluir = array_values( array_filter( array_map( fn( $a ) => strtoupper( trim( (string) $a ) ), $excluir ) ) );

        $sql = "SELECT anacod, ananam, anarea, anajef FROM aplicaciones.pro_anacod
                WHERE anasta = 'A' AND anatip = 'U'
                  AND UPPER(TRIM(anarea)) IN (" . implode( ',', array_fill( 0, count( $areas ), '?' ) ) . ")";
        $bindings = $areas;
        if ( ! empty( $excluir ) ) {
            $sql .= " AND UPPER(TRIM(anacod)) NOT IN (" . implode( ',', array_fill( 0, count( $excluir ), '?' ) ) . ")";
            $bindings = array_merge( $bindings, $excluir );
        }
        $sql .= " ORDER BY anarea, ananam";

        return array_map( fn( $r ) => [
            'anacod' => trim( $r->anacod ),
            'ananam' => $r->ananam,
            'anarea' => trim( (string) $r->anarea ),
            'anajef' => $r->anajef !== null ? trim( $r->anajef ) : null,
        ], DB::connection( 'san' )->select( $sql, $bindings ) );
    }

    /**
     * Permisos automaticos de aprobacion de ofertas por area de jefatura
     * (cliente.pro_aprobadores_ofertas). Las demas areas se asignan a mano.
     *  - DIG (Direccion General): rango A en todos los paises.
     *  - VTS (Jefatura de Ventas): rango B en el pais del empleado.
     */
    public const APROBADORES_OFERTAS_POR_AREA = [
        'DIG' => [ 'rango' => 'A', 'paises' => [ 'SV', 'GT' ] ],
        'VTS' => [ 'rango' => 'B', 'paises' => null ],
    ];

    /**
     * Asigna los permisos de aprobacion de ofertas que corresponden a las areas
     * de jefatura. No duplica filas: si ya existe la combinacion la reactiva.
     *
     * @return array<int, array{pais:string,rango_code:string,accion:string}>
     */
    public static function asignarAprobadorOfertas( string $anacod, string $paisEmpleado, array $areas ): array {
        $anacod = strtoupper( trim( $anacod ) );
        $paisEmpleado = strtoupper( trim( $paisEmpleado ) );

        $permisos = [];
        foreach ( $areas as $area ) {
            $regla = self::APROBADORES_OFERTAS_POR_AREA[ strtoupper( trim( (string) $area ) ) ] ?? null;
            if ( ! $regla ) {
                continue;
            }
            foreach ( $regla['paises'] ?? [ $paisEmpleado ] as $pais ) {
                $permisos[ "{$pais}|{$regla['rango']}" ] = [ $pais, $regla['rango'] ];
            }
        }
        if ( empty( $permisos ) || $anacod === '' ) {
            return [];
        }

        return DB::connection( 'san' )->transaction( function () use ( $anacod, $permisos ) {
            $db = DB::connection( 'san' );
            $resultado = [];
            foreach ( $permisos as [ $pais, $rango ] ) {
                $existente = $db->selectOne(
                    'SELECT id, activo FROM cliente.pro_aprobadores_ofertas
                     WHERE UPPER(TRIM(anacod)) = ? AND pais = ? AND rango_code = ?
                     ORDER BY activo DESC, id LIMIT 1',
                    [ $anacod, $pais, $rango ]
                );
                if ( ! $existente ) {
                    $db->insert(
                        'INSERT INTO cliente.pro_aprobadores_ofertas (pais, anacod, rango_code, activo) VALUES (?, ?, ?, true)',
                        [ $pais, $anacod, $rango ]
                    );
                    $accion = 'asignado';
                } elseif ( ! $existente->activo ) {
                    $db->update(
                        'UPDATE cliente.pro_aprobadores_ofertas SET activo = true, updated_at = now() WHERE id = ?',
                        [ $existente->id ]
                    );
                    $accion = 'reactivado';
                } else {
                    $accion = 'ya existia';
                }
                $resultado[] = [ 'pais' => $pais, 'rango_code' => $rango, 'accion' => $accion ];
            }
            return $resultado;
        } );
    }

    /**
     * Borra todos los permisos de aprobacion de ofertas de un empleado.
     * Devuelve las filas borradas para dejarlas en el log.
     */
    public static function quitarAprobadorOfertas( string $anacod ): array {
        $anacod = strtoupper( trim( $anacod ) );
        if ( $anacod === '' ) {
            return [];
        }
        return DB::connection( 'san' )->transaction( function () use ( $anacod ) {
            $db = DB::connection( 'san' );
            $filas = $db->select(
                'SELECT id, pais, anacod, rango_code, activo FROM cliente.pro_aprobadores_ofertas WHERE UPPER(TRIM(anacod)) = ?',
                [ $anacod ]
            );
            if ( ! empty( $filas ) ) {
                $db->delete(
                    'DELETE FROM cliente.pro_aprobadores_ofertas WHERE id IN (' . implode( ',', array_fill( 0, count( $filas ), '?' ) ) . ')',
                    array_map( fn( $f ) => $f->id, $filas )
                );
            }
            return array_map( fn( $f ) => (array) $f, $filas );
        } );
    }

    public static function posiciones() {
        $posiciones = DB::connection( 'san' )->select( "SELECT DISTINCT anapos FROM aplicaciones.pro_anacod WHERE anasta='A' AND anatip='U'" );
        return $posiciones;
    }

    public static function asignarRolesSan( $request ) {
        $anacod = $request->input( 'anacod' ) ?? null;
        $isBoss = $request->input( 'isBoss' ) ?? false;
        $pais = $request->input( 'anapai' );
        $jefaturas = $request->input( 'jefaturas' ) ?? [];
        $anarea = $request[ 'anarea' ];
        if ( $anacod == null ) {
            return;
        }
        if ( $isBoss ) {
            $palabrasConComillas = array_map( function( $p ) {
                return "'" . $p . "'";
            }
            , $jefaturas );
            // Unir los elementos con comas y espacios
            $areas = implode( ', ', $palabrasConComillas );
            $consulta = "INSERT INTO aplicaciones.pro_usrrol (codana, codrol) SELECT '$anacod', codrol FROM aplicaciones.pro_areas_roles WHERE anarea IN ($areas) AND jefe = true AND anapai ='$pais' GROUP BY codrol";
        } else {
            $consulta = "INSERT INTO aplicaciones.pro_usrrol (codana, codrol) SELECT '$anacod', codrol FROM aplicaciones.pro_areas_roles WHERE anarea IN ('$anarea') AND jefe = false AND anapai ='$pais' GROUP BY codrol";
        }
        return DB::connection( 'san' )->insert( $consulta );
    }

    public static function asignarSuplementarios( $request ) {
        $anacod = $request->input( 'anacod' ) ?? null;
        $isBoss = $request->input( 'isBoss' ) ?? false;
        $jefaturas = $request->input( 'jefaturas' ) ?? [];
        $anarea = $request[ 'anarea' ];
        if ( $anacod == null ) {
            return;
        }
        if ( $isBoss ) {
            $palabrasConComillas = array_map( function( $p ) {
                return "'" . $p . "'";
            }
            , $jefaturas );
            // Unir los elementos con comas y espacios
            $areas = implode( ', ', $palabrasConComillas );
            $consulta = "INSERT INTO cliente.pro_supaut (supcod, anacod) SELECT suplementario_id, '$anacod' FROM cliente.pro_areas_suplementarios WHERE area IN ($areas) AND jefe= true GROUP BY suplementario_id;";
        } else {
            $consulta = "INSERT INTO cliente.pro_supaut (supcod, anacod) SELECT suplementario_id, '$anacod' FROM cliente.pro_areas_suplementarios WHERE area IN ('$anarea') AND jefe= false GROUP BY suplementario_id;";
        }
        return DB::connection( 'san' )->insert( $consulta );
    }

    public static function asignarReportes( $request ) {

        $anacod = $request->input( 'anacod' ) ?? null;
        $isBoss = $request->input( 'isBoss' ) ?? false;
        $jefaturas = $request->input( 'jefaturas' ) ?? [];
        $anarea = $request[ 'anarea' ];
        if ( $anacod == null ) {
            return;
        }
        if ( $isBoss ) {
            $palabrasConComillas = array_map( function( $p ) {
                return "'" . $p . "'";
            }
            , $jefaturas );
            // Unir los elementos con comas y espacios
            $areas = implode( ', ', $palabrasConComillas );
            $consulta = "INSERT INTO reportes.pro_repxru (repids, usrrol, stacod, usrtra, fectrx) SELECT reporte_id, '$anacod', 'A', 'AWCRUZ', CURRENT_TIMESTAMP FROM reportes.pro_areas_reportes WHERE area IN ($areas) AND jefe= true GROUP BY reporte_id";
        } else {
            $consulta = "INSERT INTO reportes.pro_repxru (repids, usrrol, stacod, usrtra, fectrx) SELECT reporte_id, '$anacod', 'A', 'AWCRUZ', CURRENT_TIMESTAMP FROM reportes.pro_areas_reportes WHERE area IN ('$anarea') AND jefe= false GROUP BY reporte_id";
        }
        return DB::connection( 'san' )->insert( $consulta );
    }

    public function getImei($folcod)
    {
        $result = DB::connection('san')->select("SELECT eqpser from cliente.pro_foleqp where folcod = $folcod and eqptip='E'");
        return collect($result)->first(); //si no hay retorna null
    }

    use HasFactory;
}