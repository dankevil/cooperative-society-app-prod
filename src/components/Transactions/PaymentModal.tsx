import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Calculator, DollarSign, CreditCard, AlertTriangle } from "lucide-react";
import { apiClient } from "@/api";
import { calculatePenalties, PenaltyCalculation } from "@/utils/penaltyCalculator";

interface PaymentComponent {
  id: string;
  type: 'rd' | 'emi' | 'penalty' | 'postpaid';
  description: string;
  amount: number;
  selected: boolean;
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: string;
  customerName: string;
  accountNumber: string;
}

export const PaymentModal = ({
  isOpen,
  onClose,
  customerId,
  customerName,
  accountNumber
}: PaymentModalProps) => {
  const [paymentComponents, setPaymentComponents] = useState<PaymentComponent[]>([]);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [grandTotal, setGrandTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      calculatePaymentComponents();
    }
  }, [isOpen, customerId]);

  const calculatePaymentComponents = async () => {
    try {
      const components: PaymentComponent[] = [];

      // Calculate current month and year
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1; // JS months are 0-indexed
      const currentYear = currentDate.getFullYear();

      // Get penalties for this customer
      const penalties = await calculatePenalties(customerId, currentMonth, currentYear);

      // Add penalty components
      penalties.forEach((penalty, index) => {
        if (penalty.penaltyAmount > 0) {
          components.push({
            id: `penalty-${index}`,
            type: 'penalty',
            description: penalty.reason,
            amount: penalty.penaltyAmount,
            selected: true
          });
        }
      });

      // Add regular payment components (RD, EMI, etc.)
      // These would be calculated based on actual account and loan data
      components.push({
        id: 'rd-current',
        type: 'rd',
        description: 'Current Month RD Installment',
        amount: 5000, // Would come from API
        selected: true
      });

      setPaymentComponents(components);
    } catch (error) {
      console.error("Error calculating payment components:", error);
      toast({
        title: "Error",
        description: "Failed to calculate payment components",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    // Calculate grand total when components change
    const total = paymentComponents
      .filter(component => component.selected)
      .reduce((sum, component) => sum + component.amount, 0);
    setGrandTotal(total);
  }, [paymentComponents]);


  const toggleComponent = (componentId: string) => {
    setPaymentComponents(prev =>
      prev.map(component =>
        component.id === componentId
          ? { ...component, selected: !component.selected }
          : component
      )
    );
  };

  const updateComponentAmount = (componentId: string, amount: number) => {
    setPaymentComponents(prev =>
      prev.map(component =>
        component.id === componentId
          ? { ...component, amount }
          : component
      )
    );
  };

  const handleSubmitPayment = async () => {
    const selectedComponents = paymentComponents.filter(c => c.selected);

    if (selectedComponents.length === 0) {
      toast({
        title: "No Selection",
        description: "Please select at least one payment component",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const paymentData = {
        customerId,
        paymentMode,
        components: selectedComponents,
        totalAmount: grandTotal
      };

      // Call API to record payment
      const response = await apiClient.createTransaction(paymentData);

      if (response.success) {
        toast({
          title: "Payment Recorded",
          description: `Payment of ₹${grandTotal.toLocaleString('en-IN')} recorded successfully`,
        });

        onClose();
      } else {
        throw new Error(response.error || "Failed to record payment");
      }
    } catch (error) {
      console.error("Error recording payment:", error);
      toast({
        title: "Payment Failed",
        description: "Failed to record the payment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Record Customer Payment
          </DialogTitle>
          <DialogDescription>
            Select payment components and record the transaction
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Customer Info */}
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Customer</p>
                  <p className="font-medium">{customerName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Account</p>
                  <p className="font-mono text-sm">{accountNumber}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Mode */}
          <div className="space-y-2">
            <Label htmlFor="paymentMode">Payment Mode</Label>
            <Select value={paymentMode} onValueChange={setPaymentMode}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cash">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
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

          {/* Payment Components */}
          <div className="space-y-4">
            <h4 className="font-medium">Select Components to Pay</h4>
            <div className="space-y-3">
              {paymentComponents.map((component) => (
                <Card key={component.id} className={`p-4 ${component.selected ? 'ring-2 ring-primary' : ''}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        id={component.id}
                        checked={component.selected}
                        onCheckedChange={() => toggleComponent(component.id)}
                      />
                      <div className="grid gap-1.5 leading-none">
                        <label
                          htmlFor={component.id}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {component.description}
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">
                            Amount: ₹{component.amount.toLocaleString('en-IN')}
                          </span>
                          {component.type === 'penalty' && (
                            <Badge variant="destructive" className="text-xs">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Penalty
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    {component.selected && (
                      <div className="w-32">
                        <Input
                          type="number"
                          value={component.amount}
                          onChange={(e) => updateComponentAmount(component.id, parseFloat(e.target.value) || 0)}
                          className="text-right"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Grand Total */}
          {grandTotal > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Grand Total to Collect:</span>
                  <span className="text-2xl font-bold text-primary">
                    ₹{grandTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmitPayment}
              disabled={loading || grandTotal === 0}
              className="gap-2"
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  <DollarSign className="h-4 w-4" />
                  Record Payment
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

