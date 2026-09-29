import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PhotoSlot({
  label,
  value,
  onPick,
  onRemove,
}: {
  label: string;
  value?: string | undefined;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <img src={value} alt={label} className="h-20 w-20 rounded-xl object-cover" />
        ) : null}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent/40">
          <ImagePlus className="h-4 w-4" />
          {value ? "Change photo" : "Upload photo"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onPick(file);
              e.target.value = "";
            }}
          />
        </label>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-xl text-muted-foreground"
            onClick={onRemove}
          >
            <Trash2 className="h-4 w-4" />
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}
