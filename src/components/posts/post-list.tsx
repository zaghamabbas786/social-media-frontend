'use client'

import { useState } from 'react'
import { useQuery } from 'react-query'
import axios from 'axios'
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Edit,
  Trash2,
  Share2
} from 'lucide-react'
import { toast } from 'react-hot-toast'

interface Post {
  id: string
  content: string
  status: string
  scheduledAt?: string
  publishedAt?: string
  createdAt: string
  platforms: Array<{
    socialAccount: {
      platform: string
      username: string
    }
    status: string
  }>
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

export default function PostList() {
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const { data: posts, isLoading, refetch } = useQuery<Post[]>(
    'posts',
    async () => {
      const response = await axios.get(`${API_URL}/posts`)
      return response.data
    },
    {
      refetchInterval: 30000, // Refetch every 30 seconds
    }
  )

  const filteredPosts = posts?.filter(post => {
    if (statusFilter === 'all') return true
    return post.status === statusFilter
  }) || []

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'FAILED':
        return <XCircle className="h-5 w-5 text-red-500" />
      case 'SCHEDULED':
        return <Clock className="h-5 w-5 text-blue-500" />
      case 'PUBLISHING':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      default:
        return <Calendar className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'FAILED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'SCHEDULED':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'PUBLISHING':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const handlePublish = async (postId: string) => {
    try {
      await axios.post(`${API_URL}/posts/${postId}/publish`)
      toast.success('Post published successfully!')
      refetch()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to publish post')
    }
  }

  const handleDelete = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this post?')) return
    
    try {
      await axios.delete(`${API_URL}/posts/${postId}`)
      toast.success('Post deleted successfully!')
      refetch()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete post')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Posts</h1>
        <div className="flex space-x-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          >
            <option value="all">All Posts</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="PUBLISHING">Publishing</option>
            <option value="PUBLISHED">Published</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6">
        {filteredPosts.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No posts</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {statusFilter === 'all' ? 'Get started by creating a new post.' : `No ${statusFilter.toLowerCase()} posts found.`}
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <div
              key={post.id}
              className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    {getStatusIcon(post.status)}
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(post.status)}`}>
                      {post.status}
                    </span>
                  </div>
                  
                  <p className="text-gray-900 dark:text-white mb-4 line-clamp-3">
                    {post.content}
                  </p>

                  <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                    <span>Created: {formatDate(post.createdAt)}</span>
                    {post.scheduledAt && (
                      <span>Scheduled: {formatDate(post.scheduledAt)}</span>
                    )}
                    {post.publishedAt && (
                      <span>Published: {formatDate(post.publishedAt)}</span>
                    )}
                  </div>

                  {post.platforms.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Platforms:</p>
                      <div className="flex flex-wrap gap-2">
                        {post.platforms.map((platform, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                          >
                            {platform.socialAccount.platform} ({platform.socialAccount.username})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  {post.status === 'DRAFT' && (
                    <button
                      onClick={() => handlePublish(post.id)}
                      className="p-2 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="Publish now"
                    >
                      <Share2 className="h-5 w-5" />
                    </button>
                  )}
                  <button
                    className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-300"
                    title="Edit"
                  >
                    <Edit className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(post.id)}
                    className="p-2 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                    title="Delete"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
} 