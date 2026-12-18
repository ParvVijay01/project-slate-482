import React from "react";
import { ColorLegendProps } from "./types";

export const ColorLegend: React.FC<ColorLegendProps> = () => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
      <h4 className="text-sm font-semibold text-gray-700 mb-3">
        Color Coding Legend
      </h4>
      <div className="grid grid-cols-2 lg:grid-cols-2 gap-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-100 border border-green-500"></div>
          <span className="text-gray-600">Assigned & In Stock</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-orange-100 border border-orange-500"></div>
          <span className="text-gray-600">Assigned & Out of Stock</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-100 border border-red-500"></div>
          <span className="text-gray-600">Not Assigned & Out of Stock</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gray-200 border border-gray-400"></div>
          <span className="text-gray-600">Cannot Assign (Rule Restricted)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-white border border-gray-300"></div>
          <span className="text-gray-600">Not Assigned & In Stock</span>
        </div>
      </div>
    </div>
  );
};
