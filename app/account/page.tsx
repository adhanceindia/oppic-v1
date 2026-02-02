import { TransactionHistory } from '@/components/credits'
import { HelpText } from '@/components/ui/tooltip'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/**
 * Account Settings Page
 *
 * Displays user account information and transaction history.
 *
 * Requirements: 8.8
 */
export default function AccountPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Account Settings</h1>
          <p className="text-slate-600">Manage your account and view transaction history</p>
        </div>

        {/* Requirement 15.5: Help text explaining account features */}
        <div className="mb-6">
          <HelpText>
            View your account details, credit balance, and complete transaction history. 
            All credit purchases and usage are tracked here for your records.
          </HelpText>
        </div>

        <div className="space-y-6">
          {/* Account Information */}
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>Your account details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">Email</label>
                  <p className="text-slate-900 mt-1">user@example.com</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Plan</label>
                  <p className="text-slate-900 mt-1">Free</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Member Since</label>
                  <p className="text-slate-900 mt-1">January 2024</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transaction History */}
          <TransactionHistory />
        </div>
      </div>
    </div>
  )
}
