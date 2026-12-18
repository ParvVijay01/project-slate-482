import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreditCard } from "lucide-react";
import { PaymentMode, Statistics } from "./types";

interface TopPaymentModesTableProps {
  statistics: Statistics;
}

export const TopPaymentModesTable = ({
  statistics,
}: TopPaymentModesTableProps) => {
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
  const topPaymentModes = sortedPaymentModes.slice(0, 10);

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <CreditCard className="h-5 w-5" />
        Top 10 Payment Modes
      </h3>
      <Card>
        <CardContent className="pt-6">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Payment Mode</TableHead>
                  <TableHead className="text-right">
                    Transaction Count
                  </TableHead>
                  <TableHead className="text-right">Total Amount</TableHead>
                  <TableHead className="text-right">Percentage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topPaymentModes.map((mode, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>
                      <span className="font-medium">{mode.mode}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      {mode.count.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-green-600">
                      {formatAmount(mode.amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {getPercentage(
                          mode.amount,
                          statistics.totalAmountCollected
                        )}
                        %
                      </span>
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
