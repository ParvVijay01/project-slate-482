import { useCallback } from "react";
import toast from "react-hot-toast";
import { KitAssignment, KitItem } from "@/types/kits";
import {
  UseKitManagementProps,
  UseKitManagementReturn,
  KitStatus,
} from "./types";

export const useKitManagement = ({
  kits,
  assignedKits,
  initiallyAssignedKits,
}: UseKitManagementProps & {
  setAssignedKits: React.Dispatch<
    React.SetStateAction<KitAssignment[] | undefined>
  >;
}): Omit<UseKitManagementReturn, "setAssignedKits"> => {
  const getIsNeedToDisable = useCallback(
    (kitID: string, subkitId: string) => {
      const assignedKit = assignedKits?.find((kit) => kit._id === kitID);
      if (!assignedKit) return false;

      if (
        Array.isArray(assignedKit?.SUBKITS) &&
        assignedKit.SUBKITS?.length > 0
      ) {
        const assignedSubkit = assignedKit.SUBKITS.find(
          (subkit) => subkit._id === subkitId,
        );
        if (assignedSubkit) {
          return true;
        }
      }
      return false;
    },
    [assignedKits],
  );

  const handleParentKitAdd = useCallback(
    (
      kitId: string,
      setAssignedKits: React.Dispatch<
        React.SetStateAction<KitAssignment[] | undefined>
      >,
    ) => {
      const kit = kits.find((kit) => kit._id === kitId);
      if (!kit) return;

      setAssignedKits((prev) => {
        if (!prev) return [{ _id: kit._id, qty: kit.distribution }];
        return [...prev, { _id: kit._id, qty: kit.distribution }];
      });
    },
    [kits],
  );

  const handleKitAssignmentNumber = useCallback(
    (
      kitId: string,
      value: string,
      subkitId: string,
      setAssignedKits: React.Dispatch<
        React.SetStateAction<KitAssignment[] | undefined>
      >,
    ) => {
      const kit = kits.find((kit) => kit._id === kitId);
      if (!kit) return;

      setAssignedKits((prev = []) => {
        const existingKit = prev.find((k) => k._id === kitId);

        if (subkitId === "") {
          if (existingKit) {
            return prev.map((k) =>
              k._id === kitId ? { ...k, qty: Number(value) } : k,
            );
          } else {
            return [...prev, { _id: kit._id, qty: Number(value) }];
          }
        }

        if (!existingKit) {
          return [
            ...prev,
            {
              _id: kit._id,
              qty: Number(value),
              SUBKITS: [{ _id: subkitId, qty: Number(value) }],
            },
          ];
        }

        const updatedKits = prev.map((k) => {
          if (k._id !== kitId) return k;

          const existingSubkit = k.SUBKITS?.find((s) => s._id === subkitId);
          let updatedSubkits;

          if (existingSubkit) {
            updatedSubkits = k.SUBKITS!.map((s) =>
              s._id === subkitId ? { ...s, qty: Number(value) } : s,
            );
          } else {
            updatedSubkits = [
              ...(k.SUBKITS ?? []),
              { _id: subkitId, qty: Number(value) },
            ];
          }

          return {
            ...k,
            qty: Number(value),
            SUBKITS: updatedSubkits,
          };
        });

        return updatedKits;
      });
    },
    [kits],
  );

  const getValue = useCallback(
    (kitId: string, subkitId: string) => {
      const KIT = assignedKits?.find((kit) => kit._id === kitId);
      return Number(KIT?.SUBKITS?.find((s) => s._id === subkitId)?.qty ?? 0);
    },
    [assignedKits],
  );

  const areAllSubkitsSelected = useCallback(
    (kit: KitItem): boolean => {
      if (!kit.subkits || kit.subkits.length === 0) return false;

      const assignedKit = assignedKits?.find((k) => k._id === kit._id);
      if (!assignedKit || !assignedKit.SUBKITS) return false;

      return kit.subkits.every((subkit) =>
        assignedKit.SUBKITS?.some((s) => s._id === subkit._id),
      );
    },
    [assignedKits],
  );

  const areSomeSubkitsSelected = useCallback(
    (kit: KitItem): boolean => {
      if (!kit.subkits || kit.subkits.length === 0) return false;

      const assignedKit = assignedKits?.find((k) => k._id === kit._id);
      if (!assignedKit || !assignedKit.SUBKITS) return false;

      const selectedCount = kit.subkits.filter((subkit) =>
        assignedKit.SUBKITS?.some((s) => s._id === subkit._id),
      ).length;

      return selectedCount > 0 && selectedCount < kit.subkits.length;
    },
    [assignedKits],
  );

  const canSelectAllSubkits = useCallback((kit: KitItem): boolean => {
    if (!kit.subkits || kit.subkits.length === 0) return false;
    return kit.subkits.every(
      (subkit) => subkit.totalQty != null && subkit.totalQty >= 1,
    );
  }, []);

  const isSubkitInitiallyAssigned = useCallback(
    (kitId: string, subkitId: string): boolean => {
      const initialKit = initiallyAssignedKits.find((kit) => kit._id === kitId);
      if (!initialKit || !initialKit.SUBKITS) return false;
      return initialKit.SUBKITS.some((subkit) => subkit._id === subkitId);
    },
    [initiallyAssignedKits],
  );

  const isKitInitiallyAssigned = useCallback(
    (kitId: string): boolean => {
      return initiallyAssignedKits.some((kit) => kit._id === kitId);
    },
    [initiallyAssignedKits],
  );

  const handleSelectAllSubkits = useCallback(
    (
      kit: KitItem,
      checked: boolean,
      setAssignedKits: React.Dispatch<
        React.SetStateAction<KitAssignment[] | undefined>
      >,
    ) => {
      setAssignedKits((prev = []) => {
        const existingKit = prev.find((k) => k._id === kit._id);

        if (checked) {
          const allSubkits =
            kit.subkits
              ?.filter((subkit) => subkit._id)
              .map((subkit) => ({ _id: subkit._id!, qty: 1 })) || [];

          if (!existingKit) {
            return [
              ...prev,
              {
                _id: kit._id,
                qty: 1,
                SUBKITS: allSubkits,
              },
            ];
          } else {
            return prev.map((k) => {
              if (k._id !== kit._id) return k;
              return {
                ...k,
                qty: 1,
                SUBKITS: allSubkits,
              };
            });
          }
        } else {
          if (!existingKit) return prev;

          return prev
            .map((k) => {
              if (k._id !== kit._id) return k;

              const initialKit = initiallyAssignedKits.find(
                (ik) => ik._id === kit._id,
              );
              const subkitsToKeep =
                k.SUBKITS?.filter((subkit) =>
                  initialKit?.SUBKITS?.some((is) => is._id === subkit._id),
                ) || [];

              return {
                ...k,
                SUBKITS: subkitsToKeep,
              };
            })
            .filter((k) => k.SUBKITS && k.SUBKITS.length > 0);
        }
      });
    },
    [initiallyAssignedKits],
  );

  const shouldDisableSubkit = useCallback(
    (kitId: string, subkitId: string) => {
      const kit = kits.find((k) => k._id === kitId);
      if (!kit || kit.distribution === 0) return false; // Distribution 0 means all subkits can be assigned

      const assignedKit = assignedKits?.find((k) => k._id === kitId);
      if (
        !assignedKit ||
        !assignedKit.SUBKITS ||
        assignedKit.SUBKITS.length === 0
      ) {
        return false; // No subkits assigned yet
      }

      const currentSubkitAssigned = assignedKit.SUBKITS.find(
        (s) => s._id === subkitId,
      );
      const totalAssignedQty = assignedKit.SUBKITS.reduce(
        (sum, subkit) => sum + subkit.qty,
        0,
      );
      const assignedSubkitCount = assignedKit.SUBKITS.length;

      // If the total assigned quantity equals the distribution, disable all subkits
      if (totalAssignedQty >= kit.distribution) {
        return !currentSubkitAssigned; // Only allow currently assigned subkits to remain enabled
      }

      // If quantity is less than distribution but we already have assigned subkits
      if (totalAssignedQty < kit.distribution && assignedSubkitCount > 0) {
        // Only allow the currently assigned subkit(s) and prevent new selections
        return !currentSubkitAssigned;
      }

      return false;
    },
    [kits, assignedKits],
  );

  const disableCheckBoxes = useCallback(
    (kitId: string, subkitId: string, isSubkit: boolean): KitStatus => {
      const returnObj = {
        isAssigned: false,
        isOutOfStock: false,
        isDistributionRestricted: false,
      };

      const KIT = kits.find((kit) => kit._id === kitId);
      if (!isSubkit) {
        if (KIT?.totalQty != null && KIT.totalQty < 1) {
          returnObj.isOutOfStock = true;
        }
        const isAssignedAlready = assignedKits?.find(
          (kit) => kit._id === kitId,
        );
        if (isAssignedAlready) {
          returnObj.isAssigned = true;
        }
      } else {
        const SUBKIT = KIT?.subkits?.find((subkit) => subkit._id === subkitId);

        if (SUBKIT?.totalQty != null && SUBKIT.totalQty < 1) {
          returnObj.isOutOfStock = true;
        }

        const assignedKit = assignedKits?.find((kit) => kit._id === kitId);
        const isAssignedAlready = assignedKit?.SUBKITS?.find(
          (subkit) => subkit._id === subkitId,
        );
        if (isAssignedAlready) {
          returnObj.isAssigned = true;
        }

        // Add distribution-based restriction logic
        if (KIT && shouldDisableSubkit(kitId, subkitId)) {
          returnObj.isDistributionRestricted = true;
        }
      }

      return returnObj;
    },
    [kits, assignedKits, shouldDisableSubkit],
  );

  const getKitColorClasses = useCallback(
    (kitId: string, subkitId: string, isSubkit: boolean) => {
      const status = disableCheckBoxes(kitId, subkitId, isSubkit);
      const isAssigned = isSubkit
        ? getIsNeedToDisable(kitId, subkitId)
        : assignedKits?.some((kit) => kit._id === kitId);

      if (isAssigned && !status.isOutOfStock) {
        return "bg-green-100 border-green-500";
      }
      if (isAssigned && status.isOutOfStock) {
        return "bg-orange-100 border-orange-500";
      }
      if (!isAssigned && status.isDistributionRestricted) {
        return "bg-gray-200 border-gray-400";
      }
      if (!isAssigned && status.isOutOfStock) {
        return "bg-red-100 border-red-500";
      }
      return "bg-white border-gray-300";
    },
    [disableCheckBoxes, getIsNeedToDisable, assignedKits],
  );

  const disableCheckNumber = useCallback(
    (kitId: string, subkitId: string, isSubkit: boolean, type: number) => {
      const KIT = kits.find((kit) => kit._id === kitId);
      if (!isSubkit) {
        if (KIT?.totalQty != null && KIT.totalQty < 1) return true;
        const isAssignedAlready = assignedKits?.find(
          (kit) => kit._id === kitId,
        );
        if (isAssignedAlready) return isAssignedAlready.qty >= type;
        return false;
      }

      const assignedKit = assignedKits?.find((kit) => kit._id === kitId);

      if (assignedKit?.SUBKITS) {
        for (const subkit of assignedKit.SUBKITS) {
          if (subkit.qty >= type) {
            return true;
          } else if (subkit.qty <= type) {
            if (subkit._id === subkitId) {
              return false;
            } else {
              return true;
            }
          }
        }
      }
      return false;
    },
    [kits, assignedKits],
  );

  return {
    getIsNeedToDisable,
    handleParentKitAdd: (kitId: string) => handleParentKitAdd(kitId, () => {}), // This will be overridden
    handleKitAssignmentNumber: (
      kitId: string,
      value: string,
      subkitId: string,
    ) => handleKitAssignmentNumber(kitId, value, subkitId, () => {}), // This will be overridden
    getValue,
    areAllSubkitsSelected,
    areSomeSubkitsSelected,
    canSelectAllSubkits,
    isSubkitInitiallyAssigned,
    isKitInitiallyAssigned,
    handleSelectAllSubkits: (kit: KitItem, checked: boolean) =>
      handleSelectAllSubkits(kit, checked, () => {}), // This will be overridden
    shouldDisableSubkit,
    disableCheckBoxes,
    getKitColorClasses,
    disableCheckNumber,
  };
};
