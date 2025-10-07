import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Calculator,
  DollarSign,
  CreditCard,
  Upload,
  Camera,
  CheckCircle,
  AlertTriangle,
  FileText,
  Calendar,
  Wallet
} from "lucide-react";
import { apiClient } from "@/api";

interface PaymentComponent {
  id: string;
  type: 'rd' | 'emi' | 'penalty' | 'postpaid';
  description: string;
  amount: number;
  selected: boolean;
  dueDate?: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'upi';
  icon: React.ReactNode;
}

export const MakePayment = () => {
  const [paymentComponents, setPaymentComponents] = useState<PaymentComponent[]>([]);
  const [paymentMethods] = useState<PaymentMethod[]>([
    { id: 'cash', name: 'Cash', type: 'cash', icon: <Wallet className="h-5 w-5" /> },
    { id: 'bank', name: 'Bank Transfer', type: 'bank', icon: <CreditCard className="h-5 w-5" /> },
    { id: 'upi', name: 'UPI', type: 'upi', icon: <CreditCard className="h-5 w-5" /> }
  ]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('cash');
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [paymentProofPreview, setPaymentProofPreview] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchPaymentComponents();
  }, []);

  const fetchPaymentComponents = async () => {
    try {
      setLoading(true);

      // In real implementation, fetch member's payment obligations
      // const response = await apiClient.getMyPaymentObligations();

      // Fetch real payment components from API
      const response = await fetch('/api/v1/members/payment-components', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPaymentComponents(data.data);
        }
      }
    } catch (error) {
      console.error("Error fetching payment components:", error);
      toast({
        title: "Error",
        description: "Failed to load payment information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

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

  const handlePaymentProofUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPaymentProof(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPaymentProofPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const calculateTotal = () => {
    return paymentComponents
      .filter(component => component.selected)
      .reduce((sum, component) => sum + component.amount, 0);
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

    if (!paymentProof) {
      toast({
        title: "Payment Proof Required",
        description: "Please upload payment proof (screenshot/receipt)",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);

      const paymentData = {
        components: selectedComponents,
        totalAmount: calculateTotal(),
        paymentMethod: selectedPaymentMethod,
        paymentProof: paymentProof
      };

      // In real implementation, submit payment for verification
      // const response = await apiClient.submitPayment(paymentData);

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      toast({
        title: "Payment Submitted",
        description: `Payment of ₹${calculateTotal().toLocaleString('en-IN')} submitted for verification`,
      });

      // Reset form
      setPaymentComponents(prev => prev.map(c => ({ ...c, selected: false })));
      setPaymentProof(null);
      setPaymentProofPreview("");
      setSelectedPaymentMethod('cash');

    } catch (error) {
      console.error("Error submitting payment:", error);
      toast({
        title: "Submission Failed",
        description: "Failed to submit payment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalAmount = calculateTotal();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Make Payment</h1>
          <p className="text-muted-foreground mt-2">
            Submit payment proofs for verification and processing
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          {/* Payment Components */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Select Payment Components
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
                          className="text-sm font-medium leading-none cursor-pointer"
                        >
                          {component.description}
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">
                            ₹{component.amount.toLocaleString('en-IN')}
                          </span>
                          {component.dueDate && (
                            <Badge variant="outline" className="text-xs">
                              <Calendar className="h-3 w-3 mr-1" />
                              Due: {new Date(component.dueDate).toLocaleDateString()}
                            </Badge>
                          )}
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
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {paymentMethods.map((method) => (
                  <Card
                    key={method.id}
                    className={`p-4 cursor-pointer transition-colors ${
                      selectedPaymentMethod === method.id
                        ? 'ring-2 ring-primary bg-primary/5'
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedPaymentMethod(method.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                        selectedPaymentMethod === method.id ? 'bg-primary/10' : 'bg-muted'
                      }`}>
                        {method.icon}
                      </div>
                      <div>
                        <p className="font-medium">{method.name}</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {method.type.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Payment Proof Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Payment Proof
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="paymentProof">Upload Payment Screenshot/Receipt *</Label>
                <div className="mt-2">
                  <input
                    id="paymentProof"
                    type="file"
                    accept="image/*"
                    onChange={handlePaymentProofUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="paymentProof"
                    className="flex items-center justify-center w-full h-32 border-2 border-dashed border-muted-foreground/25 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    {paymentProofPreview ? (
                      <img
                        src={paymentProofPreview}
                        alt="Payment proof"
                        className="max-h-full max-w-full object-contain rounded-lg"
                      />
                    ) : (
                      <div className="text-center">
                        <Camera className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                          Click to upload payment proof
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          PNG, JPG up to 5MB
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Summary */}
          {totalAmount > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Amount to Pay</p>
                    <p className="text-3xl font-bold text-primary">
                      ₹{totalAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Payment Method</p>
                    <p className="font-medium capitalize">
                      {paymentMethods.find(m => m.id === selectedPaymentMethod)?.name}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submit Button */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => window.location.reload()}>
              Reset
            </Button>
            <Button
              onClick={handleSubmitPayment}
              disabled={submitting || totalAmount === 0 || !paymentProof}
              className="gap-2"
            >
              {submitting ? (
                <>Submitting...</>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Submit for Verification
                </>
              )}
            </Button>
          </div>

          {/* Information */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-blue-500 mt-0.5" />
                <div>
                  <p className="font-medium text-blue-900 mb-1">Payment Submission</p>
                  <p className="text-sm text-blue-700">
                    Your payment will be submitted for verification. Once approved by our team,
                    it will be recorded in your account. You'll receive a confirmation notification.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

