import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { DollarSign, CreditCard, Banknote } from "lucide-react";
import { apiClient } from "@/api";

interface BulkDepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountNumber: string;
  customerName: string;
}

export const BulkDepositModal = ({
  isOpen,
  onClose,
  accountNumber,
  customerName
}: BulkDepositModalProps) => {
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid deposit amount",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const depositData = {
        amount: parseFloat(amount),
        description: `Bulk RD Deposit`,
        paymentMode: paymentMode
      };

      // Call API to process bulk deposit
      const response = await apiClient.depositToAccount(depositData);

      if (response.success) {
        toast({
          title: "Deposit Successful",
          description: `${formatCurrency(parseFloat(amount))} has been deposited to account ${accountNumber}`,
        });

        // Reset form and close modal
        setAmount("");
        setPaymentMode("Cash");
        onClose();
      } else {
        throw new Error(response.error || "Failed to process deposit");
      }
    } catch (error) {
      console.error("Error processing bulk deposit:", error);
      toast({
        title: "Deposit Failed",
        description: "Failed to process the bulk deposit. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Bulk RD Deposit</DialogTitle>
          <DialogDescription>
            Add a one-time bulk deposit to a member's RD account
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="bg-muted/30 p-4 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Customer:</p>
            <p className="font-medium">{customerName}</p>
            <p className="text-sm text-muted-foreground">Account: {accountNumber}</p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="amount">Deposit Amount (₹)</Label>
              <div className="relative mt-1">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="amount"
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="pl-10"
                  min="1"
                  step="0.01"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="paymentMode">Payment Mode</Label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">
                    <div className="flex items-center gap-2">
                      <Banknote className="h-4 w-4" />
                      Cash
                    </div>
                  </SelectItem>
                  <SelectItem value="Bank Transfer">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Bank Transfer
                    </div>
                  </SelectItem>
                  <SelectItem value="UPI">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      UPI
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || !amount}
              className="gap-2"
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  <DollarSign className="h-4 w-4" />
                  Confirm Deposit
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

