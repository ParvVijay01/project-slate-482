"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchPaymentsByQRID } from "@/server/payments";
import {
  FetchedPayment,
  FetchUsingQRID,
  QRPaymentDetails,
} from "@/types/payment";
import { BadgeIndianRupee, CalendarRange, ContactRound } from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

const FetchPaymesByRollNoAmountDate = () => {
  const [searchFilter, setSearchFilter] = useState<FetchUsingQRID>({
    amount: 0,
    rollNumber: 0,
    date: "",
  });

  const [searching, setSearching] = useState<boolean>(false);
  const [paymentDetails, setPaymentDetails] = useState<QRPaymentDetails[]>([]);

  const handleFetchPayment = async () => {
    setSearching(true);
    try {
      if (searchFilter.rollNumber === 0 || searchFilter.amount === 0) {
        toast.error("Please enter a valid roll number and amount");
        return;
      }

      if (!searchFilter.date) {
        toast.error("Please enter a valid date");
        return;
      }

      // fetch the data
      const response = await fetchPaymentsByQRID(searchFilter);
      // console.log(Array.isArray(response), response);
      if (Array.isArray(response.data) && response.data.length > 0) {
        for (const res_obj of response.data) {
          let PAY_ITEMS = res_obj?.paymentDataRazorpay?.items;
          let pay_list = [] as FetchedPayment[];
          for (const pay_single of PAY_ITEMS) {
            console.log(pay_single);

            const UTR =
              pay_single?.acquirer_data?.upi_transaction_id ??
              pay_single?.acquirer_data?.bank_transaction_id ??
              pay_single?.acquirer_data?.rrn ??
              "";
            const pay_object: FetchedPayment = {
              amount: pay_single?.amount / 100,
              id: pay_single?.id,
              firstname: pay_single?.notes?.name,
              rollNo: pay_single?.notes?.rollNo,
              generatedBy: pay_single?.notes?.generatedBy,
              generatedFor: pay_single?.notes?.generatedFor,
              productinfo: pay_single?.notes?.productinfo ?? "",
              status: pay_single?.status ?? "",
              utr: UTR,
            };
            pay_list.push(pay_object);
          }
          const PAY_DETAIL_OBJECT: QRPaymentDetails = {
            qrId: res_obj?.paymentDataSystem?.qrId,
            payments: pay_list,
          };

          setPaymentDetails((prev) => [...prev, PAY_DETAIL_OBJECT]);
        }
      }
      toast.success("Data fetched successfully");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Something went wrong");
    } finally {
      setSearching(false);
    }
  };

  // console.log(paymentDetails);
  // useEffect(() => {
  //   console.log(paymentDetails);
  // }, [paymentDetails]);

  return (
    <div>
      <div>
        {/* filter section */}
        <div className="grid gap-4 lg:grid-cols-4 grid-cols-3">
          {/* roll number */}
          <div className="px-4 py-2 rounded-lg bg-gray-100">
            <div className="flex flex-row gap-2 my-2 items-center justify-start">
              <ContactRound size={20} />

              <Label className="font-semi-bold text-lg">
                {" "}
                Enter Roll Number
              </Label>
            </div>
            <Input
              type="number"
              value={searchFilter.rollNumber}
              onChange={(e) =>
                setSearchFilter({
                  ...searchFilter,
                  rollNumber: e.target.valueAsNumber,
                })
              }
              placeholder="Roll Number"
            />
          </div>
          {/* amount number */}
          {/* <div className="px-4 py-2 rounded-lg bg-gray-100"> */}
          <div className="px-4 py-2 rounded-lg bg-gray-100">
            <div className="flex flex-row gap-2 my-2 items-center justify-start">
              <BadgeIndianRupee size={20} />
              <Label className="font-semi-bold text-lg">Select Amount</Label>
            </div>
            <Input
              type="number"
              value={searchFilter.amount}
              onChange={(e) =>
                setSearchFilter({
                  ...searchFilter,
                  amount: e.target.valueAsNumber,
                })
              }
              placeholder="Amount"
            />
          </div>
          {/* date */}

          <div className="px-4 py-2 rounded-lg bg-gray-100">
            <div className="flex flex-row gap-2 my-2 items-center justify-start">
              <CalendarRange size={20} /> <Label>Select Date</Label>
            </div>
            <Input
              type="date"
              value={searchFilter.date}
              onChange={(e) =>
                setSearchFilter({
                  ...searchFilter,
                  date: e.target.value,
                })
              }
              placeholder="Amount"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-1 grid-cols-2">
            {/* <Label>Actions</Label> */}
            {searching ? (
              <Button
                disabled
                className="px-4 py-2 bg-blue-600 hover:bg-blue-600 text-white"
              >
                Searching...
              </Button>
            ) : (
              <Button
                onClick={handleFetchPayment}
                className="px-4 py-2 bg-brand-n hover:bg-brand-d text-white"
              >
                Search
              </Button>
            )}
            <Button
              onClick={() => {
                setSearchFilter({
                  amount: 0,
                  date: "",
                  rollNumber: 0,
                });

                setPaymentDetails([]);
              }}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white"
            >
              Reset
            </Button>
          </div>
        </div>
      </div>
      {paymentDetails.length > 0 && (
        <Table className="my-4">
          <TableHeader>
            <TableRow>
              <TableHead>QR Code ID</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment ID</TableHead>
              <TableHead>UTR</TableHead>
              <TableHead>Product Info</TableHead>
              <TableHead>Generated By</TableHead>
              <TableHead>Generated For</TableHead>
              <TableHead>Roll No</TableHead>
              {/* <TableHead>QR Code ID</TableHead> */}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paymentDetails.length > 0 &&
              paymentDetails.map((item) => (
                <TableRow>
                  <TableCell rowSpan={item.payments.length}>
                    {item?.qrId}
                  </TableCell>
                  {Array.isArray(item.payments) &&
                    item.payments.map((payment) => (
                      <>
                        <TableCell>{payment?.amount}</TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 border-2 border-black rounded-full ${payment?.status === "captured" ? "bg-green-600 text-white font-bold" : payment?.status === "failed" ? "bg-red-600 text-white font-bold" : "bg-yellow-600 text-white font-bold"}`}
                          >
                            {payment?.status}
                          </span>

                          {/* {payment?.status} */}
                        </TableCell>
                        <TableCell>{payment?.id}</TableCell>
                        <TableCell>{payment?.utr}</TableCell>
                        <TableCell>{payment?.productinfo}</TableCell>
                        <TableCell>{payment?.generatedBy}</TableCell>
                        <TableCell>{payment?.generatedFor}</TableCell>
                        <TableCell>{payment?.rollNo}</TableCell>
                      </>
                    ))}
                </TableRow>
              ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default FetchPaymesByRollNoAmountDate;
