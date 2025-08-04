'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import axios from 'axios'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Link as LinkIcon,
  Image as ImageIcon,
  Calendar,
  Send,
  Save
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'

interface SocialAccount {
  id: string
  platform: string
  username: string
}

const postSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  scheduledAt: z.date().optional(),
  platformIds: z.array(z.string()).optional(),
})

type PostFormData = z.infer<typeof postSchema>

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

export default function PostComposer() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const queryClient = useQueryClient()

  const { data: socialAccounts } = useQuery<SocialAccount[]>(
    'social-accounts',
    async () => {
      const response = await axios.get(`${API_URL}/social-accounts`)
      return response.data
    }
  )

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image,
      Link.configure({
        openOnClick: false,
      }),
      Placeholder.configure({
        placeholder: 'What\'s on your mind? Start writing your post...',
      }),
      CharacterCount.configure({
        limit: 280,
      }),
    ],
    content: '',
    onUpdate: ({ editor }) => {
      setValue('content', editor.getHTML())
    },
  })

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<PostFormData>({
    resolver: zodResolver(postSchema),
  })

  const createPostMutation = useMutation(
    async (data: PostFormData) => {
      const postData = {
        ...data,
        platformIds: selectedPlatforms,
        scheduledAt: selectedDate,
      }
      const response = await axios.post(`${API_URL}/posts`, postData)
      return response.data
    },
    {
      onSuccess: () => {
        toast.success('Post created successfully!')
        editor?.commands.setContent('')
        setSelectedDate(null)
        setSelectedPlatforms([])
        reset()
        queryClient.invalidateQueries('posts')
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to create post')
      },
    }
  )

  const publishNowMutation = useMutation(
    async (data: PostFormData) => {
      const postData = {
        ...data,
        platformIds: selectedPlatforms,
      }
      const response = await axios.post(`${API_URL}/posts`, postData)
      const postId = response.data.id
      await axios.post(`${API_URL}/posts/${postId}/publish`)
      return response.data
    },
    {
      onSuccess: () => {
        toast.success('Post published successfully!')
        editor?.commands.setContent('')
        setSelectedDate(null)
        setSelectedPlatforms([])
        reset()
        queryClient.invalidateQueries('posts')
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to publish post')
      },
    }
  )

  const onSubmit = async (data: PostFormData) => {
    if (selectedPlatforms.length === 0) {
      toast.error('Please select at least one platform')
      return
    }

    if (selectedDate) {
      await createPostMutation.mutateAsync(data)
    } else {
      await publishNowMutation.mutateAsync(data)
    }
  }

  const togglePlatform = (platformId: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(platformId)
        ? prev.filter(id => id !== platformId)
        : [...prev, platformId]
    )
  }

  if (!editor) {
    return null
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Compose Post</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Platform Selection */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Select Platforms</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {socialAccounts?.map((account) => (
              <button
                key={account.id}
                type="button"
                onClick={() => togglePlatform(account.id)}
                className={`p-3 rounded-lg border-2 transition-colors ${
                  selectedPlatforms.includes(account.id)
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                }`}
              >
                <div className="text-center">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    {account.platform}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    @{account.username}
                  </div>
                </div>
              </button>
            ))}
          </div>
          {selectedPlatforms.length === 0 && (
            <p className="text-sm text-red-600 mt-2">Please select at least one platform</p>
          )}
        </div>

        {/* Editor */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          {/* Toolbar */}
          <div className="border-b border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={`p-2 rounded ${editor.isActive('bold') ? 'bg-gray-200 dark:bg-gray-600' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              >
                <Bold className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={`p-2 rounded ${editor.isActive('italic') ? 'bg-gray-200 dark:bg-gray-600' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              >
                <Italic className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={`p-2 rounded ${editor.isActive('bulletList') ? 'bg-gray-200 dark:bg-gray-600' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={`p-2 rounded ${editor.isActive('orderedList') ? 'bg-gray-200 dark:bg-gray-600' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              >
                <ListOrdered className="h-4 w-4" />
              </button>
              <div className="w-px h-6 bg-gray-300 dark:bg-gray-600" />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {editor.storage.characterCount.characters()}/280
              </span>
            </div>
          </div>

          {/* Editor Content */}
          <div className="p-4">
            <EditorContent editor={editor} />
            {errors.content && (
              <p className="text-sm text-red-600 mt-2">{errors.content.message}</p>
            )}
          </div>
        </div>

        {/* Scheduling */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Schedule</h3>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="schedule"
                checked={selectedDate !== null}
                onChange={(e) => {
                  if (!e.target.checked) {
                    setSelectedDate(null)
                  }
                }}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="schedule" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Schedule for later
              </label>
            </div>
            {selectedDate !== null && (
              <DatePicker
                selected={selectedDate}
                onChange={(date) => setSelectedDate(date)}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                dateFormat="MMMM d, yyyy h:mm aa"
                minDate={new Date()}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                placeholderText="Select date and time"
              />
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => {
              editor.commands.setContent('')
              setSelectedDate(null)
              setSelectedPlatforms([])
              reset()
            }}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
          >
            Clear
          </button>
          <button
            type="submit"
            disabled={isSubmitting || createPostMutation.isLoading || publishNowMutation.isLoading}
            className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {selectedDate ? (
              <>
                <Calendar className="h-4 w-4" />
                <span>Schedule Post</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Publish Now</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
} 