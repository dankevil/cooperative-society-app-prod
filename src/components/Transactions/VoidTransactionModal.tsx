import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Undo2, DollarSign, Calendar, User } from "lucide-react";
import { apiClient } from "@/api";

interface TransactionDetails {
  id: string;
  transactionId: string;
  customerName: string;
  accountNumber: string;
  type: string;
  amount: number;
  date: string;
  description: string;
  status: string;
  paymentMode?: string;
}

interface VoidTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: TransactionDetails | null;
  onSuccess?: () => void;
}

export const VoidTransactionModal = ({
  isOpen,
  onClose,
  transaction,
  onSuccess
}: VoidTransactionModalProps) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleVoidTransaction = async () => {
    if (!transaction) return;

    try {
      setLoading(true);

      // Call API to void the transaction
      const response = await apiClient.rejectPayment(transaction.transactionId, {
        reason: "Transaction voided by administrator"
      });

      if (response.success) {
        toast({
          title: "Transaction Voided",
          description: `Transaction ${transaction.transactionId} has been successfully voided and balances updated`,
        });

        onSuccess?.();
        onClose();
      } else {
        throw new Error(response.error || "Failed to void transaction");
      }
    } catch (error) {
      console.error("Error voiding transaction:", error);
      toast({
        title: "Void Failed",
        description: "Failed to void the transaction. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!transaction) return null;

  const isCredit = transaction.type === 'Deposit' || transaction.type === 'Loan Repayment' || transaction.type === 'Interest Credit';
  const amountColor = isCredit ? 'text-success' : 'text-danger';
  const amountSign = isCredit ? '+' : '-';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Void Transaction
          </DialogTitle>
          <DialogDescription>
            This action will reverse the transaction and update account balances
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Transaction Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Transaction Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Transaction ID</p>
                  <p className="font-mono text-sm">{transaction.transactionId}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Type</p>
                  <Badge variant={isCredit ? 'default' : 'secondary'}>
                    {transaction.type}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Customer</p>
                  <p className="font-medium">{transaction.customerName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Account</p>
                  <p className="font-mono text-sm">{transaction.accountNumber}</p>
                </div>
              </div>

              <div className="pt-2 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Amount</span>
                  <span className={`text-2xl font-bold ${amountColor}`}>
                    {amountSign}₹{transaction.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {new Date(transaction.date).toLocaleDateString()}
                  </p>
                </div>
                {transaction.paymentMode && (
                  <div>
                    <p className="text-muted-foreground">Payment Mode</p>
                    <p>{transaction.paymentMode}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Description</p>
                <p className="text-sm bg-muted/50 p-2 rounded">{transaction.description}</p>
              </div>
            </CardContent>
          </Card>

          {/* Warning */}
          <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
              <div>
                <p className="font-medium text-warning mb-1">Warning: Irreversible Action</p>
                <p className="text-sm text-muted-foreground">
                  Voiding this transaction will:
                </p>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                  <li>• Reverse the transaction amount from the account</li>
                  <li>• Update all related balances and calculations</li>
                  <li>• Mark the transaction as voided (cannot be undone)</li>
                  <li>• Create a reversal entry in the general ledger</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleVoidTransaction}
              disabled={loading}
              className="gap-2"
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  <Undo2 className="h-4 w-4" />
                  Void Transaction
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

