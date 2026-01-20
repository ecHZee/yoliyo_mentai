import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";

export default function Settings() {
  const [chatbotOnline, setChatbotOnline] = useState(true);

  const handleSave = () => {
    toast({
      title: "Settings Saved",
      description: "Your configuration has been updated successfully.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Settings</h1>
        <p className="mt-1 text-muted-foreground">
          Configure your dashboard and system preferences
        </p>
      </div>

      <Tabs defaultValue="payment" className="space-y-6">
        <TabsList>
          <TabsTrigger value="payment">Payment</TabsTrigger>
          <TabsTrigger value="chatbot">Chatbot</TabsTrigger>
          <TabsTrigger value="operational">Operational</TabsTrigger>
        </TabsList>

        <TabsContent value="payment" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Manual Payment Configuration</CardTitle>
              <CardDescription>
                Set up bank account details for manual transfers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bankName">Bank Name</Label>
                <Input id="bankName" placeholder="e.g., BCA, Mandiri, BNI" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="accountNumber">Account Number</Label>
                <Input id="accountNumber" placeholder="Enter account number" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="accountHolder">Account Holder Name</Label>
                <Input id="accountHolder" placeholder="Enter account holder name" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Gateway Integration</CardTitle>
              <CardDescription>
                Connect Midtrans or Xendit for automated payment processing
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="serverKey">Server Key</Label>
                <Input id="serverKey" type="password" placeholder="Enter server key" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientKey">Client Key</Label>
                <Input id="clientKey" placeholder="Enter client key" />
              </div>
              <p className="text-xs text-muted-foreground">
                Get your API keys from Midtrans or Xendit dashboard
              </p>
            </CardContent>
          </Card>

          <Button onClick={handleSave} className="bg-primary hover:bg-primary-hover">
            Save Payment Settings
          </Button>
        </TabsContent>

        <TabsContent value="chatbot" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Chatbot Configuration</CardTitle>
              <CardDescription>
                Configure WhatsApp/Telegram bot for automated ordering
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="apiToken">API Token</Label>
                <Input id="apiToken" type="password" placeholder="Enter chatbot API token" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhookUrl">Webhook URL</Label>
                <Input id="webhookUrl" placeholder="https://your-webhook-url.com" />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="chatbotStatus">Chatbot Status</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable or disable automated responses
                  </p>
                </div>
                <Switch
                  id="chatbotStatus"
                  checked={chatbotOnline}
                  onCheckedChange={setChatbotOnline}
                />
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-sm font-medium">
                  Current Status: {chatbotOnline ? (
                    <span className="text-success">Online</span>
                  ) : (
                    <span className="text-destructive">Offline</span>
                  )}
                </p>
              </div>
            </CardContent>
          </Card>

          <Button onClick={handleSave} className="bg-primary hover:bg-primary-hover">
            Save Chatbot Settings
          </Button>
        </TabsContent>

        <TabsContent value="operational" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Delivery Configuration</CardTitle>
              <CardDescription>
                Set delivery rates and operational hours
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="deliveryRate">Flat Delivery Rate</Label>
                <Input id="deliveryRate" type="number" placeholder="e.g., 10000" />
                <p className="text-xs text-muted-foreground">
                  Standard delivery fee in Rupiah
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="freeDeliveryMin">Free Delivery Minimum Order</Label>
                <Input id="freeDeliveryMin" type="number" placeholder="e.g., 50000" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Operational Hours</CardTitle>
              <CardDescription>
                Set pickup and delivery time windows
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="openTime">Opening Time</Label>
                  <Input id="openTime" type="time" defaultValue="09:00" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="closeTime">Closing Time</Label>
                  <Input id="closeTime" type="time" defaultValue="21:00" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="closedDays">Closed Days</Label>
                <Input id="closedDays" placeholder="e.g., Sunday, National Holidays" />
              </div>
            </CardContent>
          </Card>

          <Button onClick={handleSave} className="bg-primary hover:bg-primary-hover">
            Save Operational Settings
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
}
