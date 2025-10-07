import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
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
import { User, Phone, MapPin, CreditCard, Camera, UserPlus } from "lucide-react";
import { apiClient } from "@/api";

interface AccountFormData {
  customerName: string;
  phone: string;
  address: string;
  aadhar?: string;
  pan?: string;
  nominee: string;
  nomineeRelation: string;
  monthlyInstallment: number;
  initialDeposit?: number;
  email?: string;
  dateOfBirth?: string;
}

interface AccountFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  accountData?: any;
  onSuccess?: () => void;
}

export const AccountFormModal = ({
  isOpen,
  onClose,
  mode,
  accountData,
  onSuccess
}: AccountFormModalProps) => {
  const [formData, setFormData] = useState<AccountFormData>({
    customerName: "",
    phone: "",
    address: "",
    aadhar: "",
    pan: "",
    nominee: "",
    nomineeRelation: "",
    monthlyInstallment: 0,
    initialDeposit: 0,
    email: "",
    dateOfBirth: ""
  });
  const [loading, setLoading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const { toast } = useToast();

  // Reset form when modal opens/closes or mode changes
  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && accountData) {
        setFormData({
          customerName: accountData.customerName || "",
          phone: accountData.phone || "",
          address: accountData.address || "",
          aadhar: accountData.aadhar || "",
          pan: accountData.pan || "",
          nominee: accountData.nominee || "",
          nomineeRelation: accountData.nomineeRelation || "",
          monthlyInstallment: accountData.monthlyInstallment || 0,
          initialDeposit: 0, // Not editable for existing accounts
          email: accountData.email || "",
          dateOfBirth: accountData.dateOfBirth || ""
        });
        setPhotoPreview(accountData.photo || "");
      } else {
        // Reset for create mode
        setFormData({
          customerName: "",
          phone: "",
          address: "",
          aadhar: "",
          pan: "",
          nominee: "",
          nomineeRelation: "",
          monthlyInstallment: 0,
          initialDeposit: 0,
          email: "",
          dateOfBirth: ""
        });
        setPhotoPreview("");
      }
    }
  }, [isOpen, mode, accountData]);

  const handleInputChange = (field: keyof AccountFormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = (): string | null => {
    if (!formData.customerName.trim()) return "Customer name is required";
    if (!formData.phone.trim()) return "Phone number is required";
    if (!formData.address.trim()) return "Address is required";
    if (!formData.nominee.trim()) return "Nominee name is required";
    if (!formData.nomineeRelation.trim()) return "Nominee relation is required";
    if (formData.monthlyInstallment <= 0) return "Monthly installment must be greater than 0";

    // Validate phone format (basic)
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone.replace(/\D/g, ''))) {
      return "Please enter a valid 10-digit phone number";
    }

    // Validate Aadhar if provided
    if (formData.aadhar && !/^\d{12}$/.test(formData.aadhar)) {
      return "Aadhar number must be 12 digits";
    }

    // Validate PAN if provided
    if (formData.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(formData.pan)) {
      return "PAN number must be in format: ABCDE1234F";
    }

    return null;
  };

  const handleSubmit = async () => {
    const validationError = validateForm();
    if (validationError) {
      toast({
        title: "Validation Error",
        description: validationError,
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      if (mode === 'create') {
        const createData = {
          customerName: formData.customerName.trim(),
          phone: formData.phone.trim(),
          address: formData.address.trim(),
          aadhar: formData.aadhar?.trim() || undefined,
          pan: formData.pan?.trim() || undefined,
          nominee: formData.nominee.trim(),
          nomineeRelation: formData.nomineeRelation.trim(),
          monthlyInstallment: formData.monthlyInstallment,
          initialDeposit: formData.initialDeposit || 0,
          email: formData.email?.trim() || undefined,
          dateOfBirth: formData.dateOfBirth || undefined,
          photo: photoPreview || undefined
        };

        const response = await apiClient.createAccount(createData);

        if (response.success) {
          toast({
            title: "Account Created",
            description: `RD Account for ${formData.customerName} created successfully`,
          });
          onSuccess?.();
          onClose();
        } else {
          throw new Error(response.error || "Failed to create account");
        }
      } else {
        // Edit mode
        const editData = {
          customerName: formData.customerName.trim(),
          phone: formData.phone.trim(),
          address: formData.address.trim(),
          aadhar: formData.aadhar?.trim() || undefined,
          pan: formData.pan?.trim() || undefined,
          nominee: formData.nominee.trim(),
          nomineeRelation: formData.nomineeRelation.trim(),
          monthlyInstallment: formData.monthlyInstallment,
          email: formData.email?.trim() || undefined,
          dateOfBirth: formData.dateOfBirth || undefined,
          photo: photoPreview || undefined
        };

        const response = await apiClient.updateAccount(accountData.id, editData);

        if (response.success) {
          toast({
            title: "Account Updated",
            description: `Account for ${formData.customerName} updated successfully`,
          });
          onSuccess?.();
          onClose();
        } else {
          throw new Error(response.error || "Failed to update account");
        }
      }
    } catch (error) {
      console.error("Error saving account:", error);
      toast({
        title: "Save Failed",
        description: "Failed to save account. Please try again.",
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
            <UserPlus className="h-5 w-5" />
            {mode === 'create' ? 'Create New RD Account' : 'Edit Account Details'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Create a new recurring deposit account for a customer'
              : 'Update the account details and settings'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Customer Photo */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Customer photo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <Button
                size="sm"
                variant="outline"
                className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full p-0"
                onClick={() => document.getElementById('photoUpload')?.click()}
              >
                <Camera className="h-4 w-4" />
              </Button>
              <input
                id="photoUpload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </div>
          </div>

          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="customerName">Customer Name *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="customerName"
                      placeholder="Enter full name"
                      value={formData.customerName}
                      onChange={(e) => handleInputChange('customerName', e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      placeholder="9876543210"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email (Optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="customer@example.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth (Optional)</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address *</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="address"
                    placeholder="Enter complete address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    className="pl-10 min-h-[80px]"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Government ID */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Government Identification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="aadhar">Aadhar Number (Optional)</Label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="aadhar"
                      placeholder="123456789012"
                      value={formData.aadhar}
                      onChange={(e) => handleInputChange('aadhar', e.target.value)}
                      className="pl-10"
                      maxLength={12}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pan">PAN Number (Optional)</Label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="pan"
                      placeholder="ABCDE1234F"
                      value={formData.pan}
                      onChange={(e) => handleInputChange('pan', e.target.value.toUpperCase())}
                      className="pl-10"
                      maxLength={10}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Nominee Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Nominee Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nominee">Nominee Name *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="nominee"
                      placeholder="Enter nominee name"
                      value={formData.nominee}
                      onChange={(e) => handleInputChange('nominee', e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nomineeRelation">Relation to Customer *</Label>
                  <Select
                    value={formData.nomineeRelation}
                    onValueChange={(value) => handleInputChange('nomineeRelation', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select relation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Father">Father</SelectItem>
                      <SelectItem value="Mother">Mother</SelectItem>
                      <SelectItem value="Spouse">Spouse</SelectItem>
                      <SelectItem value="Son">Son</SelectItem>
                      <SelectItem value="Daughter">Daughter</SelectItem>
                      <SelectItem value="Brother">Brother</SelectItem>
                      <SelectItem value="Sister">Sister</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Account Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="monthlyInstallment">
                    Monthly Installment (₹) *
                  </Label>
                  <Input
                    id="monthlyInstallment"
                    type="number"
                    placeholder="5000"
                    value={formData.monthlyInstallment}
                    onChange={(e) => handleInputChange('monthlyInstallment', parseFloat(e.target.value) || 0)}
                    min="100"
                  />
                </div>

                {mode === 'create' && (
                  <div className="space-y-2">
                    <Label htmlFor="initialDeposit">
                      Initial Deposit (₹) (Optional)
                    </Label>
                    <Input
                      id="initialDeposit"
                      type="number"
                      placeholder="1000"
                      value={formData.initialDeposit}
                      onChange={(e) => handleInputChange('initialDeposit', parseFloat(e.target.value) || 0)}
                      min="0"
                    />
                  </div>
                )}
              </div>

              <div className="bg-muted/30 p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Note:</strong> Minimum monthly installment is ₹100.
                  {mode === 'create' && " Initial deposit will be credited to the first month's payment."}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading}
              className="gap-2"
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {mode === 'create' ? 'Create Account' : 'Save Changes'}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

