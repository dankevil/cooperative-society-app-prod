import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  User,
  Phone,
  MapPin,
  CreditCard,
  Calendar,
  Camera,
  Edit,
  Save,
  X,
  CheckCircle
} from "lucide-react";
import { apiClient } from "@/api";

interface MemberProfile {
  id: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  dateOfBirth?: string;
  aadhar?: string;
  pan?: string;
  nominee: string;
  nomineeRelation: string;
  photo?: string;
  status: string;
  joinedDate: string;
}

export const Profile = () => {
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const { toast } = useToast();

  // Form state for editing
  const [formData, setFormData] = useState({
    customerName: "",
    phone: "",
    email: "",
    address: "",
    dateOfBirth: "",
    aadhar: "",
    pan: "",
    nominee: "",
    nomineeRelation: ""
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);

      // In real implementation, fetch member's profile
      // const response = await apiClient.getMyProfile();

      // Fetch real profile data from API
      const response = await fetch('/api/v1/members/profile', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const profileData = data.data;
          setProfile(profileData);
          setFormData({
            customerName: profileData.customerName,
            phone: profileData.phone,
            email: profileData.email || "",
            address: profileData.address,
            dateOfBirth: profileData.dateOfBirth || "",
            aadhar: profileData.aadhar || "",
            pan: profileData.pan || "",
            nominee: profileData.nominee,
            nomineeRelation: profileData.nomineeRelation
          });
          setPhotoPreview(profileData.photo || "");
        }
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast({
        title: "Error",
        description: "Failed to load profile information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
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

  const validateForm = () => {
    if (!formData.customerName.trim()) return "Name is required";
    if (!formData.phone.trim()) return "Phone number is required";
    if (!formData.address.trim()) return "Address is required";
    if (!formData.nominee.trim()) return "Nominee name is required";

    // Validate phone format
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

  const handleSave = async () => {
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
      setSaving(true);

      const updateData = {
        ...formData,
        photo: photoPreview || undefined
      };

      // In real implementation, update profile
      // const response = await apiClient.updateMyProfile(updateData);

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully",
      });

      setEditing(false);
      // Update the profile state
      setProfile(prev => prev ? { ...prev, ...formData, photo: photoPreview } : null);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Update Failed",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setFormData({
        customerName: profile.customerName,
        phone: profile.phone,
        email: profile.email || "",
        address: profile.address,
        dateOfBirth: profile.dateOfBirth || "",
        aadhar: profile.aadhar || "",
        pan: profile.pan || "",
        nominee: profile.nominee,
        nomineeRelation: profile.nomineeRelation
      });
      setPhotoPreview(profile.photo || "");
    }
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-48 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Profile Not Found</h3>
          <p className="text-muted-foreground">Unable to load your profile information</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground mt-2">
            View and manage your personal information and KYC details
          </p>
        </div>
        {!editing ? (
          <Button onClick={() => setEditing(true)} className="gap-2">
            <Edit className="h-4 w-4" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel} className="gap-2">
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving ? (
                <>Saving...</>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Profile Photo */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Profile photo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>
                {editing && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full p-0"
                    onClick={() => document.getElementById('photoUpload')?.click()}
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                )}
                <input
                  id="photoUpload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                  disabled={!editing}
                />
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customerName">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="customerName"
                    value={formData.customerName}
                    onChange={(e) => handleInputChange('customerName', e.target.value)}
                    className="pl-10"
                    disabled={!editing}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="pl-10"
                    disabled={!editing}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email (Optional)</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  disabled={!editing}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date of Birth (Optional)</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                  disabled={!editing}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    className="pl-10 min-h-[80px]"
                    disabled={!editing}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Government ID & Nominee */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Government ID & Nominee
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Government ID */}
            <div className="space-y-4">
              <h4 className="font-medium">Government Identification</h4>

              <div className="space-y-2">
                <Label htmlFor="aadhar">Aadhar Number (Optional)</Label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="aadhar"
                    value={formData.aadhar}
                    onChange={(e) => handleInputChange('aadhar', e.target.value)}
                    className="pl-10"
                    maxLength={12}
                    disabled={!editing}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pan">PAN Number (Optional)</Label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="pan"
                    value={formData.pan}
                    onChange={(e) => handleInputChange('pan', e.target.value.toUpperCase())}
                    className="pl-10"
                    maxLength={10}
                    disabled={!editing}
                  />
                </div>
              </div>
            </div>

            {/* Nominee Information */}
            <div className="space-y-4 pt-4 border-t">
              <h4 className="font-medium">Nominee Information</h4>

              <div className="space-y-2">
                <Label htmlFor="nominee">Nominee Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="nominee"
                    value={formData.nominee}
                    onChange={(e) => handleInputChange('nominee', e.target.value)}
                    className="pl-10"
                    disabled={!editing}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="nomineeRelation">Relation to You</Label>
                <Input
                  id="nomineeRelation"
                  value={formData.nomineeRelation}
                  onChange={(e) => handleInputChange('nomineeRelation', e.target.value)}
                  disabled={!editing}
                  placeholder="e.g., Spouse, Father, Mother, etc."
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Account Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Account Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Account Status</p>
              <Badge variant={profile.status === 'Active' ? 'default' : 'secondary'}>
                {profile.status}
              </Badge>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Member Since</p>
              <p className="font-medium">
                {new Date(profile.joinedDate).toLocaleDateString()}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Member ID</p>
              <p className="font-mono text-sm">{profile.id}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Note */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="h-5 w-5 text-blue-500 mt-0.5" />
            <div>
              <p className="font-medium text-blue-900 mb-1">Data Security</p>
              <p className="text-sm text-blue-700">
                Your personal information is encrypted and securely stored. Government IDs are used only for KYC verification
                and are not shared with third parties.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

