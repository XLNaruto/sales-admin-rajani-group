import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, MultiSelect } from "@/features/beat-creation";
import {
  missingDivisionIds,
  useProductDivisions,
} from "@/features/product-divisions";
import { errorStatus, getApiErrorMessage } from "@/lib/api-error";
import { toastMutationError } from "@/lib/api-toast";
import { queryKeys } from "@/lib/query-keys";
import { useUpdateDistributorDivisions } from "../api/use-distributors";
import type { Distributor } from "../types";

interface DistributorDivisionMappingDialogProps {
  /** The distributor whose divisions are being mapped; null closes the dialog. */
  distributor: Distributor | null;
  onClose: () => void;
}

/** Same ids, order-insensitive — used to keep Save disabled until something changes. */
function sameSet(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((v) => set.has(v));
}

/**
 * Division mapping modal.
 *
 * Lists every product division (GET /product-divisions, all pages), pre-selects
 * the ones the distributor already has (by id), and PATCHes the complete new
 * set to …/distributors/{id}/divisions. The endpoint replaces the whole
 * selection and needs at least one division; the backend derives the companies
 * from them.
 */
export function DistributorDivisionMappingDialog({
  distributor,
  onClose,
}: DistributorDivisionMappingDialogProps) {
  const open = distributor !== null;
  const queryClient = useQueryClient();
  const divisions = useProductDivisions();
  const update = useUpdateDistributorDivisions();

  // What the row says is currently attached — the list endpoint returns the
  // division ids. `MultiSelect` is string-keyed, so ids stay strings here.
  const current = useMemo(
    () => distributor?.divisionIds ?? [],
    [distributor],
  );

  const [selected, setSelected] = useState<string[]>([]);

  // Seed (and re-seed) the selection each time the dialog opens.
  useEffect(() => {
    setSelected(current);
  }, [current]);

  const isEmpty = selected.length === 0;
  const canSave = !update.isPending && !isEmpty && !sameSet(selected, current);

  const save = () => {
    if (!distributor || !canSave) return;
    update.mutate(
      { id: distributor.id, divisionIds: selected },
      {
        onSuccess: (result) => {
          // The server drops assigned products of a company no longer covered;
          // the detail/list queries are invalidated, so only the count is echoed.
          const kept = result.assignedProducts.length;
          toast.success(`Division mapping updated for ${distributor.firmName}`, {
            description: `${kept} assigned ${kept === 1 ? "product" : "products"} remain.`,
          });
          onClose();
        },
        onError: (error) => {
          // A picked division was deleted after the list loaded — drop it and
          // reload the options so the user can pick again.
          const missing = missingDivisionIds(error);
          if (missing) {
            setSelected((prev) => prev.filter((d) => !missing.includes(d)));
            queryClient.invalidateQueries({
              queryKey: queryKeys.productDivisions.all,
            });
            toast.error("A selected product division no longer exists", {
              description: "The list has been reloaded. Please pick again.",
            });
            return;
          }
          // 400 (inactive division / validation), 403 (division not allowed)
          // and 404 (distributor gone) all carry a reason worth showing.
          const status = errorStatus(error);
          if (status === 400 || status === 403 || status === 404) {
            toast.error("Couldn't update the division mapping", {
              description: getApiErrorMessage(error),
            });
            return;
          }
          toastMutationError(error, "Couldn't update the division mapping.");
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent onClose={onClose}>
        <DialogHeader>
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400">
              <Building2 className="size-5" />
            </span>
            <DialogTitle>Division Mapping</DialogTitle>
          </div>
          <DialogDescription>
            {distributor ? (
              <>
                Map product divisions for{" "}
                <span className="font-medium text-foreground">
                  {distributor.firmName}
                </span>
                .
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5">
          <Field
            label="Divisions"
            hint="Saving replaces the current mapping — assigned products of a company no longer covered are removed too."
            error={isEmpty ? "Select at least one product division" : undefined}
          >
            <MultiSelect
              value={selected}
              onChange={setSelected}
              options={divisions.options}
              placeholder={
                divisions.isLoading
                  ? "Loading…"
                  : divisions.isError
                    ? "Couldn't load product divisions"
                    : "Select divisions…"
              }
              searchPlaceholder="Search division"
            />
          </Field>
        </div>

        <DialogFooter className="mt-6">
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer"
            onClick={onClose}
            disabled={update.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="cursor-pointer"
            onClick={save}
            disabled={!canSave}
          >
            {update.isPending ? <Loader2 className="animate-spin" /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
