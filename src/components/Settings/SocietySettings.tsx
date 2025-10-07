import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  Settings,
  Building2,
  Users,
  DollarSign,
  Bell,
  Shield,
  Database,
  Save,
  RefreshCw
} from "lucide-react";

export const SocietySettings = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const [basicSettings, setBasicSettings] = useState({
    societyName: "Jay Jalarambapa Society",
    registrationNumber: "REG/2020/12345",
    address: "123 Main Street, Mumbai, Maharashtra",
    pincode: "400001",
    phone: "+91 98765 43210",
    email: "info@jayjalarambapa.org",
    website: "www.jayjalarambapa.org",
    establishedYear: "2020"
  });

  const [financialSettings, setFinancialSettings] = useState({
    monthlyDuesAmount: "500",
    interestRateRD: "8.5",
    interestRateLoan: "12.0",
    penaltyRate: "2.0",
    minimumBalance: "1000",
    maximumLoanAmount: "100000"
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: true,
    dueReminders: true,
    paymentConfirmations: true,
    loanApprovals: true,
    systemAlerts: true
  });

  const handleSaveBasicSettings = async () => {
    setLoading(true);
    try {
      // Real API call to save basic settings
      const response = await fetch('/api/v1/settings/basic', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          societyName: basicSettings.societyName,
          societyAddress: basicSettings.address,
          contactPhone: basicSettings.phone,
          contactEmail: basicSettings.email
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to save basic settings');
      }
      
      toast({
        title: "Settings Saved",
        description: "Basic society settings have been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveFinancialSettings = async () => {
    setLoading(true);
    try {
      // Real API call to save financial settings
      const response = await fetch('/api/v1/settings/financial', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          rdInterestRate: parseFloat(financialSettings.interestRateRD),
          emiInterestRate: parseFloat(financialSettings.interestRateLoan),
          postpaidInterestRate: parseFloat(financialSettings.interestRateLoan),
          penaltyAmount: parseFloat(financialSettings.penaltyRate)
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save financial settings');
      }

      toast({
        title: "Settings Saved",
        description: "Financial settings have been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetToDefaults = async () => {
    const confirmed = window.confirm('Are you sure you want to reset all settings to default values? This action cannot be undone.');
    if (!confirmed) return;

    setLoading(true);
    try {
      // Reset all settings to defaults
      setBasicSettings({
        societyName: "Jay Jalarambapa Society",
        registrationNumber: "REG/2020/12345",
        address: "123 Main Street, Mumbai, Maharashtra",
        pincode: "400001",
        phone: "+91 98765 43210",
        email: "info@jayjalarambapa.org",
        website: "www.jayjalarambapa.org",
        establishedYear: "2020"
      });

      setFinancialSettings({
        monthlyDuesAmount: "500",
        interestRateRD: "8.5",
        interestRateLoan: "12.0",
        penaltyRate: "2.0",
        minimumBalance: "1000",
        maximumLoanAmount: "100000"
      });

      setNotificationSettings({
        emailNotifications: true,
        smsNotifications: true,
        dueReminders: true,
        paymentConfirmations: true,
        loanApprovals: true,
        systemAlerts: true
      });

      // Call API to reset settings on backend
      const response = await fetch('/api/v1/settings/reset', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to reset settings');
      }

      toast({
        title: "Reset Complete",
        description: "All settings have been reset to default values",
      });
    } catch (error) {
      toast({
        title: "Reset Failed",
        description: "Failed to reset settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotificationSettings = async () => {
    setLoading(true);
    try {
      // Save notification preferences to backend
      const response = await fetch('/api/v1/settings/notifications', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(notificationSettings)
      });

      if (!response.ok) {
        throw new Error('Failed to save notification settings');
      }

      toast({
        title: "Notification Settings Saved",
        description: "Notification preferences have been updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save notification settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSecuritySettings = async () => {
    setLoading(true);
    try {
      // Save security settings to backend
      const response = await fetch('/api/v1/settings/security', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          twoFactorAuth: true, // Add actual security settings from state
          sessionTimeout: 30,
          passwordPolicy: 'strict'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save security settings');
      }

      toast({
        title: "Security Settings Saved",
        description: "Security settings have been updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save security settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Society Settings</h1>
          <p className="text-muted-foreground mt-2">
            Configure society parameters, financial rules, and system preferences.
          </p>
        </div>
        <Button variant="outline" className="gap-2" onClick={handleResetToDefaults}>
          <RefreshCw className="h-4 w-4" />
          Reset to Defaults
        </Button>
      </div>

      <Tabs defaultValue="basic" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic" className="gap-2">
            <Building2 className="h-4 w-4" />
            Basic Info
          </TabsTrigger>
          <TabsTrigger value="financial" className="gap-2">
            <DollarSign className="h-4 w-4" />
            Financial
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Society Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="societyName">Society Name</Label>
                  <Input
                    id="societyName"
                    value={basicSettings.societyName}
                    onChange={(e) => setBasicSettings({...basicSettings, societyName: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="registrationNumber">Registration Number</Label>
                  <Input
                    id="registrationNumber"
                    value={basicSettings.registrationNumber}
                    onChange={(e) => setBasicSettings({...basicSettings, registrationNumber: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={basicSettings.phone}
                    onChange={(e) => setBasicSettings({...basicSettings, phone: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={basicSettings.email}
                    onChange={(e) => setBasicSettings({...basicSettings, email: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    value={basicSettings.website}
                    onChange={(e) => setBasicSettings({...basicSettings, website: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="establishedYear">Established Year</Label>
                  <Input
                    id="establishedYear"
                    value={basicSettings.establishedYear}
                    onChange={(e) => setBasicSettings({...basicSettings, establishedYear: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={basicSettings.address}
                  onChange={(e) => setBasicSettings({...basicSettings, address: e.target.value})}
                  rows={3}
                />
              </div>
              <Button onClick={handleSaveBasicSettings} disabled={loading} className="gap-2">
                <Save className="h-4 w-4" />
                {loading ? "Saving..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financial" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Financial Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="monthlyDues">Monthly Dues Amount (₹)</Label>
                  <Input
                    id="monthlyDues"
                    type="number"
                    value={financialSettings.monthlyDuesAmount}
                    onChange={(e) => setFinancialSettings({...financialSettings, monthlyDuesAmount: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="interestRateRD">RD Interest Rate (%)</Label>
                  <Input
                    id="interestRateRD"
                    type="number"
                    step="0.1"
                    value={financialSettings.interestRateRD}
                    onChange={(e) => setFinancialSettings({...financialSettings, interestRateRD: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="interestRateLoan">Loan Interest Rate (%)</Label>
                  <Input
                    id="interestRateLoan"
                    type="number"
                    step="0.1"
                    value={financialSettings.interestRateLoan}
                    onChange={(e) => setFinancialSettings({...financialSettings, interestRateLoan: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="penaltyRate">Late Payment Penalty (%)</Label>
                  <Input
                    id="penaltyRate"
                    type="number"
                    step="0.1"
                    value={financialSettings.penaltyRate}
                    onChange={(e) => setFinancialSettings({...financialSettings, penaltyRate: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="minimumBalance">Minimum Balance (₹)</Label>
                  <Input
                    id="minimumBalance"
                    type="number"
                    value={financialSettings.minimumBalance}
                    onChange={(e) => setFinancialSettings({...financialSettings, minimumBalance: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="maxLoanAmount">Maximum Loan Amount (₹)</Label>
                  <Input
                    id="maxLoanAmount"
                    type="number"
                    value={financialSettings.maximumLoanAmount}
                    onChange={(e) => setFinancialSettings({...financialSettings, maximumLoanAmount: e.target.value})}
                  />
                </div>
              </div>
              <Button onClick={handleSaveFinancialSettings} disabled={loading} className="gap-2">
                <Save className="h-4 w-4" />
                {loading ? "Saving..." : "Save Financial Settings"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Email Notifications</h4>
                    <p className="text-sm text-muted-foreground">Receive updates via email</p>
                  </div>
                  <Switch
                    checked={notificationSettings.emailNotifications}
                    onCheckedChange={(checked) => 
                      setNotificationSettings({...notificationSettings, emailNotifications: checked})
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">SMS Notifications</h4>
                    <p className="text-sm text-muted-foreground">Receive SMS alerts</p>
                  </div>
                  <Switch
                    checked={notificationSettings.smsNotifications}
                    onCheckedChange={(checked) => 
                      setNotificationSettings({...notificationSettings, smsNotifications: checked})
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Due Reminders</h4>
                    <p className="text-sm text-muted-foreground">Send payment due reminders</p>
                  </div>
                  <Switch
                    checked={notificationSettings.dueReminders}
                    onCheckedChange={(checked) => 
                      setNotificationSettings({...notificationSettings, dueReminders: checked})
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Payment Confirmations</h4>
                    <p className="text-sm text-muted-foreground">Confirm successful payments</p>
                  </div>
                  <Switch
                    checked={notificationSettings.paymentConfirmations}
                    onCheckedChange={(checked) => 
                      setNotificationSettings({...notificationSettings, paymentConfirmations: checked})
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Loan Approval Alerts</h4>
                    <p className="text-sm text-muted-foreground">Notify about loan approvals</p>
                  </div>
                  <Switch
                    checked={notificationSettings.loanApprovals}
                    onCheckedChange={(checked) => 
                      setNotificationSettings({...notificationSettings, loanApprovals: checked})
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">System Alerts</h4>
                    <p className="text-sm text-muted-foreground">Important system notifications</p>
                  </div>
                  <Switch
                    checked={notificationSettings.systemAlerts}
                    onCheckedChange={(checked) => 
                      setNotificationSettings({...notificationSettings, systemAlerts: checked})
                    }
                  />
                </div>
              </div>
              <Button className="gap-2" onClick={handleSaveNotificationSettings}>
                <Save className="h-4 w-4" />
                Save Notification Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Security Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-6">
                <div>
                  <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                  <Select defaultValue="30">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="passwordPolicy">Password Policy</Label>
                  <Select defaultValue="strong">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="basic">Basic (8 characters)</SelectItem>
                      <SelectItem value="medium">Medium (8+ chars, numbers)</SelectItem>
                      <SelectItem value="strong">Strong (8+ chars, numbers, symbols)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="twoFactor">Two-Factor Authentication</Label>
                  <div className="flex items-center space-x-2 mt-2">
                    <Switch id="twoFactor" />
                    <Label htmlFor="twoFactor">Enable 2FA for admin accounts</Label>
                  </div>
                </div>
                <div>
                  <Label htmlFor="dataBackup">Automatic Data Backup</Label>
                  <div className="flex items-center space-x-2 mt-2">
                    <Switch id="dataBackup" defaultChecked />
                    <Label htmlFor="dataBackup">Daily backup to secure storage</Label>
                  </div>
                </div>
              </div>
              <Button className="gap-2" onClick={handleSaveSecuritySettings}>
                <Save className="h-4 w-4" />
                Save Security Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
