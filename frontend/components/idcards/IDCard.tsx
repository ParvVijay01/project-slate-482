import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import JsBarcode from "jsbarcode";
import * as htmlToImage from "html-to-image";
import {
  getIDCardInfoByFormNumber,
  getIDCardInfoByRollNumber,
} from "@/server/confirmadmission";
import StudentRequests from "../studentrequests/StudentRequests";

interface IDCARD {
  name: string;
  rollNo: string;
  batch: string;
  session: string;
  image: string;
}

const CARD_WIDTH = 320; // px (scales well)
const CARD_HEIGHT = 520; // px

const IDCard = () => {
  const [searching, setSearching] = useState(false);
  const [idCardDetails, setIDCardDetails] = useState<IDCARD | null>(null);

  const formRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const barcodeRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!idCardDetails) return;

    JsBarcode(barcodeRef.current, idCardDetails.rollNo || "000000", {
      format: "CODE128",
      lineColor: "#000",
      width: 2,
      height: 60,
      displayValue: false,
    });
  }, [idCardDetails]);

  const fetchFormDetailsByNumber = async () => {
    try {
      const val = formRef.current?.value.trim();
      if (!val) return toast.error("Please enter form number");

      setSearching(true);
      const response = await getIDCardInfoByFormNumber(val);
      setIDCardDetails(response.data);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ?? "Error getting form details",
      );
    } finally {
      setSearching(false);
    }
  };
  const fetchFormDetailsByRollNumber = async () => {
    try {
      const val = formRef.current?.value.trim();
      if (!val) return toast.error("Please enter form number");

      setSearching(true);
      const response = await getIDCardInfoByRollNumber(val);
      setIDCardDetails(response.data);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ?? "Error getting form details",
      );
    } finally {
      setSearching(false);
    }
  };

  // PRINT AS HD SVG
  const handlePrint = () => {
    if (!cardRef.current) return;

    htmlToImage.toSvg(cardRef.current).then((svgUrl) => {
      const w = window.open("", "", "width=600,height=800");
      w?.document.write(`
        <html>
          <head><title>ID Card</title></head>
          <body style="margin:0;padding:0;">
            <img src="${svgUrl}" style="width:100%;height:auto;" />
          </body>
        </html>
      `);
      w?.document.close();
      setTimeout(() => {
        w?.print();
        w?.close();
      }, 300);
    });
  };

  // DOWNLOAD AS SVG
  const handleDownload = () => {
    if (!cardRef.current) return;

    htmlToImage
      .toPng(cardRef.current, {
        quality: 1.0,
        pixelRatio: 2, // Higher resolution
      })
      .then((dataUrl) => {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `${idCardDetails?.rollNo}-idcard.png`;
        a.click();
      })
      .catch((error) => {
        toast.error("Failed to download ID card");
        console.error("Download error:", error);
      });
  };

  // DOWNLOAD AS SVG
  const handleDownloadSVG = () => {
    if (!cardRef.current) return;

    htmlToImage
      .toSvg(cardRef.current)
      .then((dataUrl) => {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `${idCardDetails?.rollNo}-idcard.svg`;
        a.click();
      })
      .catch((error) => {
        toast.error("Failed to download SVG");
        console.error("SVG download error:", error);
      });
  };

  return (
    <div className="flex flex-col items-center">
      {/* SEARCH SECTION */}
      <StudentRequests />
      <div className="w-full max-w-fit bg-white shadow p-6 mt-6 rounded-lg flex gap-3">
        <div className=" w-full flex flex-row gap-5">
          <input
            type="number"
            ref={formRef}
            className="w-full border px-3 py-2 rounded"
          />
          <button
            onClick={fetchFormDetailsByNumber}
            className="bg-blue-600 text-white px-4 w-full py-2 rounded-lg"
          >
            {searching ? "Loading..." : "Search By Form Number"}
          </button>
          <button
            onClick={fetchFormDetailsByRollNumber}
            className="bg-orange-600 text-white px-4 w-full py-2 rounded-lg"
          >
            {searching ? "Loading..." : "Search by Roll Number"}
          </button>
        </div>
      </div>

      {/* BUTTONS */}
      {idCardDetails && (
        <div className="flex gap-4 my-4">
          {/* <button
            onClick={handlePrint}
            className="px-4 py-2 bg-blue-600 text-white rounded"
          >
            Print
          </button> */}
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors duration-200"
          >
            Download PNG
          </button>
          <button
            onClick={handleDownloadSVG}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors duration-200"
          >
            Download SVG
          </button>
        </div>
      )}

      {/* ID CARD */}
      {idCardDetails && (
        <div
          ref={cardRef}
          className="relative rounded-lg shadow border bg-cover"
          style={{
            width: `${CARD_WIDTH}px`,
            height: `${CARD_HEIGHT}px`,
            padding: "16px",
            backgroundImage: "url('/logo/id_bg.png')",
            display: "flex",
            flexDirection: "column",
            gap: "5px",
          }}
        >
          {/* LEFT SHAPE */}
          {/* LEFT SHAPE */}
          <div
            className="bg-blue-500 [clip-path:ellipse(85%_40%_at_1%_52%)]"
            style={{
              position: "absolute",
              top: "70px",
              left: "0",
              width: "40px",
              height: "200px",
              zIndex: 10,
            }}
          />

          {/* RIGHT SHAPE */}
          <div
            className="bg-blue-500 [clip-path:ellipse(85%_40%_at_98%_52%)]"
            style={{
              position: "absolute",
              top: "70px",
              right: "0",
              width: "40px",
              height: "200px",
              zIndex: 10,
            }}
          />

          {/* LOGO */}
          <div className="flex justify-center">
            <img
              src="/logo-placeholder-wide.png"
              alt="Logo placeholder"
              style={{ height: "60px", objectFit: "contain" }}
            />
          </div>

          {/* SESSION */}
          <p className="text-center font-semibold text-[0.9rem]">
            SESSION {idCardDetails.session}
          </p>

          {/* PHOTO */}
          <div className="flex justify-center">
            <img
              src={idCardDetails?.image || "https://placehold.co/200x200/png"}
              style={{
                width: "115px",
                height: "115px",
                borderRadius: "6px",
                border: "3px solid #0499A3",
                objectFit: "cover",
              }}
            />
          </div>

          {/* NAME */}
          <p className="text-center font-bold text-[1.2rem] uppercase">
            {idCardDetails.name}
          </p>

          {/* DETAILS */}
          <p className="text-center text-[1rem]">
            <b>ROLL NO:</b> {idCardDetails.rollNo}
          </p>
          <p className="text-center text-[1rem]">
            <b>BATCH:</b> {idCardDetails.batch}
          </p>

          {/* BARCODE */}
          <div className="flex justify-center items-center">
            <svg
              ref={barcodeRef}
              style={{ width: "160px", height: "60px", margin: "0 auto" }}
            />
          </div>

          {/* ADDRESS */}
          <p className="text-[0.9rem] leading-tight text-center text-sm">
            <b>Centre Add.:</b>
            <br />
            PLOT NO. 5 & 6 DISTRICT CENTER, JAWAHAR NAGAR, KOTA
            (RAJASTHAN)-324005
          </p>

          {/* HELP LINE */}
          <p className="text-[1rem] font-semibold">
            Help Line Number: +91 92115 58168
          </p>
        </div>
      )}
    </div>
  );
};

export default IDCard;
