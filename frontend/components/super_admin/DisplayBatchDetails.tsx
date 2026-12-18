// import { Calendar1, GraduationCap, School } from "lucide-react";
import { useAppSelector } from "../redux/hooks";
import { useMemo } from "react";
import { RootState } from "../redux/store";
import BatchDetailsCard from "./BatchDetailCard";

interface propSubtype {
  _id: string;
  count: number;
}

type Props = {
  batchWiseAchiever: propSubtype[];
};

type Batch = {
  name: string;
  capacity: number;
  timing: number;
  isAdmissionOpen: boolean;
  count?: number;
  medium?: string;
  gender?: string;
};

const DisplayBatchDetails: React.FC<Props> = ({ batchWiseAchiever }) => {
  // get all batches from context
  const BATCHES = useAppSelector((state: RootState) => state.batches);

  const sortedData = useMemo(() => {
    const existedAchiverBatches: Record<string, Batch> = {};

    const data = {
      "PHASE-1": [] as Batch[],
      "PHASE-2": [] as Batch[],
      "PHASE-3": [] as Batch[],
      "PHASE-4": [] as Batch[],
      "PHASE-5": [] as Batch[],
      "PHASE-6": [] as Batch[],
      "PHASE-7": [] as Batch[],
    };

    // extract the achiever batches only
    BATCHES.forEach((element: Batch) => {
      if (element?.name?.includes("maz")) {
        if (!existedAchiverBatches[element?.name]) {
          existedAchiverBatches[element?.name] = element;
        }
      }
    });

    // console.log(existedAchiverBatches);

    // now go through the actual achiver data
    Array.isArray(batchWiseAchiever) &&
      batchWiseAchiever.forEach((item: propSubtype) => {
        const batchDataOfSelectedBatch =
          existedAchiverBatches[item._id?.toLowerCase()];

        const finalData = {
          ...batchDataOfSelectedBatch,
          count: item.count,
        };

        if (item._id?.toUpperCase().includes("MAZA")) {
          data["PHASE-1"].push(finalData);
        } else if (item._id?.toUpperCase().includes("MAZB")) {
          data["PHASE-2"].push(finalData);
        } else if (item._id?.toUpperCase().includes("MAZC")) {
          data["PHASE-3"].push(finalData);
        } else if (item._id?.toUpperCase().includes("MAZD")) {
          data["PHASE-4"].push(finalData);
        } else if (item._id?.toUpperCase().includes("MAZE")) {
          data["PHASE-5"].push(finalData);
        } else if (item._id?.toUpperCase().includes("MAZF")) {
          data["PHASE-6"].push(finalData);
        } else if (item._id?.toUpperCase().includes("MAZG")) {
          data["PHASE-7"].push(finalData);
        }
      });
    return data;
  }, [BATCHES, batchWiseAchiever]);

  // console.log(sortedData);
  return (
    <div className="grid gap-4 lg:grid-cols-2 grid-cols-1 mx-auto my-4 px-2">
      {/* <div className="w-fit rounded-lg bg-blue-50 p-3 shadow-sm">
        <div className="bg-brand-n text-white px-3 py-2 items-center flex flex-row gap-4 w-fit rounded-lg">
          <h2 className="font-bold">PHASE 1</h2>
          <p className="flex flex-row gap-2">
            <Calendar1 size={20} /> Starts 13 May 2026
          </p>
          <p className="flex flex-row gap-2">
            <School size={20} /> English Medium
          </p>
        </div>
        <div>
          {sortedData["PHASE-1"].map((item: Batch) => (
            <div className="flex justify-center gap-4 w-full bg-green-100 font-bold rounded-lg border-b-2 py-2 border-brand-n my-2">
              <p className="flex flex-row gap-2">
                {" "}
                <GraduationCap /> {item?.name?.toUpperCase()}
              </p>
              |
              <p>
                {item?.count} / {item.capacity}
              </p>
              |<p>{item?.gender}</p>|<p>{item?.timing}</p>
            </div>
          ))}
        </div>
      </div> */}
      <BatchDetailsCard
        phase="PHASE 1"
        startFrom="13 May & 7 June 2026"
        medium="English Medium"
        icon="N/A"
        batches={sortedData["PHASE-1"]}
      />
      <BatchDetailsCard
        phase="PHASE 2"
        startFrom="28 June & 5 July 2026"
        medium="English & Hindi Medium"
        icon="N/A"
        batches={sortedData["PHASE-2"]}
      />
      <BatchDetailsCard
        phase="PHASE 3"
        startFrom="19 July 2026"
        medium="English Medium"
        icon="N/A"
        batches={sortedData["PHASE-3"]}
      />
      <BatchDetailsCard
        phase="PHASE 4"
        startFrom="26 July 2026"
        medium="English Medium"
        icon="N/A"
        batches={sortedData["PHASE-4"]}
      />
      <BatchDetailsCard
        phase="PHASE 5"
        startFrom="2 August 2026"
        medium="English & Hindi Medium"
        icon="N/A"
        batches={sortedData["PHASE-5"]}
      />
      <BatchDetailsCard
        phase="PHASE 6"
        startFrom="9 Aug & 16 Aug & 2 Sept 2026"
        medium="English  Medium"
        icon="N/A"
        batches={sortedData["PHASE-6"]}
      />
      {/* <BatchDetailsCard
        phase="PHASE 7"
        startFrom="Starts 16 August 2026"
        medium="English  Medium"
        icon="N/A"
        batches={sortedData["PHASE-7"]}
      /> */}
    </div>
  );
};

export default DisplayBatchDetails;
