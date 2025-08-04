'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import axios from 'axios'
import { 
  Plus, 
  Trash2, 
  RefreshCw, 
  CheckCircle, 
  XCircle,
  ExternalLink
} from 'lucide-react'
import { toast } from 'react-hot-toast'

interface SocialAccount {
  id: string
  platform: string
  platformId: string
  username: string
  isActive: boolean
  createdAt: string
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const platformColors = {
  LINKEDIN: 'bg-blue-500',
  FACEBOOK: 'bg-blue-600',
  INSTAGRAM: 'bg-pink-500',
  TWITTER: 'bg-blue-400',
  REDDIT: 'bg-orange-500',
  THREADS: 'bg-black',
}

export default function SocialAccounts() {
  const [showConnectModal, setShowConnectModal] = useState(false)
  const [selectedPlatform, setSelectedPlatform] = useState('')
  const queryClient = useQueryClient()

  const { data: accounts, isLoading } = useQuery<SocialAccount[]>(
    'social-accounts',
    async () => {
      const response = await axios.get(`${API_URL}/social-accounts`)
      return response.data
    }
  )

  const { data: platforms } = useQuery<string[]>(
    'platforms',
    async () => {
      const response = await axios.get(`${API_URL}/social-accounts/platforms`)
      return response.data
    }
  )

  const disconnectMutation = useMutation(
    async (accountId: string) => {
      await axios.delete(`${API_URL}/social-accounts/${accountId}`)
    },
    {
      onSuccess: () => {
        toast.success('Account disconnected successfully!')
        queryClient.invalidateQueries('social-accounts')
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to disconnect account')
      },
    }
  )

  const refreshTokenMutation = useMutation(
    async (accountId: string) => {
      await axios.post(`${API_URL}/social-accounts/${accountId}/refresh-token`)
    },
    {
      onSuccess: () => {
        toast.success('Token refreshed successfully!')
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to refresh token')
      },
    }
  )

  const handleDisconnect = async (accountId: string) => {
    if (!confirm('Are you sure you want to disconnect this account?')) return
    await disconnectMutation.mutateAsync(accountId)
  }

  const handleRefreshToken = async (accountId: string) => {
    await refreshTokenMutation.mutateAsync(accountId)
  }

  const getPlatformIcon = (platform: string) => {
    return (
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${platformColors[platform as keyof typeof platformColors] || 'bg-gray-500'}`}>
        <span className="text-white text-xs font-bold">{platform.charAt(0)}</span>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Social Accounts</h1>
        <button
          onClick={() => setShowConnectModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Connect Account</span>
        </button>
      </div>

      {/* Connected Accounts */}
      <div className="grid gap-6">
        {accounts && accounts.length > 0 ? (
          accounts.map((account) => (
            <div
              key={account.id}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {getPlatformIcon(account.platform)}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                      {account.platform}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      @{account.username}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      Connected {new Date(account.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1">
                    {account.isActive ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                    <span className={`text-sm ${account.isActive ? 'text-green-600' : 'text-red-600'}`}>
                      {account.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <button
                    onClick={() => handleRefreshToken(account.id)}
                    className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-300"
                    title="Refresh token"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => handleDisconnect(account.id)}
                    className="p-2 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                    title="Disconnect account"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 text-gray-400">
              <ExternalLink className="h-12 w-12" />
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No connected accounts</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Get started by connecting your social media accounts.
            </p>
            <div className="mt-6">
              <button
                onClick={() => setShowConnectModal(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="-ml-1 mr-2 h-4 w-4" />
                Connect Account
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Connect Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                Connect Social Account
              </h3>
              
              <div className="space-y-3">
                {platforms?.map((platform) => (
                  <button
                    key={platform}
                    onClick={() => {
                      // In a real app, this would redirect to OAuth flow
                      toast(`OAuth flow for ${platform} would be implemented here`)
                      setShowConnectModal(false)
                    }}
                    className="w-full flex items-center space-x-3 p-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    {getPlatformIcon(platform)}
                    <span className="text-gray-900 dark:text-white">{platform}</span>
                  </button>
                ))}
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setShowConnectModal(false)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
} 