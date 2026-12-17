import { useState } from "react";
import Modal from "@/Components/Modal";
import SecondaryButton from "@/Components/SecondaryButton";
import { apiFetch } from "@/Helpers/apiFetch";

// Tras dar de alta un jefe, propone cambiar el jefe inmediato (anajef) de los
// empleados activos de sus areas. Solo se actualizan los que queden marcados.
export default function ActualizarJefeAreaModal({ jefe, propuesta, onClose }) {
    const empleados = propuesta?.empleados || [];
    const [seleccionados, setSeleccionados] = useState(() =>
        empleados.map((e) => e.anacod)
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const toggle = (anacod) =>
        setSeleccionados((prev) =>
            prev.includes(anacod)
                ? prev.filter((a) => a !== anacod)
                : [...prev, anacod]
        );

    const todos = seleccionados.length === empleados.length;

    const confirmar = async () => {
        if (seleccionados.length === 0) {
            onClose();
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const res = await apiFetch(
                route("empleados.actualizar-jefe-area", jefe.anacod),
                { method: "POST", body: { anacods: seleccionados } }
            );
            onClose();
            Swal.fire({
                title: "Listo",
                text: `Se actualizo el jefe de ${res?.actualizados ?? seleccionados.length} empleado(s).`,
                icon: "success",
                timer: 2500,
            });
        } catch (e) {
            setError(e.message || "No se pudo actualizar el jefe de los empleados.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal show={empleados.length > 0} maxWidth="2xl" closeable={!loading} onClose={onClose}>
            <div className="p-6">
                <h2 className="text-lg font-semibold text-gray-900">
                    ¿Actualizar el jefe de los empleados del area?
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    {jefe.ananam} ({jefe.anacod}) es el nuevo jefe de{" "}
                    <strong>{(propuesta.areas || []).join(", ")}</strong>.
                    Los empleados marcados pasaran a tenerlo como jefe inmediato.
                </p>

                {(propuesta.jefes_reemplazados || []).length > 0 && (
                    <p className="mt-2 text-sm text-yellow-800 bg-yellow-50 border border-yellow-200 rounded px-3 py-2">
                        Reemplaza a:{" "}
                        {propuesta.jefes_reemplazados
                            .map((j) => `${j.ananam} (${j.anacod})`)
                            .join(", ")}
                    </p>
                )}

                <div className="mt-4 max-h-80 overflow-y-auto border rounded">
                    <table className="min-w-full text-sm">
                        <thead className="bg-gray-50 sticky top-0">
                            <tr>
                                <th className="px-3 py-2 text-left">
                                    <input
                                        type="checkbox"
                                        checked={todos}
                                        onChange={() =>
                                            setSeleccionados(
                                                todos ? [] : empleados.map((e) => e.anacod)
                                            )
                                        }
                                    />
                                </th>
                                <th className="px-3 py-2 text-left">Empleado</th>
                                <th className="px-3 py-2 text-left">Area</th>
                                <th className="px-3 py-2 text-left">Jefe actual</th>
                            </tr>
                        </thead>
                        <tbody>
                            {empleados.map((e) => (
                                <tr key={e.anacod} className="border-t">
                                    <td className="px-3 py-1">
                                        <input
                                            type="checkbox"
                                            checked={seleccionados.includes(e.anacod)}
                                            onChange={() => toggle(e.anacod)}
                                        />
                                    </td>
                                    <td className="px-3 py-1">
                                        {e.ananam} <span className="text-gray-500">({e.anacod})</span>
                                    </td>
                                    <td className="px-3 py-1">{e.anarea}</td>
                                    <td className="px-3 py-1">{e.anajef || "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

                <div className="mt-6 flex justify-end gap-3">
                    <SecondaryButton onClick={onClose} disabled={loading}>
                        No, dejar como esta
                    </SecondaryButton>
                    <button
                        className="px-4 py-2 bg-blue-500 hover:bg-blue-700 text-white rounded-md text-sm disabled:opacity-50"
                        onClick={confirmar}
                        disabled={loading || seleccionados.length === 0}
                    >
                        {loading
                            ? "Actualizando..."
                            : `Actualizar ${seleccionados.length} empleado(s)`}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
