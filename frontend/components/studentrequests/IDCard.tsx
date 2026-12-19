"use client";
import React, { useEffect, useState } from "react";
import JsBarcode from "jsbarcode";
import { IDCardsInterface } from "../idcards/BulkIdCardExport";
import { Batch } from "@/types/Batch";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { getPhaseNumber } from "../utils/getPhaseNumber";

type Props = {
  selectedRequest: IDCardsInterface;
  CARD_WIDTH: number;
  CARD_HEIGHT: number;
  course: string;
  onCardReady?: () => void; // callback when image + barcode are both loaded
};

const IDCardComponent: React.FC<Props> = ({
  selectedRequest,
  CARD_WIDTH,
  CARD_HEIGHT,
  course,
  onCardReady,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [barcodeReady, setBarcodeReady] = useState(false);

  // Generate barcode once component mounts
  useEffect(() => {
    // For cw-nts there is no barcode — mark it ready immediately
    // if (course === "cw-nts") {
    //   setBarcodeReady(true);
    //   return;
    // }

    const timer = setTimeout(() => {
      const barcodeElement = document.getElementById(
        `modal-barcode-svg-${selectedRequest?.student?.rollNo}`,
      );
      if (barcodeElement) {
        try {
          barcodeElement.innerHTML = "";
          const rollNumber =
            selectedRequest.student.rollNo?.toString() || "000000";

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
          const rollNumber =
            selectedRequest?.student.rollNo?.toString() || "000000";
          if (barcodeElement) {
            barcodeElement.innerHTML = `<text x="80" y="35" text-anchor="middle" font-family="monospace" font-size="12" fill="#000">${rollNumber}</text>`;
          }
        }
      } else {
        // Element not found — still mark ready to avoid blocking
        setBarcodeReady(true);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [selectedRequest, course]);

  // Fire onCardReady when both image and barcode are done
  useEffect(() => {
    if (imageLoaded && barcodeReady && onCardReady) {
      onCardReady();
    }
  }, [imageLoaded, barcodeReady, onCardReady]);

  const batches = useSelector((state: RootState) => state.batches);
  const [batchColor, setbatchColor] = useState<
    { batchName: string; color: string }[]
  >([]);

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
          className={`flex w-100 ${course === "cw-nts" ? "h-[60px]" : "h-[80px]"} text-white `}
        >
          <div className="w-[3%] bg-brand-n"></div>
          <div className="w-[37%] flex justify-center items-center">
            {" "}
            <img
              src="/logo-placeholder-wide.png"
              style={{
                objectFit: "contain",
                height: `${course === "cw-nts" ? "60px" : "75px"}`,
              }}
              alt="Logo placeholder"
            />
          </div>
          <div className="w-[60%] bg-brand-n flex flex-row gap-3  justify-center items-center text-center p-2">
            <div
              className={`${course === "cw-nts" ? "text-3xl" : "text-2xl"}  font-semibold`}
            >
              {course === "cw-nts" ? "NTS -" : "ID-CARD -"}
              {/* ID CARD -{" "} */}
            </div>
            <div
              className={`${course === "cw-nts" ? "text-3xl" : "text-4xl"} font-bold`}
            >
              {`${course === "cw-nts" ? "2026-2027" : selectedRequest.student.sessionYear}`}
            </div>
          </div>
        </div>

        <div className="w-full mt-4">
          <p
            className={`${course === "cw-nts" ? "text-2xl" : "text-5xl"}  text-red-600  text-center font-extrabold`}
          >
            PRE-MEDICAL
          </p>
          <p
            className={`${course === "cw-nts" ? "text-2xl" : "text-4xl"} text-black  text-center font-extrabold mt-1`}
          >
            {`${
              selectedRequest?.student?.course.toUpperCase() === "CW-NTS"
                ? selectedRequest?.student?.batch?.toUpperCase() || "CW-NTS"
                : selectedRequest?.student?.course.toUpperCase() === "ACHIEVER"
                  ? `${selectedRequest?.student?.course.toUpperCase()} - [PHASE-${getPhaseNumber(selectedRequest?.student?.batch?.slice(3, 4) ?? "")}]`
                  : `${selectedRequest?.student?.course.toUpperCase()} - [PHASE-${selectedRequest?.student?.phase}]`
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
              selectedRequest?.student?.image?.url
                ? selectedRequest?.student?.image?.url
                : "https://placehold.co/600x400/png"
            }
            style={{
              width: `${course === "cw-nts" ? "120px" : "160px"}`,
              height: `${course === "cw-nts" ? "120px" : "160px"}`,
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
              className={`rounded-full w-[80px] h-[80px] ${course === "cw-nts" ? "bg-transparent" : "bg-blue-100"}  opacity-45`}
            ></div>
          </div>
        </div>

        {/* NAME */}
        <div className="w-full flex flex-row mt-2 relative justify-center items-center">
          {course !== "cw-nts" && (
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
                course === "cw-nts"
                  ? "text-xl"
                  : selectedRequest?.student?.name?.length > 18
                    ? "text-2xl"
                    : "text-3xl"
              }  text-center text-brand-n font-extrabold`}
            >
              {selectedRequest?.student?.name
                ?.split(" ")
                ?.splice(0, 2)
                ?.map((word) => `${word} `) || "-"}
            </p>
            {course !== "cw-nts" && (
              <p
                className={`text-3xl text-center text-black  ${
                  batchColor.find(
                    (b) =>
                      b.batchName ===
                      selectedRequest?.student?.batch?.toUpperCase(),
                  )?.color
                }  mb-1 rounded-sm p-1  font-extrabold`}
              >
                {selectedRequest?.student?.batch ?? "N/A"} /{" "}
                {selectedRequest?.student?.rollNoSuffix ?? "N/A"}
              </p>
            )}

            {/* DETAILS */}
            <div
              className={`${
                selectedRequest?.pendingAmount === 0
                  ? "bg-green-500"
                  : "bg-red-500"
              }  text-white px-2 py-1 rounded-md mx-4 w-fit mb-1 flex justify-center items-center text-center `}
            >
              <p
                style={{
                  textAlign: "center",
                  margin: "0",
                }}
                className={`font-bold ${course === "cw-nts" ? "text-lg" : "text-2xl"} `}
              >
                <b>ROLL No - </b> {selectedRequest?.student?.rollNo || "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* BARCODE */}
        {/* {course !== "cw-nts" && ( */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <svg
            id={`modal-barcode-svg-${selectedRequest?.student?.rollNo}`}
            style={{
              width: course === "cw-nts" ? "180px" : "250px",
              height: course === "cw-nts" ? "80px" : "100px",
              margin: "0 auto",
            }}
          />
        </div>
        {/* )} */}

        {course === "cw-nts" ? (
          <div
            className={`${course === "cw-nts" ? "text-lg" : "text-3xl mt-2"} text-3xl text-black  text-center font-bold `}
          >
            MEDIUM - {selectedRequest?.student?.medium?.toUpperCase() || "N/A"}
          </div>
        ) : (
          <div
            className={`${
              course === "cw-nts"
                ? "text-xl"
                : (selectedRequest?.student?.parent?.fatherName?.length ?? 0) >
                    12
                  ? "text-2xl"
                  : "text-3xl"
            } text-3xl text-black  text-center font-bold mt-2`}
          >
            {selectedRequest?.student?.gender?.toLowerCase()?.startsWith("m")
              ? "S/o "
              : selectedRequest?.student?.gender?.toLowerCase()?.startsWith("f")
                ? "D/o "
                : " "}
            {selectedRequest?.student?.parent?.fatherName?.toUpperCase() ||
              "N/A"}
          </div>
        )}

        {/* ADDRESS */}
        <div className="text-xl px-4 text-black/90  text-center font-bold mt-2">
          {course === "cw-nts" ? (
            <div>
              <b>TEST CENTER: </b>
              <p className="text-lg">
                {" "}
                {selectedRequest?.student?.examCenter?.address
                  ?.toUpperCase()
                  ?.split(" ")
                  ?.slice(0, 3)
                  ?.map((item) => `${item} `)}
                ,{selectedRequest?.student?.examCenter?.city?.toUpperCase()}
              </p>
            </div>
          ) : (
            // selectedRequest?.student?.currentAddress?.toUpperCase()

            selectedRequest?.student?.currentAddress
              ?.toUpperCase()
              ?.split(" ")
              ?.splice(0, 4)
              .map((word) => `${word} `)
          )}
        </div>

        <div>
          {course === "cw-nts" ? (
            <div className="flex flex-col  bottom-0 w-full">
              <div
                className={` text-white font-bold ${course === "cw-nts" ? "text-sm" : "text-xl"}  text-center py-2 border  ${
                  selectedRequest?.student?.batch?.startsWith("MNP")
                    ? "bg-blue-500"
                    : selectedRequest?.student?.batch?.startsWith("MEP")
                      ? "bg-brand-n"
                      : "bg-brand-n"
                }`}
              >
                <p>
                  PLOT NO. 5 & 6 DISTRICT CENTER, JAWAHAR NAGAR, KOTA
                  (RAJASTHAN)-324005
                </p>
              </div>{" "}
              <div className="text-white   w-full  py-2 flex justify-center items-center bg-blue-900 text-center text-lg font-bold">
                Helpline No. +91 92115 58168
              </div>
            </div>
          ) : (
            <>
              {" "}
              <div
                className={` text-white font-bold ${course === "cw-nts" ? "text-sm" : "text-xl"}  text-center py-2 border  ${
                  selectedRequest?.student?.batch?.startsWith("MNP")
                    ? "bg-blue-500"
                    : selectedRequest?.student?.batch?.startsWith("MEP")
                      ? "bg-brand-n"
                      : "bg-brand-n"
                }`}
              >
                <p>
                  PLOT NO. 5 & 6 DISTRICT CENTER, JAWAHAR NAGAR, KOTA
                  (RAJASTHAN)-324005
                </p>
              </div>
              <div className="bg-yellow-200   text-black/70 text-center text-xs font-extrabold">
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

export default IDCardComponent;
