import React from "react";

/**
 * Confirmation
 *
 * Componente modal general para confirmar una acción.
 *
 * Props:
 * - open: boolean (Si está abierto o no el modal)
 * - title: string (Título del modal)
 * - description: string (Descripción opcional)
 * - confirmText: string (Texto del botón de confirmación)
 * - cancelText: string (Texto del botón de cancelar)
 * - onConfirm: function (Callback al confirmar)
 * - onCancel: function (Callback al cancelar o cerrar)
 * - loading: boolean (Para mostrar loading en el botón de confirmar)
 */
export default function Confirmation({
  open,
  title = "Confirm",
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  loading = false
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xs p-6 flex flex-col gap-3">
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
        {description && (
          <p className="text-sm text-gray-500">{description}</p>
        )}
        <div className="flex justify-end gap-2 mt-2">
          <button
            className="px-4 py-2 text-sm rounded-lg bg-slate-100 text-gray-800 hover:bg-slate-200 transition disabled:opacity-50"
            onClick={onCancel}
            disabled={loading}
            type="button"
          >
            {cancelText}
          </button>
          <button
            className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-60 flex items-center"
            onClick={onConfirm}
            disabled={loading}
            type="button"
          >
            {loading && (
              <span className="animate-spin mr-2 inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
            )}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
