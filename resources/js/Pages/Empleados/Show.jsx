import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { router } from "@inertiajs/react";
import { useEffect, useState } from "react";
import SanForm from "./Partials/SanForm";
import EditIcon from "@/Components/EditIcon";
import Modal from "@/Components/Modal";
import TextInput from "@/Components/TextInput";
import { ManejoFechas } from "@/Helpers/ManejoFechas";
import DangerButton from "@/Components/DangerButton";
import SecondaryButton from "@/Components/SecondaryButton";
import BackEmpleados from "./components/BackEmpleados";
import ActualizarJefeAreaModal from "./components/ActualizarJefeAreaModal";
import PerfilAplicaciones from "@/Components/PerfilAplicaciones";
import Nav from "./Partials/Nav";
import AprobadorTemporalModal from "@/Components/AprobadorTemporalModal";
import AsignarAprobadorModal from "@/Components/AsignarAprobadorModal";
import { apiFetch } from "@/Helpers/apiFetch";
import { showAprobadorSummary } from "@/Helpers/aprobadorSummary";

const ShowEmpleado = ({
    auth,
    empleado,
    anacods,
    jefes,
    areas,
    posiciones,
    horarios,
    redControl,
    mensajeria,
    presupuesto = null,
    presupuestoRemote = null,
    presupuestoRemoteChecked = false,
    presupuestoRemoteError = null,
    presupuestosCentrosCosto = [],
    ultimasAcciones = [],
    aprobadoresTemporales = [],
    presupuestosCuentas = [],
    presupuestosWarning = null,
    propuestaJefe = null,
    aprobadorOfertas = null,
}) => {
    const [disabled, setDisabled] = useState(true);
    const [propuestaJefeAbierta, setPropuestaJefeAbierta] = useState(!!propuestaJefe);
    const defaultData = {
        anacod: empleado.anacod ? empleado.anacod : "", // Validación
        ananam: empleado.ananam ? empleado.ananam : "",
        anapas: empleado.anapas ? empleado.anapas : "",
        anapai: empleado.anapai ? empleado.anapai : "",
        anamai: empleado.anamai ? empleado.anamai : "",
        anatel: empleado.anatel ? empleado.anatel : "",
        anarea: empleado.anarea ? empleado.anarea : "",
        anarad: empleado.anarad ? empleado.anarad : "",
        anajef: empleado.anajef ? empleado.anajef : "",
        folcod: empleado.folcod ? empleado.folcod : "",
        folcodreal: empleado.folcodreal ? empleado.folcodreal : "",
        anaext: empleado.anaext ? empleado.anaext : "",
        anapos: empleado.anapos ? empleado.anapos : "",
        anames: empleado.anames ? empleado.anames : "",
        anadia: empleado.anadia ? empleado.anadia : "",
        fecha_ingreso: empleado.fecha_ingreso ? empleado.fecha_ingreso : "",
        horario_id: empleado.horario_id ? empleado.horario_id : "",
        lider_area: empleado.lider_area ? empleado.lider_area : "",
        freelance: empleado.freelance ? empleado.freelance : "",
    };
    const [data, setData] = useState(defaultData);
    const [errors, setErrors] = useState({});
    const [presupuestosCcCuentas, setPresupuestosCcCuentas] = useState(() => {
        const remote = Array.isArray(presupuestoRemote?.cc_cuentas) ? presupuestoRemote.cc_cuentas : null;
        const local = Array.isArray(presupuesto?.cc_cuentas) ? presupuesto.cc_cuentas : null;
        return (remote && remote.length > 0) ? remote : (local || []);
    });
    const [preview, setPreview] = useState(null);
    const [foto, setFoto] = useState([]);
    const [fotoPerfil, setFotoPerfil] = useState(
        `http://172.17.10.31/img/user/${empleado.anaimg}?${Date.now()}`
    );
    const { fechaActual } = ManejoFechas();
    const [fechaBaja, setFechaBaja] = useState(fechaActual());
    const [showBaja, setShowBaja] = useState(false);
    const [bajaAprobadorModal, setBajaAprobadorModal] = useState({ open: false, loading: false, error: null });
    const [bajaAprobadorCheck, setBajaAprobadorCheck] = useState(null);
    const [showAprobadorManual, setShowAprobadorManual] = useState(false);
    const [aprobadorManualCcCuentas, setAprobadorManualCcCuentas] = useState([]);
    const [aprobadorManualLoading, setAprobadorManualLoading] = useState(false);
    const { formatDate } = ManejoFechas();
    console.log(redControl);
    console.log(mensajeria);

    // Función para manejar cambios en los inputs
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setData({ ...data, [name]: value });
    };

    useEffect(() => {
        if (showAprobadorManual && aprobadorManualCcCuentas.length === 0 && empleado?.anacod) {
            setAprobadorManualLoading(true);
            apiFetch(route("empleados.aprobadores.index", { anacod: empleado.anacod }))
                .then((json) => {
                    setAprobadorManualCcCuentas(json.cc_cuentas || []);
                })
                .catch((e) => console.error(e))
                .finally(() => setAprobadorManualLoading(false));
        }
    }, [showAprobadorManual, empleado?.anacod]);

    // Función para guardar cambios
    const handleSave = () => {
        const postData = {
            ...empleado,
            anacod: data.anacod ? data.anacod : null, // Validación
            ananam: data.ananam ? data.ananam : null,
            anapas: data.anapas ? data.anapas : null,
            anapai: data.anapai ? data.anapai : null,
            anamai: data.anamai ? data.anamai : null,
            anatel: data.anatel ? data.anatel : null,
            anarea: data.anarea ? data.anarea : null,
            anarad: data.anarad ? data.anarad : null,
            anajef: data.anajef ? data.anajef : null,
            folcod: data.folcod ? data.folcod : null,
            folcodreal: data.folcodreal ? data.folcodreal : null,
            anaext: data.anaext ? data.anaext : null,
            anapos: data.anapos ? data.anapos : null,
            anames: data.anames ? data.anames : null,
            anadia: data.anadia ? data.anadia : null,
            fecha_ingreso: data.fecha_ingreso ? data.fecha_ingreso : null,
            horario_id: data.horario_id ? data.horario_id : null,
            lider_area: data.lider_area ? data.lider_area : null,
            freelance: data.freelance ? data.freelance : null,
            presupuestos_cc_cuentas: presupuesto?.presupuestos_user_id ? presupuestosCcCuentas : undefined,
        };
        console.log(postData);
        router.patch(
            route("empleados.update", { anacod: empleado.anacod }),
            postData,
            {
                preserveState: false,
                onError: (errors) => {
                    setErrors(errors);
                    console.log(errors);
                },
                onSuccess: () => {
                    setDisabled(true);
                    Swal.fire({
                        title: "¡Éxito!",
                        text: "Se ha actualizado el empleado con éxito",
                        icon: "success",
                        timmer: 2500,
                    });
                },
            }
        );
    };

    const handleRetryPresupuesto = () => {
        if (!presupuesto) return;
        const ccCuentas = (presupuesto.cc_cuentas && presupuesto.cc_cuentas.length > 0)
            ? presupuesto.cc_cuentas
            : presupuestosCcCuentas;
        if (!ccCuentas || ccCuentas.length === 0) {
            Swal.fire({
                title: "Sin combinaciones",
                text: "Este empleado no tiene combinaciones cc/cuenta almacenadas. Edite el empleado para asignarlas y vuelva a intentarlo.",
                icon: "warning",
            });
            return;
        }
        router.post(
            route("empleados.presupuesto.retry", { anacod: empleado.anacod }),
            { presupuestos_cc_cuentas: ccCuentas },
            {
                preserveState: false,
                onSuccess: () => {
                    Swal.fire({
                        title: "Reintento enviado",
                        text: "Se intentó crear el usuario en Presupuestos nuevamente.",
                        icon: "success",
                        timer: 2500,
                    });
                },
                onError: (errors) => {
                    const msg = errors?.presupuesto?.[0] || errors?.message || "No se pudo reintentar.";
                    Swal.fire({ title: "Error", text: msg, icon: "error" });
                },
            }
        );
    };

    const handleLinkPresupuesto = () => {
        router.post(
            route("empleados.presupuesto.link", { anacod: empleado.anacod }),
            {},
            {
                preserveState: false,
                onSuccess: () => {
                    Swal.fire({
                        title: "Vinculado",
                        text: "El empleado fue vinculado al usuario de Presupuestos.",
                        icon: "success",
                        timer: 2500,
                    });
                },
                onError: (errors) => {
                    const msg = errors?.presupuesto?.[0] || errors?.message || "No se pudo vincular.";
                    Swal.fire({ title: "Error", text: msg, icon: "error" });
                },
            }
        );
    };

    const renderPresupuestoCard = () => {
        const found = presupuestoRemoteChecked && presupuestoRemote && presupuestoRemote.id;
        const notFound = presupuestoRemoteChecked && !presupuestoRemote;
        const remoteRoles = Array.isArray(presupuestoRemote?.roles) ? presupuestoRemote.roles : [];
        const remoteCcCuentas = Array.isArray(presupuestoRemote?.cc_cuentas) ? presupuestoRemote.cc_cuentas : [];
        const isError = presupuesto?.sync_status === "error";
        const hasEmailConflict = presupuesto?.hasEmailConflict;
        const totalCuentas = remoteCcCuentas.length;
        const totalCcs = new Set(remoteCcCuentas.map((r) => r.centro_costo_id)).size;

        return (
            <div className="bg-white p-5 mt-6 rounded-lg shadow">
                <div className="flex justify-between items-center mb-3">
                    <div>
                        <p className="text-lg font-semibold">Presupuestos</p>
                        <hr className="h-1 mt-2 bg-blue-800" />
                    </div>
                    <div className="flex items-center gap-2">
                        {presupuestoRemoteChecked && (
                            <span
                                className={
                                    "px-3 py-1 rounded-full text-xs font-semibold " +
                                    (found
                                        ? "bg-green-100 text-green-700"
                                        : "bg-gray-200 text-gray-700")
                                }
                            >
                                {found ? "Activo en Presupuestos" : "No existe en Presupuestos"}
                            </span>
                        )}
                        <a
                            href={route("empleados.presupuesto", { anacod: empleado.anacod })}
                            className="text-xs text-blue-600 hover:text-blue-800 hover:underline"
                        >
                            Gestionar →
                        </a>
                    </div>
                </div>

                {presupuestoRemoteError && (
                    <div className="mb-3 p-3 bg-red-50 border border-red-300 rounded">
                        <p className="text-sm text-red-800 font-semibold">No se pudo consultar Presupuestos:</p>
                        <p className="text-sm text-red-700">{presupuestoRemoteError}</p>
                    </div>
                )}

                {found && (
                    <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded">
                        <p className="text-sm text-green-800 font-semibold mb-1">
                            Cuenta creada en Presupuestos.
                        </p>
                        <p className="text-sm text-gray-700">
                            ID <span className="font-mono">{presupuestoRemote.id}</span>
                            {presupuestoRemote.email && (
                                <span> · Email <span className="font-mono">{presupuestoRemote.email}</span></span>
                            )}
                        </p>
                        {remoteRoles.length > 0 && (
                            <p className="text-sm text-gray-700 mt-1">
                                Rol: <span className="font-semibold">{remoteRoles.map((r) => r.name).join(", ")}</span>
                            </p>
                        )}
                        {presupuestoRemote.is_active === false && (
                            <p className="text-xs text-red-700 italic mt-1">
                                Usuario inactivo en Presupuestos.
                            </p>
                        )}

                        {totalCuentas > 0 && (
                            <p className="text-sm text-gray-700 mt-1">
                                Asignaciones: <span className="font-semibold">{totalCuentas}</span> {totalCuentas === 1 ? "cuenta" : "cuentas"} en <span className="font-semibold">{totalCcs}</span> {totalCcs === 1 ? "centro de costo" : "centros de costo"}
                            </p>
                        )}
                    </div>
                )}

                {notFound && (
                    <div className="p-3 border border-gray-200 rounded">
                        <p className="text-sm text-gray-700">
                            No existe un usuario en Presupuestos con code <span className="font-mono">{empleado.anacod}</span>.
                        </p>
                        <a
                            href={route("empleados.presupuesto", { anacod: empleado.anacod })}
                            className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
                        >
                            Ir a crear →
                        </a>
                    </div>
                )}

                {found && isError && presupuesto.last_error && (
                    <div className="p-3 bg-red-50 border border-red-300 rounded">
                        <p className="text-sm text-red-800 font-semibold">Último error de sincronización local:</p>
                        <p className="text-sm text-red-700">{presupuesto.last_error}</p>
                    </div>
                )}

                {found && isError && hasEmailConflict && (
                    <div className="p-3 border-2 border-blue-300 bg-blue-50 rounded">
                        <p className="text-sm text-gray-800 font-semibold mb-1">
                            Vincula la referencia local
                        </p>
                        <p className="text-xs text-gray-700 mb-2">
                            El usuario existe en Red pero el registro local no tiene su id guardado.
                        </p>
                        <button
                            onClick={handleLinkPresupuesto}
                            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                        >
                            Vincular referencia local
                        </button>
                    </div>
                )}
            </div>
        );
    };

    const doBaja = () => {
        router.delete(
            route("empleados.baja", { anacod: empleado.anacod }),
            {
                data: { anacod: empleado.anacod, fechaBaja: fechaBaja },
            }
        );
        Swal.fire({
            title: "Exito!",
            text: "Se ha dado de baja exitosamente.",
            icon: "success",
            timer: 2500,
        }).then(() => router.visit(route("empleados.index")));
    };

    const handleAprobadorBajaConfirm = async (form) => {
        setBajaAprobadorModal({ open: true, loading: true, error: null });
        try {
            const result = await apiFetch(
                route("empleados.acciones.asignar-aprobador-temporal"),
                { method: "POST", body: { ...form, anacod: empleado.anacod, accion_personal_id: null } }
            );
            setBajaAprobadorModal({ open: false, loading: false, error: null });
            await showAprobadorSummary(result);
            doBaja();
        } catch (e) {
            setBajaAprobadorModal({
                open: true,
                loading: false,
                error: e.message || "Error al asignar aprobador temporal.",
            });
        }
    };

    const handleAprobadorBajaSkip = async (form) => {
        setBajaAprobadorModal({ open: true, loading: true, error: null });
        try {
            await apiFetch(
                route("empleados.acciones.skip-aprobador-temporal"),
                { method: "POST", body: { ...form, anacod: empleado.anacod, accion_personal_id: null } }
            );
            setBajaAprobadorModal({ open: false, loading: false, error: null });
            doBaja();
        } catch (e) {
            setBajaAprobadorModal({
                open: true,
                loading: false,
                error: e.message || "Error al omitir aprobador temporal.",
            });
        }
    };

    const handleClickBaja = async (e) => {
        const result = await Swal.fire({
            title: `Estas seguro?`,
            text: `Quieres dar de baja a ${empleado.anacod}`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Aceptar",
            cancelButtonText: "Cancelar",
            customClass: {
                actions: "flex gap-4",
                confirmButton:
                    "bg-blue-500 hover:bg-blue-700 text-white p-2 rounded",
                cancelButton:
                    "bg-red-500 text-white p-2 rounded hover:bg-red-700",
            },
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        setShowBaja(false);

        let check = null;
        try {
            check = await apiFetch(
                route("empleados.acciones.check-aprobador"),
                {
                    method: "POST",
                    body: {
                        anacod: empleado.anacod,
                        fecha_inicio: fechaBaja,
                        fecha_fin: fechaBaja,
                    },
                }
            );
        } catch {
            check = null;
        }

        setBajaAprobadorCheck(check);

        if (check && check.is_aprobador) {
            setBajaAprobadorModal({ open: true, loading: false, error: null });
            return;
        }

        doBaja();
    };

    const handleCancel = (e) => {
        setDisabled(true);
        setData(empleado);
    };

    const handleChangeImage = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result); // Guardar la URL generada en el estado
                setFotoPerfil(reader.result);
            };
            reader.readAsDataURL(file);
            setFoto(file);
        }
    };

    const handleSaveImagen = (e) => {
        const formData = new FormData();
        formData.append("image", foto);
        formData.append("anacod", empleado.anacod);
        fetch("http://172.17.10.31/empleado/uploadImage", {
            method: "POST",
            body: formData,
        })
            .then((response) => {
                if (response.ok) {
                    return response.json();
                } else {
                    catchError(response);
                }
            })
            .then((data) => {
                console.log(data);
                swal.fire({
                    title: "¡Éxito!",
                    text: "Se ha guardado la imagen con éxito",
                    icon: "success",
                    timer: 2500,
                });
                setPreview();
            });
    };

    const handleCancelSaveImagen = (e) => {
        setPreview(null);
        setFoto([]);
        setFotoPerfil(`http://172.17.10.31/img/user/${empleado.anaimg}`);
    };

    const handleCancelBaja = (e) => {
        setShowBaja(false);
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex justify-between w-full">
                    <BackEmpleados></BackEmpleados>
                    <Nav user={empleado}></Nav>
                    <div> </div>
                </div>
            }
        >
            <Modal show={preview ? true : false}>
                <div className="m-5">
                    <h1 className="text-xl text-wrap text-gray-900 mb-10">
                        Quieres guardar esta imagen como foto de perfil para
                        este usuario?
                    </h1>
                    <div className="w-full flex justify-center my-5">
                        {preview && (
                            <img
                                src={preview}
                                alt="Preview"
                                className="w-64 object-cover border border-gray-300 rounded-lg"
                            />
                        )}
                    </div>
                    <div className="flex justify-end space-x-4 mt-5">
                        <button
                            onClick={handleSaveImagen}
                            className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600"
                        >
                            Guardar
                        </button>
                        <button
                            onClick={handleCancelSaveImagen}
                            className="px-4 py-2 bg-gray-400 text-white rounded-md hover:bg-gray-500"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            </Modal>

            {/* modal de baja */}
            <Modal show={showBaja}>
                <div className="p-5">
                    <div className="mb-10">
                        <label htmlFor="fecha_baja" className="text-lg">
                            Selecciona la fecha de baja del empleado
                        </label>
                        <div className="mt-5">
                            <TextInput
                                type="date"
                                id="fecha_baja"
                                value={fechaBaja}
                                onChange={(e) => setFechaBaja(e.target.value)}
                                max={fechaActual()}
                            ></TextInput>
                        </div>
                    </div>
                    <div className="flex justify-center w-full gap-4">
                        <DangerButton onClick={handleClickBaja}>
                            Dar de baja
                        </DangerButton>
                        <SecondaryButton onClick={handleCancelBaja}>
                            Cancelar
                        </SecondaryButton>
                    </div>
                </div>
            </Modal>

            <AprobadorTemporalModal
                open={bajaAprobadorModal.open}
                onClose={() => {
                    setBajaAprobadorModal({ open: false, loading: false, error: null });
                    doBaja();
                }}
                onConfirm={handleAprobadorBajaConfirm}
                onSkip={handleAprobadorBajaSkip}
                empleado={empleado}
                anacod={empleado.anacod}
                ccCuentas={bajaAprobadorCheck?.cc_cuentas || []}
                fechaInicioDefault={fechaBaja}
                fechaFinDefault={null}
                defaultIsTemporal={false}
                loading={bajaAprobadorModal.loading}
                error={bajaAprobadorModal.error}
                searchUsersUrl={route("empleados.acciones.search-users")}
            />

            <AsignarAprobadorModal
                open={showAprobadorManual}
                onClose={() => setShowAprobadorManual(false)}
                onConfirm={async (form) => {
                    setAprobadorManualLoading(true);
                    try {
                        const result = await apiFetch(
                            route("empleados.aprobadores.store", { anacod }),
                            { method: "POST", body: { ...form, origen: "manual_admin" } }
                        );
                        setShowAprobadorManual(false);
                        alert(`Asignación ${result.ok ? 'exitosa' : 'parcial'}: ${result.asignaciones?.length || 0} cc/cuentas asignadas.`);
                        if (result.conflictos?.length) {
                            alert(`Hubo ${result.conflictos.length} cc/cuentas omitidas (ya cubiertas).`);
                        }
                    } catch (e) {
                        alert("Error: " + (e.message || "No se pudo asignar."));
                    } finally {
                        setAprobadorManualLoading(false);
                    }
                }}
                empleado={empleado}
                anacod={empleado.anacod}
                ccCuentas={aprobadorManualCcCuentas}
                fechaInicioDefault={fechaActual()}
                searchUsersUrl={route("empleados.acciones.search-users")}
                copyFromUrl={route("empleados.aprobadores.copy-from", { anacod: "PLACEHOLDER", fromAnacod: "" })}
                loading={aprobadorManualLoading}
            />

            <div className="max-w-7xl mx-auto mt-8 p-6 bg-white rounded-lg shadow-lg">
                <h1 className="text-2xl font-bold text-gray-800 mb-6">
                    Información del Empleado
                </h1>

                {/* Imagen del empleado */}
                <div className="flex flex-wrap justify-between items-center space-x-4 mb-6 gap-4">
                    <div className="relative w-32 h-32">
                        <img
                            src={fotoPerfil}
                            alt={empleado.anacod.toLowerCase()}
                            className="w-32 h-32 rounded-xl object-cover border-4 border-blue-500"
                        />
                        <label
                            className="absolute bottom-0 right-0 rounded-full bg-gray-200 p-2 hover:bg-gray-400"
                            htmlFor="foto"
                        >
                            <EditIcon className="h-6 w-6"></EditIcon>
                        </label>
                        <input
                            type="file"
                            name="foto"
                            id="foto"
                            className="hidden"
                            onChange={handleChangeImage}
                        />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold text-gray-700">
                            {data.ananam}
                        </h2>
                        <p className="text-gray-500">
                            {data.anapos} - {data.anarea}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {disabled && (
                            <button
                                onClick={() => setDisabled(false)}
                                className="text-blue-500 hover:text-white hover:bg-blue-500 rounded-full h-12 w-12 flex justify-center items-center"
                            >
                                <EditIcon></EditIcon>
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex">
                    <PerfilAplicaciones
                        aplicacion={"Red Control"}
                        usuario={redControl?.idusuario}
                        estado={redControl?.estado}
                        id={redControl?.id}
                        anacod={empleado.anacod}
                    ></PerfilAplicaciones>
                    <PerfilAplicaciones
                        aplicacion={"Mensajeria"}
                        usuario={mensajeria?.idusuario}
                        estado={mensajeria?.estado}
                        id={mensajeria?.id}
                        anacod={empleado.anacod}
                    ></PerfilAplicaciones>
                </div>

                {ultimasAcciones && ultimasAcciones.length > 0 && (
                    <div className="bg-white p-5 mt-6 rounded-lg shadow">
                        <div className="flex justify-between items-center mb-3">
                            <div>
                                <p className="text-lg font-semibold">Acciones de personal</p>
                                <hr className="h-1 mt-2 bg-purple-700" />
                            </div>
                            <a
                                href={route("empleados.acciones.index", { anacod: empleado.anacod })}
                                className="text-xs text-blue-600 hover:text-blue-800 hover:underline"
                            >
                                Ver todas →
                            </a>
                        </div>
                        <ul className="text-sm space-y-2">
                            {ultimasAcciones.map((a) => (
                                <li
                                    key={a.id}
                                    className="flex items-center gap-3 border-b border-gray-100 pb-2 flex-wrap"
                                >
                                    <span className="font-medium text-gray-800">
                                        {a.tipo?.nombre ?? "—"}
                                    </span>
                                    <span className="text-gray-500">
                                        {formatDate(a.fecha_inicio)}
                                        {a.fecha_fin ? ` → ${formatDate(a.fecha_fin)}` : ""}
                                    </span>
                                    {(a.hora_inicio || a.hora_fin) && (
                                        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded font-mono text-xs">
                                            {a.hora_inicio?.slice(0, 5) ?? "?"} – {a.hora_fin?.slice(0, 5) ?? "?"}
                                        </span>
                                    )}
                                    <span
                                        className={
                                            "px-2 py-0.5 rounded-full text-xs " +
                                            (a.estado === "cancelado"
                                                ? "bg-red-100 text-red-700"
                                                : "bg-green-100 text-green-700")
                                        }
                                    >
                                        {a.estado}
                                    </span>
                                    {a.origen === "sharepoint" && (
                                        <span
                                            className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs"
                                            title={a.sharepoint_id ? `SharePoint ID: ${a.sharepoint_id}` : "Importado de SharePoint"}
                                        >
                                            📥 SharePoint
                                        </span>
                                    )}
                                    {a.pais && (
                                        <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">
                                            {a.pais}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {renderPresupuestoCard()}

                {aprobadoresTemporales && aprobadoresTemporales.length > 0 && (
                    <div className="bg-white p-5 mt-6 rounded-lg shadow">
                        <div className="flex justify-between items-center mb-3">
                            <div>
                                <p className="text-lg font-semibold">Aprobadores temporales asignados</p>
                                <hr className="h-1 mt-2 bg-amber-500" />
                            </div>
                        </div>
                        <ul className="text-sm space-y-2">
                            {aprobadoresTemporales.map((a) => (
                                <li
                                    key={a.id}
                                    className="flex items-center gap-3 border-b border-gray-100 pb-2 flex-wrap"
                                >
                                    <span className="font-medium text-gray-800">
                                        Aprobador ID {a.temp_user_id}
                                    </span>
                                    {a.temp_user_email && a.temp_user_email !== "skipped" && (
                                        <span className="text-gray-500 text-xs">
                                            ({a.temp_user_email})
                                        </span>
                                    )}
                                    <span className="text-gray-500">
                                        {a.fecha_desde} → {a.fecha_hasta || "Permanente"}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        {Array.isArray(a.cc_cuentas)
                                            ? `${a.cc_cuentas.length} cc/cuenta(s)`
                                            : ""}
                                    </span>
                                    <span
                                        className={
                                            "px-2 py-0.5 rounded-full text-xs " +
                                            (a.sync_status === "ok"
                                                ? "bg-green-100 text-green-700"
                                                : a.sync_status === "error"
                                                ? "bg-red-100 text-red-700"
                                                : a.sync_status === "skipped"
                                                ? "bg-gray-200 text-gray-700"
                                                : "bg-yellow-100 text-yellow-700")
                                        }
                                        title={a.last_error || ""}
                                    >
                                        {a.sync_status}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {data.anacod ? (
                    <SanForm
                        data={data}
                        setData={setData}
                        disabled={disabled}
                        errors={errors}
                        areas={areas}
                        posiciones={posiciones}
                        jefes={jefes}
                        horarios={horarios}
                        tipo="editar"
                    >
                        <div className="flex justify-end space-x-4 mt-6">
                            {!disabled && (
                                <>
                                    <button
                                        onClick={handleSave}
                                        className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600"
                                    >
                                        Guardar
                                    </button>
                                    <button
                                        onClick={handleCancel}
                                        className="px-4 py-2 bg-gray-400 text-white rounded-md hover:bg-gray-500"
                                    >
                                        Cancelar
                                    </button>
                                </>
                            )}
                        </div>
                    </SanForm>
                ) : (
                    ""
                )}

                {empleado.anasta !== "I" ? (
                    <div className="flex w-full justify-center gap-4">
                        <SecondaryButton onClick={() => setShowAprobadorManual(true)}>
                            Asignar aprobadores
                        </SecondaryButton>
                        <DangerButton onClick={() => setShowBaja(true)}>
                            DAR DE BAJA
                        </DangerButton>
                    </div>
                ) : (
                    <div className="flex w-full justify-center gap-4">
                        <SecondaryButton onClick={() => setShowAprobadorManual(true)}>
                            Asignar aprobadores
                        </SecondaryButton>
                        <span className="px-3 py-2 bg-red-100 text-red-800 rounded font-mono text-sm self-center">
                            EMPLEADO DADO DE BAJA
                        </span>
                    </div>
                )}
                    <div className="flex w-full justify-center">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-200 text-gray-700">
                            Empleado dado de baja
                            {empleado.fecha_baja && (
                                <span className="ml-2 text-gray-500 font-normal">
                                    ({empleado.fecha_baja})
                                </span>
                            )}
                        </span>
                    </div>
                )}
            </div>
            {Array.isArray(aprobadorOfertas) && aprobadorOfertas.length > 0 && (
                <div className="fixed bottom-4 right-4 z-40 max-w-sm bg-green-50 border border-green-300 text-green-900 px-4 py-3 rounded shadow">
                    <p className="font-semibold text-sm mb-1">
                        Permisos para aprobar ofertas
                    </p>
                    <ul className="list-disc pl-5 text-sm">
                        {aprobadorOfertas.map((p) => (
                            <li key={`${p.pais}-${p.rango_code}`}>
                                {p.pais}, rango {p.rango_code}: {p.accion}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {propuestaJefeAbierta && propuestaJefe && (
                <ActualizarJefeAreaModal
                    jefe={empleado}
                    propuesta={propuestaJefe}
                    onClose={() => setPropuestaJefeAbierta(false)}
                />
            )}
        </AuthenticatedLayout>
    );
};

export default ShowEmpleado;
