import React from "react";
import { TEXT_TRUNCATE_LIMIT } from "../constants/QueryConstants";

type Props = {
  text?: string;
  limit?: number;
  emptyLabel?: string;
};

// Truncates long text and reveals the full text in a floating card on hover.
const TruncatedText: React.FC<Props> = ({
  text,
  limit = TEXT_TRUNCATE_LIMIT,
  emptyLabel = "-",
}) => {
  if (!text) {
    return <span className="text-gray-400">{emptyLabel}</span>;
  }

  if (text.length <= limit) {
    return <span className="text-gray-700">{text}</span>;
  }

  return (
    <div className="relative group inline-block max-w-[10rem] align-middle">
      <span className="block truncate text-gray-700 underline decoration-dotted decoration-gray-400 cursor-help">
        {text.slice(0, limit)}...
      </span>
      <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-opacity duration-150 absolute z-50 left-1/2 -translate-x-1/2 top-full mt-2 w-72 max-h-60 overflow-y-auto rounded-lg border bg-white p-3 text-sm text-gray-800 shadow-xl whitespace-pre-wrap break-words">
        {text}
      </div>
    </div>
  );
};

export default TruncatedText;
