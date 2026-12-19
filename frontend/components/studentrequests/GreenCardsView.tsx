import { GreenIDCards } from "@/types/Student";
import React, { useEffect, useState } from "react";
import { RootState } from "../redux/store";
import { useSelector } from "react-redux";
import { Batch } from "@/types/Batch";
import JsBarcode from "jsbarcode";
import { getPhaseNumber } from "../utils/getPhaseNumber";

type Props = {
  selectedRequest: GreenIDCards;
  CARD_WIDTH: number;
  CARD_HEIGHT: number;
  onCardReady?: () => void; // callback when image + barcode are both loaded
};

const GreenCardsView: React.FC<Props> = ({
  selectedRequest,
  CARD_WIDTH,
  CARD_HEIGHT,
  onCardReady,
}) => {
  const [batchColor, setbatchColor] = useState<
    { batchName: string; color: string }[]
  >([]);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [barcodeReady, setBarcodeReady] = useState(false);

  // Generate barcode
  useEffect(() => {
    // cw-nts has no barcode — mark ready immediately
    if (selectedRequest?.course?.toLowerCase() === "cw-nts") {
      setBarcodeReady(true);
      return;
    }

    const timer = setTimeout(() => {
      const barcodeElement = document.getElementById(
        `modal-barcode-svg-${selectedRequest?.rollNo}`,
      );
      if (barcodeElement) {
        try {
          barcodeElement.innerHTML = "";
          const rollNumber = selectedRequest.rollNo?.toString() || "000000";

          JsBarcode(barcodeElement, rollNumber, {
            format: "CODE128",
            lineColor: "#000",
            width: 2,
            height: 60,
            displayValue: false,
            background: "#ffffff",
            margin: 10,
          });

          setBarcodeReady(true);
        } catch (error) {
          console.error("Barcode generation error:", error);
          setBarcodeReady(true);
          const rollNumber = selectedRequest.rollNo?.toString() || "000000";
          if (barcodeElement) {
            barcodeElement.innerHTML = `<text x="80" y="35" text-anchor="middle" font-family="monospace" font-size="12" fill="#000">${rollNumber}</text>`;
          }
        }
      } else {
        // Element not found — still unblock
        setBarcodeReady(true);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [selectedRequest]);

  // Fire onCardReady once both image AND barcode are done
  useEffect(() => {
    if (imageLoaded && barcodeReady && onCardReady) {
      onCardReady();
    }
  }, [imageLoaded, barcodeReady, onCardReady]);

  const batches = useSelector((state: RootState) => state.batches);
  useEffect(() => {
    if (Array.isArray(batches)) {
      batches.forEach((b: Batch) => {
        if (b.timing === "MORNING") {
          setbatchColor((prev) => [
            ...prev,
            { batchName: b.name.toUpperCase(), color: "bg-cyan-300" },
          ]);
        } else if (b.timing === "EVENING") {
          setbatchColor((prev) => [
            ...prev,
            { batchName: b.name.toUpperCase(), color: "bg-orange-300" },
          ]);
        }
      });
    }
  }, []);

  return (
    <div className="flex justify-center">
      <div
        className="id-card-element relative rounded-lg shadow border bg-cover"
        style={{
          width: `${CARD_WIDTH}px`,
          height: `${CARD_HEIGHT}px`,
          backgroundImage: "url('/logo/id_bg.png')",
          display: "flex",
          flexDirection: "column",
          gap: "5px",
        }}
      >
        <div
          className={`flex w-100 ${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "h-[60px]" : "h-[80px]"} text-white `}
        >
          <div className="w-[3%] bg-brand-n"></div>
          <div className="w-[37%] flex justify-center items-center">
            {" "}
            <img
              src="/logo-placeholder-wide.png"
              style={{
                objectFit: "contain",
                height: `${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "45px" : "75px"}`,
              }}
              alt="Logo placeholder"
            />
          </div>
          <div className="w-[60%] bg-brand-n flex flex-row gap-3  justify-center items-center text-center p-2">
            <div
              className={`${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "text-2xl" : "text-2xl"}  font-semibold`}
            >
              ID CARD -{" "}
            </div>
            <div
              className={`${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "text-3xl" : "text-4xl"} font-bold`}
            >
              {`${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "2026" : selectedRequest?.sessionYear}`}
            </div>
          </div>
        </div>

        <div className="w-full mt-4">
          <p
            className={`${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "text-3xl" : "text-5xl"}  text-red-600  text-center font-extrabold`}
          >
            PRE-MEDICAL
          </p>
          <p
            className={`${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "text-2xl" : "text-4xl"} text-black  text-center font-extrabold mt-2`}
          >
            {`${
              selectedRequest?.course?.toUpperCase() === "CW-NTS"
                ? "CW-NTS 2.0"
                : selectedRequest?.course?.toUpperCase() === "ACHIEVER"
                  ? `${selectedRequest?.course?.toUpperCase()} - [PHASE-${getPhaseNumber(selectedRequest?.batch?.slice(3, 4) ?? "")}]`
                  : `${selectedRequest?.course?.toUpperCase()} - [PHASE-${selectedRequest?.batch?.charAt(selectedRequest?.batch.length - 1)}]`
            }  `}
          </p>
        </div>

        {/* PHOTO */}
        <div
          className="w-full h-fit flex justify-center items-center mt-2 "
          style={{ display: "flex", justifyContent: "center" }}
        >
          <div className="w-[30%]"></div>
          <img
            className="w-[40%] h-[40%]"
            crossOrigin="anonymous"
            src={
              selectedRequest?.image
                ? selectedRequest?.image
                : "https://placehold.co/600x400/png"
            }
            style={{
              width: `${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "140px" : "160px"}`,
              height: `${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "140px" : "160px"}`,
              borderRadius: "6px",
              border: "3px solid #0499A3",
              objectFit: "cover",
              backgroundColor: "#f3f4f6",
            }}
            alt="Student Photo"
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.src = "https://placehold.co/600x400/png";
              setImageLoaded(true);
            }}
            onLoad={() => {
              setImageLoaded(true);
            }}
          />

          <div className="w-[30%] flex justify-center items-center">
            <div
              className={`rounded-full w-[80px] h-[80px] ${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "bg-transparent" : "bg-blue-100"}  opacity-45`}
            ></div>
          </div>
        </div>

        {/* NAME */}
        <div className="w-full flex flex-row mt-2 relative justify-center items-center">
          {selectedRequest?.course?.toLowerCase() !== "cw-nts" && (
            <div className="absolute flex flex-col justify-center items-center gap-8 mt-2 left-4">
              <div className="w-[30px] h-[30px] border border-black rounded-full bg-green-500"></div>
              <div className="w-[30px] h-[30px] border border-black rounded-full bg-yellow-500"></div>
              <div className="w-[30px] h-[30px] border border-black rounded-full bg-red-500"></div>
            </div>
          )}

          <div className="flex justify-center items-center flex-col">
            <p
              style={{
                textAlign: "center",
                textTransform: "uppercase",
                margin: "0",
              }}
              className={`${
                selectedRequest?.course?.toLowerCase() === "cw-nts"
                  ? "text-2xl"
                  : selectedRequest?.name?.length > 18
                    ? "text-2xl"
                    : "text-3xl"
              }  text-center text-brand-n font-extrabold`}
            >
              {selectedRequest?.name
                ?.split(" ")
                ?.splice(0, 2)
                ?.map((word) => `${word} `) || "-"}
            </p>
            {selectedRequest?.course?.toLowerCase() !== "cw-nts" && (
              <p
                className={`text-3xl text-center text-black  ${
                  batchColor.find(
                    (b) =>
                      b.batchName === selectedRequest?.batch?.toUpperCase(),
                  )?.color
                }  mb-1 rounded-sm p-1  font-extrabold`}
              >
                {selectedRequest?.batch ?? "N/A"} /{" "}
                {selectedRequest?.rollNoSuffix ?? ""}
              </p>
            )}

            {/* DETAILS */}
            <div
              className={` ${selectedRequest?.feeSubmissionCompletely ? "bg-green-500" : "bg-red-500"}
                   text-white px-2 py-1 rounded-md mx-4 w-fit mb-1 flex justify-center items-center text-center `}
            >
              <p
                style={{
                  textAlign: "center",
                  margin: "0",
                }}
                className={`font-bold ${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "text-lg" : "text-2xl"} `}
              >
                <b>ROLL No - </b> {selectedRequest?.rollNo || "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* BARCODE */}
        {selectedRequest?.course?.toLowerCase() !== "cw-nts" && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <svg
              id={`modal-barcode-svg-${selectedRequest?.rollNo}`}
              style={{
                width: "250px",
                height: "100px",
                margin: "0 auto",
              }}
            />
          </div>
        )}

        {selectedRequest?.course?.toLowerCase() === "cw-nts" ? (
          <div
            className={`${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "text-xl" : "text-3xl mt-2"} text-3xl text-black  text-center font-bold `}
          >
            MEDIUM - {selectedRequest?.medium?.toUpperCase() || "N/A"}
          </div>
        ) : (
          <div
            className={`${
              selectedRequest?.course?.toLowerCase() === "cw-nts"
                ? "text-xl"
                : selectedRequest?.fatherName?.length > 12
                  ? "text-2xl"
                  : "text-3xl"
            }  text-black  text-center font-bold mt-2`}
          >
            {selectedRequest?.gender?.toLowerCase()?.startsWith("m")
              ? "S/o "
              : selectedRequest?.gender?.toLowerCase()?.startsWith("f")
                ? "D/o "
                : " "}
            {selectedRequest?.fatherName?.toUpperCase() || "N/A"}
          </div>
        )}

        {/* ADDRESS */}
        <div className="text-sm text-black/90  text-center font-bold mt-2">
          {selectedRequest?.course?.toLowerCase() === "cw-nts" ? (
            <div>
              <b>CENTER: </b>
              <p> {selectedRequest?.examCenter?.toUpperCase()}</p>
            </div>
          ) : (
            selectedRequest?.address
              ?.toUpperCase()
              ?.split(" ")
              ?.splice(0, 4)
              .map((word) => `${word} `)
          )}
        </div>

        <div>
          {selectedRequest?.course?.toLowerCase() === "cw-nts" ? (
            <>
              {" "}
              <div className="text-white absolute bottom-0 w-full  py-2 flex justify-center items-center bg-blue-900 text-center text-lg font-bold">
                Helpline No. +91 92115 58168
              </div>
            </>
          ) : (
            <>
              {" "}
              <div
                className={` text-white font-bold ${selectedRequest?.course?.toLowerCase() === "cw-nts" ? "text-sm" : "text-xl"}  text-center py-2 border  ${
                  selectedRequest?.batch?.startsWith("MNP")
                    ? "bg-blue-500"
                    : selectedRequest?.batch?.startsWith("MEP")
                      ? "bg-brand-n"
                      : "bg-brand-n"
                }`}
              >
                <p>
                  PLOT NO. 5 & 6 DISTRICT CENTER, JAWAHAR NAGAR, KOTA
                  (RAJASTHAN)-324005
                </p>
              </div>
              <div className="bg-white text-black/70 text-center text-sm font-bold">
                STUDENT WILL NOT BE ALLOWED IN INSTITUTE CAMPUS WITHOUT THIS
                ID-CARD
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default GreenCardsView;
