import React from "react";
import toast from "react-hot-toast";
import { ParentKitItemProps } from "./types";

export const ParentKitItem: React.FC<ParentKitItemProps> = ({
  selectedKit,
  assignedKits,
  getKitColorClasses,
  disableCheckBoxes,
  isKitInitiallyAssigned,
  handleParentKitAdd,
  handleKitAssignmentNumber,
  disableCheckNumber,
}) => {
  if (!selectedKit || selectedKit.subkits?.length !== 0) {
    return null;
  }

  const handleClick = () => {
    const status = disableCheckBoxes(selectedKit._id, "", false);
    if (!status.isAssigned && !status.isOutOfStock) {
      const isChecked = assignedKits?.some(
        (kit) => kit._id === selectedKit._id,
      );
      if (!isChecked) {
        if (selectedKit?.distribution === 1) {
          handleParentKitAdd(selectedKit._id);
        }
      } else {
        if (isKitInitiallyAssigned(selectedKit._id)) {
          toast.error("Cannot unassign already assigned items");
          return;
        }
      }
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.target.checked) {
      handleParentKitAdd(selectedKit._id);
    } else {
      if (isKitInitiallyAssigned(selectedKit._id)) {
        toast.error("Cannot unassign already assigned items");
        e.target.checked = true;
        return;
      }
    }
  };

  const status = disableCheckBoxes(selectedKit._id, "", false);

  return (
    <div
      className={`relative p-3 border-2 rounded-xl shadow-md transition-all duration-200 ${getKitColorClasses(
        selectedKit._id,
        "",
        false,
      )} cursor-pointer hover:shadow-lg`}
      onClick={handleClick}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#139bab] text-white rounded-full flex items-center justify-center text-xs font-bold">
            1
          </div>
          <span className="text-lg  text-gray-800 break-words">
            {selectedKit?.name?.toUpperCase() ?? "N/A"}
          </span>
        </div>
        {selectedKit?.distribution === 1 && (
          <input
            type="checkbox"
            disabled={status.isAssigned || status.isOutOfStock}
            checked={assignedKits?.some((kit) => kit._id === selectedKit._id)}
            onChange={handleCheckboxChange}
            className="transform scale-110 pointer-events-none"
          />
        )}
      </div>

      <div className="flex items-center justify-between mt-2">
        <span className="text-[10px] text-gray-500">Stock:</span>
        <span className="text-xs font-semibold text-gray-700">
          {selectedKit?.totalQty ?? 0}
        </span>
      </div>

      {selectedKit?.distribution === 2 && (
        <div className="mt-2">
          <input
            type="number"
            min={0}
            max={2}
            placeholder="Qty"
            disabled={disableCheckNumber(selectedKit._id, "", false, 2)}
            value={
              assignedKits?.find((kit) => kit._id === selectedKit._id)?.qty ??
              ""
            }
            onChange={(e) => {
              e.stopPropagation();
              handleKitAssignmentNumber(selectedKit._id, e.target.value, "");
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs"
          />
        </div>
      )}
    </div>
  );
};
