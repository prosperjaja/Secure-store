"use client";

/** How far an upload has got, with a way to stop it (R-27). */
export const UploadProgress = ({
  percent,
  onCancel,
  label = "Uploading",
}: {
  percent: number | null;
  onCancel?: () => void;
  label?: string;
}) => {
  const value = Math.min(100, Math.max(0, percent ?? 0));
  return (
    <div className="flex w-full items-center gap-2.5">
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-[width] duration-200 ease-out motion-reduce:transition-none"
          style={{ width: `${Math.max(value, 3)}%` }}
        />
      </div>
      <span className="w-10 shrink-0 text-right text-xs text-gray-500 tabular-nums">
        {value}%
      </span>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        >
          Cancel
        </button>
      )}
    </div>
  );
};
