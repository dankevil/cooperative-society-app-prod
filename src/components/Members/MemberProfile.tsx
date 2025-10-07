import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CalendarIcon, UserRound, Mail, Phone, MapPin, Edit } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/api";
import { Badge } from "@/components/ui/badge";

interface MemberProfileData {
  id: string;
  full_name: string;
  username: string;
  email: string;
  phone_number: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  date_of_birth: string;
  gender: "Male" | "Female" | "Other";
  aadhaar_number: string;
  pan_number: string;
  kyc_status: "Pending" | "Approved" | "Rejected";
  profile_picture_url?: string;
  created_at: string;
  updated_at: string;
}

export const MemberProfile = () => {
  const { toast } = useToast();
  const [profileData, setProfileData] = useState<MemberProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editableProfile, setEditableProfile] = useState<Partial<MemberProfileData>>({});

  const fetchMemberProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.getMemberProfile(); // Assuming this endpoint exists
      if (response.success) {
        setProfileData(response.data);
        setEditableProfile(response.data);
      } else {
        setError(response.message || "Failed to fetch profile details");
        toast({
          title: "Error",
          description: response.message || "Failed to fetch profile details",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMemberProfile();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setEditableProfile((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (id: keyof MemberProfileData, value: string) => {
    setEditableProfile((prev) => ({ ...prev, [id]: value }));
  };

  const handleDateSelect = (date: Date | undefined) => {
    setEditableProfile((prev) => ({ ...prev, date_of_birth: date ? format(date, "yyyy-MM-dd") : undefined }));
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const response = await apiClient.updateMemberProfile(profileData!.id, editableProfile);
      if (response.success) {
        toast({ title: "Success", description: "Profile updated successfully." });
        setProfileData(response.data);
        setIsEditing(false);
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to update profile",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred while updating profile.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-muted-foreground">Loading Profile...</h2>
        <p className="text-muted-foreground mt-2">Please wait while we fetch your personal details.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-destructive">Error Loading Profile</h2>
        <p className="text-destructive mt-2">{error}</p>
        <p className="text-muted-foreground mt-2">Please try again later or contact support.</p>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-muted-foreground">No Profile Data Found</h2>
        <p className="text-muted-foreground mt-2">It looks like your profile information is not available.</p>
        <p className="text-muted-foreground mt-2">Please ensure you are logged in correctly or contact support.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground mt-1">
            View and manage your personal information and KYC details.
          </p>
        </div>
        <Button onClick={() => setIsEditing(!isEditing)} variant="outline" className="gap-2">
          <Edit className="h-4 w-4" /> {isEditing ? "Cancel Edit" : "Edit Profile"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Your basic contact and personal details.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="full_name">Full Name</Label>
                <Input id="full_name" value={editableProfile.full_name || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <Label htmlFor="username">Username</Label>
                <Input id="username" value={editableProfile.username || ""} onChange={handleInputChange} disabled={true} />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={editableProfile.email || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <Label htmlFor="phone_number">Phone Number</Label>
                <Input id="phone_number" value={editableProfile.phone_number || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <Label htmlFor="date_of_birth">Date of Birth</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !editableProfile.date_of_birth && "text-muted-foreground"
                      )}
                      disabled={!isEditing}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editableProfile.date_of_birth ? format(new Date(editableProfile.date_of_birth), "PPP") : <span className="text-muted-foreground">Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={editableProfile.date_of_birth ? new Date(editableProfile.date_of_birth) : undefined}
                      onSelect={handleDateSelect}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label htmlFor="gender">Gender</Label>
                <Select value={editableProfile.gender} onValueChange={(value) => handleSelectChange("gender", value)} disabled={!isEditing}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="address">Address</Label>
                <Textarea id="address" value={editableProfile.address || ""} onChange={handleInputChange} disabled={!isEditing} rows={3} />
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" value={editableProfile.city || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input id="state" value={editableProfile.state || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <Label htmlFor="zip_code">Zip Code</Label>
                <Input id="zip_code" value={editableProfile.zip_code || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <Label htmlFor="profile_picture_url">Profile Picture (URL)</Label>
                <Input id="profile_picture_url" value={editableProfile.profile_picture_url || ""} onChange={handleInputChange} disabled={!isEditing} placeholder="e.g., http://example.com/my-photo.jpg" />
              </div>
            </div>
          </div>
          {isEditing && (
            <div className="flex justify-end mt-6">
              <Button onClick={handleSaveProfile} disabled={loading}>
                {loading ? <span className="flex items-center"><Edit className="mr-2 h-4 w-4 animate-spin" /> Saving...</span> : "Save Changes"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>KYC Information</CardTitle>
          <CardDescription>Your identification details.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="aadhaar_number">Aadhaar Number</Label>
                <Input id="aadhaar_number" value={editableProfile.aadhaar_number || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div>
                <Label htmlFor="pan_number">PAN Number</Label>
                <Input id="pan_number" value={editableProfile.pan_number || ""} onChange={handleInputChange} disabled={!isEditing} />
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <Label>KYC Status</Label>
                <p className="font-medium text-lg mt-1">
                  <Badge className={profileData.kyc_status === "Approved" ? "bg-emerald-500/10 text-emerald-600" : profileData.kyc_status === "Pending" ? "bg-amber-500/10 text-amber-600" : "bg-rose-500/10 text-rose-600"}>
                    {profileData.kyc_status}
                  </Badge>
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                Last Updated: {profileData.updated_at ? format(new Date(profileData.updated_at), "PPP") : "N/A"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
