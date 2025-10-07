import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Printer } from "lucide-react";
import { apiClient } from "@/api";

interface NOCData {
  loanId: string;
  loanType: 'emi' | 'postpaid';
  customerName: string;
  accountNumber: string;
  address: string;
  principal: number;
  disbursedDate: string;
  closedDate: string;
}

interface NOCModalProps {
  isOpen: boolean;
  onClose: () => void;
  loanId: string;
  loanType: 'emi' | 'postpaid';
}

export const NOCModal = ({ isOpen, onClose, loanId, loanType }: NOCModalProps) => {
  const [nocData, setNocData] = useState<NOCData | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && loanId) {
      fetchNOCData();
    }
  }, [isOpen, loanId]);

  const fetchNOCData = async () => {
    try {
      setLoading(true);

      // Fetch loan details based on type
      if (loanType === 'emi') {
        const response = await apiClient.getEmiLoans({ loanId });
        if (response.success && response.data?.data?.length > 0) {
          const loan = response.data.data[0];
          setNocData({
            loanId: loan.loanId,
            loanType: 'emi',
            customerName: loan.customerName,
            accountNumber: loan.accountNumber,
            address: loan.address || 'Not available',
            principal: loan.principal,
            disbursedDate: loan.disbursedDate,
            closedDate: new Date().toISOString()
          });
        }
      } else {
        const response = await apiClient.getPostpaidLoans({ loanId });
        if (response.success && response.data?.data?.length > 0) {
          const loan = response.data.data[0];
          setNocData({
            loanId: loan.loanId,
            loanType: 'postpaid',
            customerName: loan.customerName,
            accountNumber: loan.accountNumber,
            address: loan.address || 'Not available',
            principal: loan.principal,
            disbursedDate: loan.disbursedDate,
            closedDate: new Date().toISOString()
          });
        }
      }
    } catch (error) {
      console.error("Error fetching NOC data:", error);
      toast({
        title: "Error",
        description: "Failed to load NOC data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const generateNOCContent = () => {
    if (!nocData) return '';

    const today = new Date().toLocaleDateString('gu-IN'); // Gujarati locale

    return `
      <div style="font-family: Arial, sans-serif; color: #000; padding: 20px; border: 1px solid #000; max-width: 600px; margin: 0 auto;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h3 style="margin: 0; font-size: 1.5em; font-weight: bold;">જય જલારામબાપા સેવિંગ્સ એન્ડ ક્રેડિટ કોઓપરેટિવ સોસાયટી લિ.</h3>
          <p style="margin: 5px 0;">મુ.પો. ટિસ્કરી તલાટ (ગોડાઉન ફળિયા), તા. ધરમપુર, જી. વલસાડ - ૩૯૬૦૫૦</p>
          <h4 style="margin: 20px 0 10px 0; font-size: 1.2em; text-decoration: underline; font-weight: bold;">ના-વાંધા પ્રમાણપત્ર (NOC)</h4>
        </div>
        <p style="text-align: right; margin-bottom: 20px;"><strong>તારીખ:</strong> ${today}</p>
        <p style="margin-bottom: 20px;"><strong>પ્રમાણપત્ર ક્રમાંક:</strong> ${nocData.loanId}</p>
        <div style="line-height: 2;">
          <p>આથી પ્રમાણિત કરવામાં આવે છે કે, શ્રી/શ્રીમતી <strong>${nocData.customerName}</strong>, સરનામું: ${nocData.address}, તેમણે અમારી સંસ્થા પાસેથી લીધેલ લોન ખાતા નંબર <strong>${nocData.loanId}</strong> (જેની મૂળ રકમ ${formatCurrency(nocData.principal)} હતી), તે સંપૂર્ણપણે વ્યાજ સહિત ચૂકવી દીધી છે.</p>
          <p>હવે તેમની પાસેથી આ લોન સંબંધિત કોઈપણ પ્રકારની રકમ લેવાની બાકી રહેતી નથી.</p>
          <p>તેથી, અમારી સંસ્થાને ભવિષ્યમાં આ લોન બાબતે કોઈ વાંધો નથી.</p>
        </div>
        <div style="margin-top: 80px; text-align: right;">
          <p style="margin-bottom: 0;">_________________________</p>
          <p style="margin-top: 5px;"><strong>(અધિકૃત સહી કરનાર)</strong></p>
          <p style="margin-top: 20px;"><strong>જય જલારામબાપા સેવિંગ્સ એન્ડ ક્રેડિટ કો. ઓ. સોસાયટી લિ.</strong></p>
          <p><strong>(સંસ્થાનો સિક્કો)</strong></p>
        </div>
      </div>
    `;
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>No Objection Certificate (NOC)</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {loading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p>Loading NOC data...</p>
              </CardContent>
            </Card>
          ) : nocData ? (
            <>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Certificate Details</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Loan ID</p>
                    <p className="font-mono">{nocData.loanId}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Loan Type</p>
                    <Badge variant="outline">
                      {nocData.loanType === 'emi' ? 'EMI Loan' : 'Postpaid Loan'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Customer</p>
                    <p>{nocData.customerName}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Principal Amount</p>
                    <p className="font-semibold">{formatCurrency(nocData.principal)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Disbursed Date</p>
                    <p>{new Date(nocData.disbursedDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Closed Date</p>
                    <p>{new Date(nocData.closedDate).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-6 bg-white">
                <div
                  id="nocContent"
                  dangerouslySetInnerHTML={{ __html: generateNOCContent() }}
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
                <Button onClick={handlePrint} className="gap-2">
                  <Printer className="h-4 w-4" />
                  Print NOC
                </Button>
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">No data available for NOC generation</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

