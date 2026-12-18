import React from "react";
import toast from "react-hot-toast";
import { SubkitItemProps } from "./types";

/** Returns an accent color hex when the kit is a module, based on the subkit name's first letter. */
function getModuleAccentColor(
  isModule: boolean,
  subkitName: string,
): string | null {
  if (!isModule) return null;
  const firstChar = subkitName.trim().toLowerCase().charAt(0);
  if (firstChar === "p") return "#427AB5";
  if (firstChar === "c") return "#67C090";
  if (firstChar === "b") return "#F08D39";
  return null;
}

export const SubkitItem: React.FC<SubkitItemProps> = ({
  subkit,
  index,
  selectedKit,
  getKitColorClasses,
  disableCheckBoxes,
  getIsNeedToDisable,
  isSubkitInitiallyAssigned,
  handleKitAssignmentNumber,
  getValue,
  disableCheckNumber,
  setAssignedKits,
  shouldDisableSubkit,
  canSelectMoreSubkits,
  getTotalAssignedQty,
}) => {
  const accentColor = getModuleAccentColor(
    selectedKit.isModule,
    subkit?.name ?? "",
  );
  const handleClick = () => {
    const status = disableCheckBoxes(selectedKit._id, subkit?._id ?? "", true);

    // Check distribution restrictions
    if (selectedKit.distribution > 0) {
      const totalAssignedQty = getTotalAssignedQty(selectedKit._id);
      const isCurrentlyAssigned = getIsNeedToDisable(
        selectedKit._id,
        subkit?._id ?? "",
      );

      // If trying to select a new subkit but already at distribution limit
      if (
        !isCurrentlyAssigned &&
        totalAssignedQty >= selectedKit.distribution
      ) {
        toast.error(
          `Cannot assign more subkits. Distribution limit is ${selectedKit.distribution}.`,
        );
        return;
      }

      // If trying to select a new subkit but another subkit is already assigned (for distribution 1 or 2)
      if (
        !isCurrentlyAssigned &&
        totalAssignedQty > 0 &&
        !canSelectMoreSubkits(selectedKit._id)
      ) {
        toast.error(
          "Cannot select multiple subkits for this kit due to distribution restrictions.",
        );
        return;
      }
    }

    if (
      !status.isAssigned &&
      !status.isOutOfStock &&
      !status.isDistributionRestricted
    ) {
      const isChecked = getIsNeedToDisable(selectedKit._id, subkit?._id ?? "");

      if (!isChecked) {
        // Check the box - but first validate distribution rules
        if (selectedKit?.distribution !== 2) {
          setAssignedKits((prev = []) => {
            const existingKit = prev.find((k) => k._id === selectedKit._id);

            if (!existingKit) {
              return [
                ...prev,
                {
                  _id: selectedKit._id,
                  qty:
                    selectedKit.distribution === 0
                      ? 1
                      : selectedKit.distribution,
                  SUBKITS: [{ _id: subkit?._id ?? "", qty: 1 }],
                },
              ];
            }

            return prev.map((kit) => {
              if (kit._id !== selectedKit._id) return kit;

              const exists = kit.SUBKITS?.some((s) => s._id === subkit?._id);

              let updatedSubkits;
              if (!exists) {
                // Check if we can add more subkits based on distribution
                const currentTotalQty =
                  kit.SUBKITS?.reduce((sum, s) => sum + s.qty, 0) || 0;

                if (
                  selectedKit.distribution > 0 &&
                  currentTotalQty >= selectedKit.distribution
                ) {
                  toast.error(
                    `Cannot assign more subkits. Distribution limit is ${selectedKit.distribution}.`,
                  );
                  return kit;
                }

                updatedSubkits = [
                  ...(kit.SUBKITS ?? []),
                  { _id: subkit?._id ?? "", qty: 1 },
                ];
              } else {
                updatedSubkits = kit.SUBKITS;
              }

              return {
                ...kit,
                qty: selectedKit.distribution === 0 ? 1 : kit.qty,
                SUBKITS: updatedSubkits,
              };
            });
          });
        }
      } else {
        // Uncheck the box
        if (isSubkitInitiallyAssigned(selectedKit._id, subkit?._id ?? "")) {
          toast.error("Cannot unassign already assigned items");
          return;
        }

        setAssignedKits((prev = []) => {
          return prev.map((kit) => {
            if (kit._id !== selectedKit._id) return kit;

            const updatedSubkits = kit.SUBKITS?.filter(
              (s) => s._id !== subkit?._id,
            );

            return {
              ...kit,
              SUBKITS: updatedSubkits,
            };
          });
        });
      }
    }
  };

  const status = disableCheckBoxes(selectedKit._id, subkit?._id ?? "", true);

  return (
    <div
      key={subkit._id}
      className={`relative p-1.5 border-2 rounded-lg shadow-sm transition-all duration-200 ${getKitColorClasses(
        selectedKit._id,
        subkit?._id ?? "",
        true,
      )} cursor-pointer hover:shadow-md`}
      style={accentColor ? { borderColor: accentColor } : undefined}
      onClick={handleClick}
    >
      <div className="flex items-start justify-between gap-1">
        <span
          className="font-medium text-gray-800 break-words leading-tight"
          style={{ fontSize: "clamp(0.6rem, 1.8vw, 0.85rem)" }}
        >
          {subkit?.name.toUpperCase() ?? "N/A"}
        </span>
        {selectedKit?.distribution !== 2 && (
          <input
            type="checkbox"
            disabled={
              status.isAssigned ||
              status.isDistributionRestricted ||
              selectedKit?.totalQty === 0
            }
            checked={getIsNeedToDisable(selectedKit._id, subkit?._id ?? "")}
            onChange={(e) => {
              e.stopPropagation();
            }}
            className="mt-0.5 shrink-0 pointer-events-none"
          />
        )}
      </div>

      <div className="mt-1">
        <span className="text-xs font-semibold text-gray-500">{subkit?.totalQty ?? 0}</span>
      </div>

      {selectedKit?.distribution === 2 && (
        <div className="mt-2">
          <input
            type="number"
            min={0}
            max={Math.min(2, selectedKit.distribution)}
            placeholder="Qty"
            disabled={disableCheckNumber(
              selectedKit._id,
              subkit?._id ?? "",
              true,
              2,
            )}
            onChange={(e) => {
              e.stopPropagation();
              const newValue = parseInt(e.target.value) || 0;
              const currentTotalQty = getTotalAssignedQty(selectedKit._id);
              const currentSubkitQty = getValue(
                selectedKit._id,
                subkit?._id ?? "",
              );
              const otherSubkitsQty = currentTotalQty - currentSubkitQty;

              // Check if the new total would exceed distribution limit
              if (otherSubkitsQty + newValue > selectedKit.distribution) {
                const maxAllowed = selectedKit.distribution - otherSubkitsQty;
                toast.error(
                  `Cannot exceed distribution limit. Maximum allowed: ${maxAllowed}`,
                );
                return;
              }

              handleKitAssignmentNumber(
                selectedKit._id,
                newValue > 2 ? "2" : newValue.toString(),
                subkit?._id ?? "",
              );
            }}
            onClick={(e) => e.stopPropagation()}
            value={getValue(selectedKit._id, subkit?._id ?? "")}
            className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs"
          />
          {/* {selectedKit.distribution > 0 && (
            <div className="text-xs text-gray-500 mt-1">
              Assigned: {getTotalAssignedQty(selectedKit._id)}/
              {selectedKit.distribution}
            </div>
          )} */}
        </div>
      )}
    </div>
  );
};
