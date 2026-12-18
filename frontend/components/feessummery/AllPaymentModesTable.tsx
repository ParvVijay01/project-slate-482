import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText } from "lucide-react";
import { Statistics } from "./types";

interface AllPaymentModesTableProps {
  statistics: Statistics;
}

export const AllPaymentModesTable = ({
  statistics,
}: AllPaymentModesTableProps) => {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getPercentage = (amount: number, total: number) => {
    if (total === 0) return 0;
    return ((amount / total) * 100).toFixed(1);
  };

  const sortedPaymentModes = [...statistics.paymentModes].sort(
    (a, b) => b.amount - a.amount
  );

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <FileText className="h-5 w-5" />
        All Payment Modes ({statistics.paymentModes.length})
      </h3>
      <Card>
        <CardContent className="pt-6">
          <div className="rounded-md border max-h-[600px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-white z-10">
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Payment Mode</TableHead>
                  <TableHead className="text-right">Count</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">%</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedPaymentModes.map((mode, index) => (
                  <TableRow
                    key={index}
                    className={index < 10 ? "bg-blue-50/30" : ""}
                  >
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>
                      <span
                        className={
                          index < 10 ? "font-semibold text-blue-700" : ""
                        }
                      >
                        {mode.mode}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {mode.count.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-green-600 font-medium">
                      {formatAmount(mode.amount)}
                    </TableCell>
                    <TableCell className="text-right text-sm text-gray-600">
                      {getPercentage(
                        mode.amount,
                        statistics.totalAmountCollected
                      )}
                      %
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
