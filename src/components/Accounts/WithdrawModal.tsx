import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, DollarSign, User } from "lucide-react";
import { apiClient } from "@/api";

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountNumber: string;
  customerName: string;
  balance: number;
  onSuccess?: () => void;
}

export const WithdrawModal = ({
  isOpen,
  onClose,
  accountNumber,
  customerName,
  balance,
  onSuccess
}: WithdrawModalProps) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleConfirmWithdrawal = async () => {
    if (balance <= 0) {
      toast({
        title: "No Balance",
        description: "This account has no balance to withdraw",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      // Call API to close account and withdraw balance
      const response = await apiClient.deleteAccount(accountNumber);

      if (response.success) {
        toast({
          title: "Account Closed",
          description: `Account ${accountNumber} has been closed and ₹${balance.toLocaleString('en-IN')} withdrawn`,
        });
        onSuccess?.();
        onClose();
      } else {
        throw new Error(response.error || "Failed to close account");
      }
    } catch (error) {
      console.error("Error closing account:", error);
      toast({
        title: "Close Failed",
        description: "Failed to close account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Withdraw & Close Account
          </DialogTitle>
          <DialogDescription>
            This action will close the account and withdraw all remaining balance
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Account Details */}
          <Card>
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{customerName}</p>
                    <p className="text-sm text-muted-foreground">Account: {accountNumber}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t">
                  <DollarSign className="h-5 w-5 text-success" />
                  <div>
                    <p className="text-sm text-muted-foreground">Balance to Withdraw</p>
                    <p className="text-2xl font-bold text-success">
                      ₹{balance.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Warning */}
          <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
              <div>
                <p className="font-medium text-warning mb-1">Important Notice</p>
                <p className="text-sm text-muted-foreground">
                  This action cannot be undone. The account will be permanently closed and all funds will be withdrawn.
                  Please ensure all linked loans are settled before proceeding.
                </p>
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
              onClick={handleConfirmWithdrawal}
              disabled={loading || balance <= 0}
              className="gap-2"
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4" />
                  Confirm Withdrawal & Close
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

