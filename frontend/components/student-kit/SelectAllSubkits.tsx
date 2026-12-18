import React from "react";
import { SelectAllSubkitsProps } from "./types";

export const SelectAllSubkits: React.FC<SelectAllSubkitsProps> = ({
  selectedKit,
  canSelectAllSubkits,
  areAllSubkitsSelected,
  areSomeSubkitsSelected,
  onSelectAllSubkits,
}) => {
  if (
    !selectedKit ||
    selectedKit.distribution !== 0 ||
    !selectedKit.subkits ||
    selectedKit.subkits.length === 0
  ) {
    return null;
  }

  return (
    <div
      className={`mb-4 p-4 border-2 rounded-xl shadow-md transition-all duration-200 ${
        !canSelectAllSubkits
          ? "bg-gray-100 border-gray-300 cursor-not-allowed opacity-50"
          : areAllSubkitsSelected
            ? "bg-blue-50 border-blue-400 cursor-pointer hover:shadow-lg"
            : "bg-white border-blue-200 cursor-pointer hover:border-blue-400 hover:shadow-lg"
      }`}
      onClick={() => {
        if (canSelectAllSubkits) {
          onSelectAllSubkits(selectedKit, !areAllSubkitsSelected);
        }
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
            ★
          </div>
          <span className="text-sm font-bold text-blue-700">
            Select All Subkits
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-blue-600 font-medium">Full Kit</span>
          <input
            type="checkbox"
            checked={areAllSubkitsSelected}
            ref={(input) => {
              if (input) {
                input.indeterminate =
                  areSomeSubkitsSelected && !areAllSubkitsSelected;
              }
            }}
            disabled={!canSelectAllSubkits}
            onChange={(e) => {
              e.stopPropagation();
              onSelectAllSubkits(selectedKit, e.target.checked);
            }}
            className="transform scale-125 pointer-events-none"
          />
        </div>
      </div>
      {!canSelectAllSubkits && (
        <span className="mt-2 block text-xs text-red-500 font-medium">
          Insufficient stock
        </span>
      )}
    </div>
  );
};
