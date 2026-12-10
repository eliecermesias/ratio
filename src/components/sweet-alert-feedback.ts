import Swal from "sweetalert2";

export function notifyTableSaved(title = "Cambios guardados") {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title,
    timer: 1800,
    showConfirmButton: false,
  });
}

export function notifyTableError(message: string) {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "error",
    title: "No se pudo guardar",
    text: message,
    timer: 3200,
    showConfirmButton: false,
  });
}

export async function confirmTableDelete(message: string) {
  const result = await Swal.fire({
    icon: "warning",
    title: "¿Confirmas la eliminación?",
    text: message,
    showCancelButton: true,
    confirmButtonText: "Eliminar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#a94335",
  });
  return result.isConfirmed;
}
