import {
  Ban,
  Calendar1,
  ChartBar,
  CircleCheckBig,
  GraduationCap,
  School,
} from "lucide-react";

type Batch = {
  name: string;
  capacity: number;
  timing: number;
  isAdmissionOpen: boolean;
  count?: number;
  gender?: string;
  priority?: number;
  medium?: string;
};

type Props = {
  phase: string;
  startFrom: string;
  icon: string;
  medium: string;
  batches: Batch[];
};

const BatchDetailsCard: React.FC<Props> = ({
  phase,
  startFrom,
  medium,
  batches,
}) => {
  const BATCHES = [...batches].sort((a, b) => {
    return (a?.priority ?? 0) - (b?.priority ?? 0);
  });

  const totalStudents = BATCHES.reduce(
    (acc, data) => acc + Number(data.count ?? 0),
    0
  );

  return (
    <div
      className="w-full rounded-lg overflow-hidden border-2"
      style={{ borderColor: "#139bab" }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2"
        style={{ backgroundColor: "#139bab", color: "#ffffff" }}
      >
        <h2 className="font-bold text-base tracking-wide">{phase}</h2>

        <span className="flex items-center gap-1.5 text-sm font-medium">
          <Calendar1 size={15} />
          {startFrom}
        </span>

        <span className="flex items-center gap-1.5 text-sm font-medium">
          <School size={15} />
          {medium}
        </span>

        <span className="flex items-center gap-1.5 text-sm font-medium">
          <ChartBar size={15} />
          {totalStudents} enrolled
        </span>
      </div>

      {/* Batch rows */}
      <div className="bg-white divide-y" style={{ borderColor: "#e5e7eb" }}>
        {BATCHES.length === 0 && (
          <p className="px-4 py-3 text-sm text-gray-400 italic">
            No batches available
          </p>
        )}

        {BATCHES.map((item: Batch, idx: number) => (
          <div
            key={idx}
            className="flex flex-wrap items-center justify-between px-4 py-2.5 gap-x-4 gap-y-1"
          >
            {/* Batch name */}
            <span className="flex items-center gap-2 font-bold text-sm" style={{ color: "#0f7c89" }}>
              <GraduationCap size={16} style={{ color: "#139bab" }} />
              {item?.name?.toUpperCase()}
            </span>

            {/* Metadata pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {/* Count / Capacity */}
              <span
                className="px-2.5 py-0.5 rounded-md"
                style={{ backgroundColor: "#e6f7f9", color: "#0f7c89" }}
              >
                {item?.count ?? 0} / {item.capacity}
              </span>

              {/* Gender */}
              {item?.gender && (
                <span
                  className="px-2.5 py-0.5 rounded-md"
                  style={{ backgroundColor: "#f0fafb", color: "#139bab" }}
                >
                  {item.gender}
                </span>
              )}

              {/* Timing */}
              {item?.timing && (
                <span
                  className="px-2.5 py-0.5 rounded-md"
                  style={{ backgroundColor: "#f0fafb", color: "#139bab" }}
                >
                  {item.timing}
                </span>
              )}

              {/* Medium */}
              {item?.medium && (
                <span
                  className="px-2.5 py-0.5 rounded-md"
                  style={{ backgroundColor: "#f0fafb", color: "#139bab" }}
                >
                  {item.medium}
                </span>
              )}

              {/* Admission status */}
              {item.isAdmissionOpen ? (
                <span
                  className="flex items-center gap-1 px-2.5 py-0.5 rounded-md text-white"
                  style={{ backgroundColor: "#15803d" }}
                >
                  <CircleCheckBig size={12} />
                  Adm. Open
                </span>
              ) : (
                <span
                  className="flex items-center gap-1 px-2.5 py-0.5 rounded-md text-white"
                  style={{ backgroundColor: "#b91c1c" }}
                >
                  <Ban size={12} />
                  Adm. Closed
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BatchDetailsCard;
