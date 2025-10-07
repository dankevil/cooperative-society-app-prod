import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Trash2, Shield, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Manager {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'admin' | 'manager';
  isActive: boolean;
  createdAt: string;
}

export const ManagerSettings = () => {
  const [managers, setManagers] = useState<Manager[]>([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [adminCode, setAdminCode] = useState("");
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [newManager, setNewManager] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    role: 'manager' as 'admin' | 'manager'
  });
  const { toast } = useToast();

  useEffect(() => {
    if (isAuthorized) {
      fetchManagers();
    }
  }, [isAuthorized]);

  const verifyAdminCode = () => {
    // In real implementation, verify against actual admin code
    if (adminCode === "2703" || adminCode === "admin123") {
      setIsAuthorized(true);
      toast({
        title: "Access Granted",
        description: "You can now manage administrators",
      });
    } else {
      toast({
        title: "Access Denied",
        description: "Invalid admin code",
        variant: "destructive",
      });
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await fetch('/api/v1/managers', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const formattedManagers = data.data.map((manager: any) => ({
            id: manager.id,
            name: manager.full_name || manager.name,
            username: manager.username,
            email: manager.email || '',
            role: manager.role,
            isActive: manager.is_active !== undefined ? manager.is_active : true,
            createdAt: manager.created_at || manager.createdAt
          }));
          setManagers(formattedManagers);
        }
      } else {
        throw new Error('Failed to fetch managers');
      }
    } catch (error) {
      console.error("Error fetching managers:", error);
      toast({
        title: "Error",
        description: "Failed to load managers",
        variant: "destructive",
      });
    }
  };

  const handleAddManager = async () => {
    try {
      if (!newManager.name || !newManager.username || !newManager.email || !newManager.password) {
        toast({
          title: "Validation Error",
          description: "All fields are required",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch('/api/v1/managers', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fullName: newManager.name,
          username: newManager.username,
          email: newManager.email,
          password: newManager.password,
          role: newManager.role
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast({
          title: "Manager Added",
          description: `${newManager.name} has been added successfully`,
        });

        setShowAddDialog(false);
        setNewManager({
          name: "",
          username: "",
          email: "",
          password: "",
          role: 'manager'
        });
        
        fetchManagers();
      } else {
        throw new Error(data.error || 'Failed to add manager');
      }
    } catch (error: any) {
      console.error("Error adding manager:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add manager",
        variant: "destructive",
      });
    }
  };

  const handleRemoveManager = async (managerId: string, managerName: string) => {
    if (!confirm(`Are you sure you want to remove ${managerName}?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/v1/managers/${managerId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast({
          title: "Manager Removed",
          description: `${managerName} has been removed`,
        });
        
        fetchManagers();
      } else {
        throw new Error(data.error || 'Failed to remove manager');
      }
    } catch (error: any) {
      console.error("Error removing manager:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to remove manager",
        variant: "destructive",
      });
    }
  };

  if (!isAuthorized) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Manager Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage admin users and permissions
          </p>
        </div>

        <Card className="max-w-md mx-auto">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              <CardTitle>Access Settings Panel</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Only the Main Admin can add or remove Managers. Please enter the Main Admin Code to proceed.
            </p>
            <div className="space-y-2">
              <Label htmlFor="adminCode">Main Admin Code</Label>
              <Input
                id="adminCode"
                type="password"
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder="Enter admin code"
              />
            </div>
            <Button onClick={verifyAdminCode} className="w-full">
              <Shield className="h-4 w-4 mr-2" />
              Unlock Panel
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Manager Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage admin users and permissions
          </p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <UserPlus className="h-4 w-4" />
              Add Manager
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Manager</DialogTitle>
              <DialogDescription>
                Create a new manager account with administrative privileges
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={newManager.name}
                  onChange={(e) => setNewManager({ ...newManager, name: e.target.value })}
                  placeholder="Enter full name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={newManager.username}
                  onChange={(e) => setNewManager({ ...newManager, username: e.target.value })}
                  placeholder="Enter username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={newManager.email}
                  onChange={(e) => setNewManager({ ...newManager, email: e.target.value })}
                  placeholder="Enter email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={newManager.password}
                  onChange={(e) => setNewManager({ ...newManager, password: e.target.value })}
                  placeholder="Enter password"
                />
              </div>
              <Button onClick={handleAddManager} className="w-full">
                Add Manager
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Managers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Username</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Email</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Role</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Status</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {managers.map((manager) => (
                  <tr key={manager.id} className="border-b border-border hover:bg-muted/50">
                    <td className="py-4 px-4 font-medium">{manager.name}</td>
                    <td className="py-4 px-4 font-mono text-sm">{manager.username}</td>
                    <td className="py-4 px-4">{manager.email}</td>
                    <td className="py-4 px-4 text-center">
                      <Badge variant={manager.role === 'admin' ? 'default' : 'secondary'}>
                        {manager.role}
                      </Badge>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <Badge variant={manager.isActive ? 'default' : 'destructive'}>
                        {manager.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {manager.role !== 'admin' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRemoveManager(manager.id, manager.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};


