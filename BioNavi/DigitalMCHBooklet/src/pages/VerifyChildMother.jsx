import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { verifyChildMother } from '../utils/verifyChildMother'
import { Loader2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'

export default function VerifyChildMother() {
  const { childId } = useParams()
  const [verification, setVerification] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const checkChild = async () => {
      setLoading(true)
      setError(null)
      try {
        const result = await verifyChildMother(childId || 'CH-1762914777446')
        setVerification(result)
      } catch (err) {
        console.error('Verification error:', err)
        setError(err.message || 'Failed to verify records')
      } finally {
        setLoading(false)
      }
    }

    checkChild()
  }, [childId])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-pink-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Verifying child and mother records...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full">
          <div className="flex items-center gap-3 mb-4">
            <XCircle className="w-8 h-8 text-red-500" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Verification Error</h2>
          </div>
          <p className="text-gray-600 dark:text-gray-400">{error}</p>
        </div>
      </div>
    )
  }

  if (!verification || !verification.success) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="w-8 h-8 text-yellow-500" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Verification Failed</h2>
          </div>
          <p className="text-gray-600 dark:text-gray-400">{verification?.error || 'Unknown error occurred'}</p>
        </div>
      </div>
    )
  }

  const { child, mother, matches, allMatch } = verification

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Child-Mother Verification Report
            </h1>
            {allMatch ? (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="w-6 h-6" />
                <span className="font-semibold">All Match</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-red-600">
                <XCircle className="w-6 h-6" />
                <span className="font-semibold">Mismatch Detected</span>
              </div>
            )}
          </div>

          <div className="mb-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              <strong>Child ID:</strong> {childId || 'CH-1762914777446'}
            </p>
          </div>

          {/* Child Details */}
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <h2 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">
              Child Record Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Document ID</p>
                <p className="font-medium text-gray-900 dark:text-white">{child.id}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Child ID</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {child.profile?.childId || child.childId || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Name</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {child.profile?.name || child.name || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Date of Birth</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {child.profile?.dob || child.profile?.dateOfBirth || child.birthDetails?.dateOfBirth || 'N/A'}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-800">
              <h3 className="text-md font-semibold text-blue-900 dark:text-blue-100 mb-3">
                Mother Information (as stored in child record)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Mother Patient ID</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {child.profile?.motherId || child.profile?.motherRecordId || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Mother Name</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {child.profile?.motherName || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Mother Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {child.profile?.motherPhone || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Mother Details */}
          {mother && (
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
              <h2 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-4">
                Mother Record Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Document ID</p>
                  <p className="font-medium text-gray-900 dark:text-white">{mother.id}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Patient ID</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {mother.profile?.id || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Name</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {mother.profile?.name || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Email</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {mother.profile?.email || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {mother.profile?.phone || mother.profile?.phoneNumber || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Date of Birth</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {mother.profile?.dateOfBirth || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Comparison Results */}
          <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Comparison Results
            </h2>
            <div className="space-y-4">
              {Object.entries(matches).map(([field, match]) => (
                <div
                  key={field}
                  className={`p-4 rounded-lg border ${
                    match.match
                      ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                      : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{field}</h3>
                    {match.match ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600 dark:text-gray-400 mb-1">Child Record</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {match.childValue || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600 dark:text-gray-400 mb-1">Mother Record</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {match.motherValue || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className={`mt-6 p-4 rounded-lg ${allMatch ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
              <p className={`font-semibold ${allMatch ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'}`}>
                {allMatch
                  ? '✅ All mother details match between child and mother records!'
                  : '⚠️ Some mother details do not match between records. Please verify and update if needed.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

